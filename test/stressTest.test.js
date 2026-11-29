const test = require("node:test");
const assert = require("node:assert/strict");
const { runStressTest, validateBattleState, validateBattleEvents } = require("../simulator/stressTest");
const { playHeadless } = require("../testkit/headless");
const { createTestParty } = require("../testkit/testActors");

const partyFactory = ({ side }) => createTestParty({ side, count: 2 });
const opponentFactory = ({ side }) => createTestParty({ side, count: 2 });

test("stress runner completes seeded battles and returns balance metrics", async () => {
  const report = await runStressTest({
    battles: 8, startSeed: 100, verifyEvery: 2,
    partyFactory, opponentFactory, maxActive: 2,
  });
  assert.equal(report.version, "0.1.5");
  assert.equal(report.summary.requested, 8);
  assert.equal(report.summary.completed, 8);
  assert.equal(report.summary.failed, 0);
  assert.equal(report.summary.determinismChecks, 4);
  assert.equal(report.summary.determinismFailures, 0);
  assert.ok(report.combatMetrics.turns > 0);
  assert.ok(report.summary.averageRounds > 0);
  assert.equal(report.analytics.battles, 8);
  assert.ok(Array.isArray(report.analytics.perCharacter));
  assert.ok(report.analytics.encounter.difficulties);
  assert.ok(report.analytics.ai.validDecisionRate >= 0 && report.analytics.ai.validDecisionRate <= 1);
});

test("stress runner detects and reports a battle turn-limit failure with its seed", async () => {
  const report = await runStressTest({
    battles: 2, startSeed: 700, verifyEvery: 0,
    partyFactory, opponentFactory, maxActive: 2, maxTurnsPerBattle: 1,
  });
  assert.equal(report.summary.completed, 0);
  assert.equal(report.summary.failed, 2);
  assert.deepEqual(report.failures.map((failure) => failure.seed), [700, 701]);
  assert.ok(report.failures.every((failure) => failure.type === "TURN_LIMIT"));
});

test("battle state validator detects duplicate IDs and impossible HP states", async () => {
  const battle = await playHeadless({ partyFactory, opponentFactory, seed: 55, maxActive: 2 });
  const actor = battle.state.actors[0];
  const validId = actor.id;
  actor.hp = actor.stats.HP + 1;
  battle.state.actors.push({ ...actor, id: validId, stats: { ...actor.stats }, shields: [], statuses: {} });
  const issues = validateBattleState(battle.state);
  assert.ok(issues.some((issue) => issue.includes("Duplicate actor id")));
  assert.ok(issues.some((issue) => issue.includes("invalid HP")));
});

test("stress runner validates its configuration", async () => {
  await assert.rejects(() => runStressTest({ battles: 0 }), /battles must be an integer/);
  await assert.rejects(() => runStressTest({ battles: 1, maxTurnsPerBattle: 0 }), /maxTurnsPerBattle/);
  await assert.rejects(() => runStressTest({ battles: 1, verifyEvery: -1 }), /verifyEvery/);
});


test("event validator detects sequence gaps and mismatched battle results", () => {
  const events = { history: [
    { type: "BattleStarted", seq: 1 },
    { type: "BattleEnded", seq: 3, result: "DEFEAT" },
  ] };
  const issues = validateBattleEvents(events, "VICTORY");
  assert.ok(issues.some((issue) => issue.includes("discontinuous")));
  assert.ok(issues.some((issue) => issue.includes("does not match")));
});

test("detailed battle summaries include opt-in per-battle analytics", async () => {
  const report = await runStressTest({
    battles: 1, startSeed: 321, verifyEvery: 0, partyFactory, opponentFactory,
    maxActive: 2, includeBattleSummaries: true,
  });
  assert.equal(report.battleSummaries.length, 1);
  assert.ok(Array.isArray(report.battleSummaries[0].analytics.actors));
  assert.ok(Array.isArray(report.battleSummaries[0].analytics.skills));
});
