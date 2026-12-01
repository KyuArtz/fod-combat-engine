// Plays a complete battle with no terminal at all: controllers decide, the party
// is supplied up front, and nothing is printed. Used by tests and dev tools.

const { createBattle } = require("../core/battle");
const { createBasicAttackController, createRandomController } = require("../core/controllers");
const { createEventBus } = require("../core/eventBus");
const threshold = require("../systems/thresholdCombatReadiness");

async function playHeadless({
  partyFactory,
  seed,
  scheduler = threshold,
  openingInitiative,
  controllers = {},
  partyOrder,
  maxActive,
  events,
  policy = "basic",
  policySeed = 1,
  encounter,
  opponentFactory,
  symmetricEvasion,
  onEncounterComplete,
  maxTurns,
  content,
  sides,
  statSet,
} = {}) {
  // Battles started without a terminal need an explicit formation order.
  if (!partyOrder && partyFactory) partyOrder = partyFactory({ side: "ally" }).map((actor) => actor.id);
  const picks = [];
  const recording = {
    ...scheduler,
    nextActor(state, stat) {
      const actor = scheduler.nextActor(state, stat);
      if (actor) picks.push(actor);
      return actor;
    },
  };
  const playerController = controllers.player || (
    policy === "basic"
      ? createBasicAttackController()
      : policy === "random"
        ? createRandomController({ seed: policySeed })
        : null
  );
  if (!playerController) throw new TypeError(`Unknown headless policy "${policy}". Use "basic" or "random", or pass controllers.player.`);
  const eventBus = events || createEventBus({ record: true });
  const battle = createBattle({
    output: { log() {} },
    readinessScheduler: recording,
    seed,
    ...(partyFactory ? { partyFactory } : {}),
    ...(partyOrder ? { partyOrder } : {}),
    ...(openingInitiative ? { openingInitiative } : {}),
    ...(encounter ? { encounter } : {}),
    ...(opponentFactory ? { opponentFactory } : {}),
    ...(symmetricEvasion !== undefined ? { symmetricEvasion } : {}),
    ...(maxActive !== undefined ? { maxActive } : {}),
    events: eventBus,
    controllers: { player: playerController, ...controllers },
    ...(onEncounterComplete ? { onEncounterComplete } : {}),
    ...(maxTurns !== undefined ? { maxTurns } : {}),
    ...(content !== undefined ? { content } : {}),
    ...(sides !== undefined ? { sides } : {}),
    ...(statSet !== undefined ? { statSet } : {}),
  });
  try {
    const result = await battle.run();
    return { result, picks, rounds: battle.state.round, state: battle.state, events: battle.events };
  } finally {
    battle.close();
  }
}

module.exports = { playHeadless };
