'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const net = require('node:net');
const path = require('node:path');

async function freePort() {
  const probe = net.createServer();
  await new Promise((resolve, reject) => probe.listen(0, '127.0.0.1', resolve).once('error', reject));
  const port = probe.address().port;
  await new Promise((resolve) => probe.close(resolve));
  return port;
}

 test('LOTC GUI roster remains available and active battle can be restored after reload', async (t) => {
  const port = await freePort();
  const root = path.resolve(__dirname, '..');
  const child = spawn(process.execPath, ['ui/web/server.js'], {
    cwd: root,
    env: { ...process.env, PORT: String(port) },
    stdio: 'ignore',
  });
  t.after(() => { if (!child.killed) child.kill('SIGTERM'); });

  const base = `http://127.0.0.1:${port}`;
  let ready = false;
  for (let attempt = 0; attempt < 50; attempt += 1) {
    if (child.exitCode !== null) throw new Error(`GUI server exited with ${child.exitCode}`);
    try { const response = await fetch(`${base}/api/characters`); if (response.ok) { ready = true; break; } } catch {}
    await new Promise((resolve) => setTimeout(resolve, 50));
  }
  assert.equal(ready, true, 'GUI server should start');

  const validationResponse = await fetch(`${base}/api/profile/validation`);
  assert.equal(validationResponse.status, 200, 'active profile validation endpoint should be healthy');
  const validation = await validationResponse.json();
  assert.equal(validation.valid, true);
  assert.equal(validation.profileId, 'lotc');
  assert.equal(validation.characterCount, 14);

  const malformedResponse = await fetch(`${base}/api/start`, {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: '{',
  });
  assert.equal(malformedResponse.status, 400, 'malformed JSON should be a client error');

  const invalidSelectionResponse = await fetch(`${base}/api/start`, {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ party: ['missing-a', 'missing-b', 'missing-c'] }),
  });
  assert.equal(invalidSelectionResponse.status, 422, 'invalid party selection should be a validation error');

  const rosterResponse = await fetch(`${base}/api/characters`);
  const roster = await rosterResponse.json();
  assert.equal(roster.length, 14);
  const startResponse = await fetch(`${base}/api/start`, {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ party: roster.slice(0, 3).map((character) => character.id), seed: 42 }),
  });
  assert.equal(startResponse.ok, true);

  let state;
  for (let attempt = 0; attempt < 50; attempt += 1) {
    state = await (await fetch(`${base}/api/state`)).json();
    if (state.pending) break;
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
  assert.ok(state.pending, 'battle should expose a pending player action');
  const rosterDuringBattle = await (await fetch(`${base}/api/characters`)).json();
  assert.equal(rosterDuringBattle.length, 14, 'roster endpoint must not depend on battle session state');
  const app = await (await fetch(`${base}/app.js`)).text();
  const css = await (await fetch(`${base}/style.css`)).text();
  assert.match(app, /const state=await api\("\/api\/state"\)/, 'page initialization should restore an existing session');
  assert.match(app, /activeActor:data\.pending\?\.actor\?\.id/, 'combatant rendering should follow active attacker changes');
  assert.match(css, /\.bar-wrap\.mp-wrap/, 'MP spacing should be on the wrapper');
  assert.match(css, /\.bar\.mp\{margin-top:0;background:/, 'MP fill should retain a visible blue fill');
  const html = await (await fetch(`${base}/`)).text();
  assert.match(html, /id=\"effects-panel\"/, 'active effects should have a dedicated panel');
  assert.match(html, /class=\"battle-dock-layout\"/, 'command dock and effects panel should share a side-by-side layout');
  assert.match(html, /id=\"effects-toggle\"[^>]*aria-expanded=\"true\"[^>]*aria-controls=\"effects-list\"/, 'effects panel should expose an accessible collapse control');
  assert.match(app, /function setEffectsCollapsed\(collapsed,persist=true\)/, 'effects panel should support collapsed state');
  assert.match(app, new RegExp('eld' + 'oria-effects-collapsed'), 'effects collapse preference should persist across reloads');
  assert.match(css, /\.battle-dock-layout\{display:grid;grid-template-columns:minmax\(0,1\.65fr\) minmax\(285px,\.85fr\)/, 'desktop layout should place effects beside the command dock');
  assert.match(css, /\.effects-panel\.collapsed \.effects-list\{display:none\}/, 'collapsed effects panel should hide its contents');
  assert.match(html, /id=\"command-prompt\"/, 'targeting prompt should live in the command dock');
  assert.doesNotMatch(html, /id=\"arena-prompt\"/, 'targeting prompt should no longer occupy the arena');
  assert.ok(app.includes('class="effect-pill ${statusKind(x.key)}"'), 'effects tray should render typed buff/debuff pills');
  assert.match(css, /\.effects-list\{[^}]*overflow-y:auto/, 'long effect lists should remain accessible by scrolling');
  assert.match(app, /function renderEffects\(data\)/, 'effects should render in a dedicated status tray');
  assert.match(app, /renderEffects\(data\)/, 'effects tray should update with combat state');
  assert.match(css, /\.effects-list\{display:grid/, 'effects should use a separate responsive layout');
  assert.match(css, /\.command-prompt\{display:flex/, 'targeting prompt should be styled in the command dock');
});

test('GUI serves portrait thumbnails and falls back to the silhouette for missing art', async (t) => {
  const fs = require('node:fs');
  const port = await freePort();
  const root = path.resolve(__dirname, '..');
  const child = spawn(process.execPath, ['ui/web/server.js'], { cwd: root, env: { ...process.env, PORT: String(port) }, stdio: 'ignore' });
  t.after(() => { if (!child.killed) child.kill('SIGTERM'); });
  const base = `http://127.0.0.1:${port}`;
  let ready = false;
  for (let attempt = 0; attempt < 50 && !ready; attempt += 1) {
    try { ready = (await fetch(`${base}/api/characters`)).ok; } catch {}
    if (!ready) await new Promise((resolve) => setTimeout(resolve, 50));
  }
  assert.equal(ready, true, 'GUI server should start');

  // Every LOTC character that has art ships a thumbnail; the silhouette must always exist.
  const characters = await (await fetch(`${base}/api/characters`)).json();
  const list = Array.isArray(characters) ? characters : characters.characters;
  const thumbDir = path.join(root, 'ui', 'web', 'portraits', 'thumb');
  assert.ok(fs.existsSync(path.join(thumbDir, 'silhouette.webp')), 'silhouette thumbnail is required');
  const withArt = list.filter((c) => fs.existsSync(path.join(thumbDir, `${c.id}.webp`)));
  assert.ok(withArt.length >= 14, 'LOTC roster thumbnails should be present');

  const real = await fetch(`${base}/portraits/thumb/${withArt[0].id}.webp`);
  assert.equal(real.status, 200);
  assert.equal(real.headers.get('content-type'), 'image/webp');
  assert.equal(real.headers.get('x-portrait-fallback'), null);

  const missing = await fetch(`${base}/portraits/thumb/no-such-character.webp`);
  assert.equal(missing.status, 200);
  assert.equal(missing.headers.get('content-type'), 'image/webp');
  assert.equal(missing.headers.get('x-portrait-fallback'), '1');

  // The fallback is scoped to portraits: other missing files still 404 rather than returning an image.
  assert.equal((await fetch(`${base}/missing.webp`)).status, 404);
});
