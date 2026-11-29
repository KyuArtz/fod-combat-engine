const test = require('node:test');
const assert = require('node:assert/strict');
const { analyzeBattle, aggregateAnalytics, compareStressReports } = require('../simulator/balanceAnalytics');

function fixtureBattle({ result = 'VICTORY', allyHp = 40 } = {}) {
  const actors = [
    { id: 'hero', name: 'Hero', faction: 'guild', side: 'ally', alive: allyHp > 0, hp: allyHp, stats: { HP: 100 } },
    { id: 'foe', name: 'Foe', faction: 'raiders', side: 'enemy', alive: false, hp: 0, stats: { HP: 100 } },
  ];
  const history = [
    ...(allyHp <= 0 ? [{ type: 'ActorDied', actorId: 'hero', side: 'ally', round: 1 }] : []),
    { type: 'TurnStarted', actorId: 'hero', side: 'ally', round: 1 },
    { type: 'ActionChosen', actorId: 'hero', kind: 'player', decision: { type: 'skill', skillKey: 'heavyStrike', targetId: 'foe' } },
    // Effects occur before SkillUsed is emitted by the turn runner.
    { type: 'DamageApplied', sourceId: 'hero', sourceSide: 'ally', targetId: 'foe', hpLoss: 80, absorbedAmount: 20 },
    { type: 'ActorDied', actorId: 'foe', side: 'enemy', round: 1 },
    { type: 'SkillUsed', actorId: 'hero', skillKey: 'heavyStrike', round: 1, mpBefore: 20, mpAfter: 10 },
    { type: 'TurnEnded', actorId: 'hero', side: 'ally', round: 1 },
    { type: 'TurnStarted', actorId: 'foe', side: 'enemy', round: 1 },
    { type: 'ActionChosen', actorId: 'foe', kind: 'enemy', decision: { type: 'basic', targetId: 'hero' } },
    { type: 'DecisionRejected', actorId: 'foe', kind: 'enemy', reason: 'action-failed' },
    { type: 'ActionChosen', actorId: 'foe', kind: 'enemy', decision: { type: 'basic', targetId: 'hero' } },
    { type: 'BasicAttackUsed', actorId: 'foe', targetId: 'hero', round: 1 },
    { type: 'TurnEnded', actorId: 'foe', side: 'enemy', round: 1 },
  ];
  return { result, rounds: 1, state: { actors }, events: { history } };
}

test('analytics attribute pre-SkillUsed damage to the chosen skill and calculate per-character survival', () => {
  const report = analyzeBattle(fixtureBattle());
  assert.equal(report.actors.find((actor) => actor.actorId === 'hero').damageDealt, 100);
  assert.equal(report.actors.find((actor) => actor.actorId === 'hero').survivalRate, 1);
  const skill = report.skills.find((item) => item.skillKey === 'heavyStrike');
  assert.equal(skill.uses, 1);
  assert.equal(skill.damage, 100);
  assert.equal(skill.damagePerUse, 100);
  assert.equal(skill.knockouts, 1);
});

test('analytics reports encounter difficulty and transparent AI decision heuristics', () => {
  const report = analyzeBattle(fixtureBattle({ allyHp: 40 }));
  assert.equal(report.encounter.difficulty, 'moderate');
  assert.ok(report.encounter.difficultyScore > 20);
  assert.equal(report.ai.acceptedDecisions, 1);
  assert.equal(report.ai.rejectedDecisions, 1);
  assert.equal(report.ai.validDecisionRate, 0.5);
  assert.match(report.ai.note, /heuristic/i);
});

test('batch aggregation calculates per-character and per-skill metrics', () => {
  const battle = analyzeBattle(fixtureBattle());
  const report = aggregateAnalytics([battle, battle]);
  assert.equal(report.battles, 2);
  assert.equal(report.perCharacter.find((actor) => actor.actorId === 'hero').damagePerAppearance, 100);
  assert.equal(report.perSkill.find((skill) => skill.skillKey === 'heavyStrike').uses, 2);
  assert.equal(report.encounter.outcomes.VICTORY, 2);
});

test('build comparison reports win-rate, character and skill deltas', () => {
  const analytics = aggregateAnalytics([analyzeBattle(fixtureBattle())]);
  const baseline = { version: '0.1.4', config: { battles: 1, startSeed: 10, endSeed: 10, policy: 'basic' }, summary: { completed: 1, winRate: 0.5, averageRounds: 4, failed: 1 }, analytics };
  const candidate = { version: '0.1.5', config: { battles: 1, startSeed: 11, endSeed: 11, policy: 'basic' }, summary: { completed: 1, winRate: 1, averageRounds: 3, failed: 0 }, analytics };
  const comparison = compareStressReports(baseline, candidate);
  assert.equal(comparison.summary.winRateDelta, 0.5);
  assert.equal(comparison.summary.averageRoundsDelta, -1);
  assert.equal(comparison.characterChanges.find((item) => item.actorId === 'hero').damageDelta, 0);
  assert.equal(comparison.skillChanges.find((item) => item.key === 'hero:heavyStrike').damagePerUseDelta, 0);
  assert.ok(comparison.configurationDifferences.some((item) => item.key === 'startSeed')); 
});

test('analytics rejects malformed input and invalid difficulty thresholds', () => {
  assert.throws(() => analyzeBattle({}), /completed battle/);
  assert.throws(() => analyzeBattle(fixtureBattle(), { lowHpThreshold: 2 }), /between 0 and 1/);
  assert.throws(() => compareStressReports({}, {}), /Both reports/);
});

test('build comparison accepts legacy 0.1.4 reports without analytics', () => {
  const baseline = { version: '0.1.4', summary: { completed: 100, winRate: 0.6, averageRounds: 20, failed: 0 }, combatMetrics: { hpDamage: 120 } };
  const candidate = { version: '0.1.5', summary: { completed: 100, winRate: 0.65, averageRounds: 18, failed: 0 }, analytics: aggregateAnalytics([analyzeBattle(fixtureBattle())]) };
  const comparison = compareStressReports(baseline, candidate);
  assert.equal(comparison.analyticsAvailability.baseline, false);
  assert.equal(comparison.analyticsAvailability.candidate, true);
  assert.equal(comparison.summary.winRateDelta, 0.05);
  assert.equal(comparison.characterChanges.length, 2);
});
