
"use strict";

const { createEldoriaBattle, registerEldoriaRoster } = require("./index");
const { createTrainingOpponents: opponentFactory } = require("../../data/trainingOpponents");
const { createTerminalUI } = require("../../ui/terminal");

registerEldoriaRoster();

const battle = createEldoriaBattle({
  ui: createTerminalUI(),
  opponentFactory,
  selectPartyCharacters: true,
  maxActive: 3,
  maxTurns: 100,
  seed: process.env.FOD_SEED,
});

battle.run().catch((error) => {
  console.error("Eldoria battle error:", error);
  process.exitCode = 1;
}).finally(() => battle.close());
