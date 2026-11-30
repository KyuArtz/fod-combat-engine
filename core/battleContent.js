// Default content adapters live outside the battle orchestrator. Applications can
// replace any loader without changing the engine's core wiring.
const enemyContent = require("../characters/enemies");
const rosterContent = require("../characters/roster");
const skillContent = require("../characters/skills");
const enemyPolicies = require("../data/enemyAI");

function resolveBattleContent(overrides = {}) {
  const defaults = {
    encounters: enemyContent.encounters,
    validateEncounterData: enemyContent.validateEncounterData,
    createEncounterWaveEnemies: enemyContent.createEncounterWaveEnemies,
    createEncounterReinforcements: enemyContent.createEncounterReinforcements,
    createPlayableRoster: rosterContent.createPlayableRoster,
    playableFactions: rosterContent.PLAYABLE_FACTIONS,
    createSkills: skillContent.createSkills,
    enemyPolicies,
  };
  const content = { ...defaults, ...overrides };
  for (const key of ["encounters", "validateEncounterData", "createEncounterWaveEnemies", "createEncounterReinforcements", "createPlayableRoster", "createSkills", "enemyPolicies"]) {
    if (content[key] === undefined || content[key] === null) throw new TypeError(`Missing battle content loader "${key}".`);
  }
  for (const key of ["validateEncounterData", "createEncounterWaveEnemies", "createEncounterReinforcements", "createPlayableRoster", "createSkills"]) {
    if (typeof content[key] !== "function") throw new TypeError(`Battle content loader "${key}" must be a function.`);
  }
  return content;
}

module.exports = { resolveBattleContent };
