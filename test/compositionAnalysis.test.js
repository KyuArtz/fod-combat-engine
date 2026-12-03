const test = require('node:test');
const assert = require('node:assert/strict');
const { combinations, analyzeCompositions } = require('../simulator/compositionAnalysis');
const { runProfileBatch } = require('../simulator/profileBatch');
const { loadProfile } = require('../content/profiles');

test('combination generator returns deterministic unique teams', () => {
  assert.deepEqual(combinations(['a','b','c','d'], 2), [['a','b'],['a','c'],['a','d'],['b','c'],['b','d'],['c','d']]);
});

test('composition analysis compares team candidates with shared seeds and respects caps', async () => {
  const profile = loadProfile('terra');
  const report = await analyzeCompositions(profile, { characterIds: profile.characterIds.slice(0,4), teamSize: 3, battlesPerTeam: 1, startSeed: 99, policy: 'basic', maxCompositions: 2 });
  assert.equal(report.config.totalCombinations, 4);
  assert.equal(report.config.testedCompositions, 2);
  assert.equal(report.config.truncated, true);
  assert.equal(report.ranking.length, 2);
  assert.ok(report.ranking.every(team => team.completed === 1 && team.characterIds.length === 3));
  assert.equal(report.ranking[0].rank, 1);
});

test('profile batch supports explicit composition sizes', async () => {
  const profile = loadProfile('terra');
  const team = profile.characterIds.slice(0,2);
  const report = await runProfileBatch(profile, { battles: 1, startSeed: 321, maxTurns: 300, policy: 'basic', partyIds: team });
  assert.deepEqual(report.config.partyIds, team);
  assert.equal(report.config.activeCount, 2);
  assert.equal(report.summary.completed, 1);
});

test('composition analysis validates candidates, team size and policy', async () => {
  const profile = loadProfile('terra');
  await assert.rejects(analyzeCompositions(profile, { characterIds: ['bad','also-bad','x'], teamSize: 3 }), /unique and belong/);
  await assert.rejects(analyzeCompositions(profile, { characterIds: profile.characterIds.slice(0,3), teamSize: 4 }), /Team size/);
  await assert.rejects(analyzeCompositions(profile, { characterIds: profile.characterIds.slice(0,3), policy: 'unknown' }), /policy/);
});


test("composition results retain role coverage and omit speculative pair signals", async () => {
  const profile = loadProfile("terra");
  const report = await analyzeCompositions(profile, { characterIds: profile.characterIds.slice(0, 3), teamSize: 2, battlesPerTeam: 1, startSeed: 805, policy: "basic", maxCompositions: 3 });
  const { analyzeRoleCoverage } = require("../simulator/roleCoverage");
  const roleCoverage = analyzeRoleCoverage(report.ranking, profile.listCharacters());
  assert.equal(roleCoverage.teamRoleCoverage.length, report.ranking.length);
  assert.ok(Array.isArray(roleCoverage.roleBuckets));
  assert.equal("pairSignals" in roleCoverage, false);
});
