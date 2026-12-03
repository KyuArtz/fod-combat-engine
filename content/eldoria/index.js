
"use strict";

const { makeActor } = require("../../characters/actorFactory");
const skillData = require("../../characters/skillData");
const { registerFaction } = require("../../characters/roster");
const { buildEldoriaSkillSets, source } = require("./skillSets");
const {
  createEldoriaEffectHandlers,
  createEldoriaPassiveHandlers,
  createEldoriaSummonHandlers,
} = require("./runtime");

const skillSets = buildEldoriaSkillSets();
const skillSetById = new Map(skillSets.map((entry) => [entry.id, entry]));

for (const entry of skillSets) {
  if (!skillData[entry.id]) skillData.register(entry.id, entry.definition);
}

function splitRoles(id) {
  const entry = source.rosters.eldoria.find((character) => character.id === id);
  return (entry?.roles || []).flatMap((role) => String(role).split(",").map((part) => part.trim()).filter(Boolean));
}

function factionId(label) {
  const normalized = String(label || "unknown").trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  return normalized === "unkown" ? "unknown" : (normalized || "unknown");
}

function createEldoriaActor(id, side = "ally") {
  const entry = skillSetById.get(id);
  if (!entry) throw new Error(`Unknown Eldoria character "${id}".`);
  const rosterEntry = source.rosters.eldoria.find((character) => character.id === id);
  const character = entry.character;
  const stats = {
    HP: character.stats.HP,
    MP: character.stats.MP,
    ATK: character.stats.ATK,
    MPow: character.stats.Mpow,
    DEF: character.stats.DEF,
    RES: character.stats.RES,
    SPD: character.stats.SPD,
    Evasion: character.stats.EVA || 0,
    CritRate: character.stats.CritRate || 0,
    masteryBonus: {},
    masteryResistance: {},
  };
  return makeActor({
    id,
    name: character.name,
    displayName: rosterEntry?.displayName || character.name,
    subtitle: rosterEntry?.subtitle || character.codename,
    side,
    faction: factionId(character.faction),
    loreFaction: character.faction,
    role: character.role,
    roles: splitRoles(id),
    skillSet: id,
    stats,
    passive: entry.definition.passive,
    profile: rosterEntry?.profile || null,
    homelandSplash: rosterEntry?.homelandSplash || null,
    accent: rosterEntry?.accent || null,
    gender: character.gender,
    homeland: character.homeland,
    occupation: character.occupation,
    race: character.race,
    weapons: [...(character.weapons || [])],
    masterImages: [...(character.masterImages || [])],
    landscape: source.backgrounds[id]?.landscape || null,
    portrait: source.backgrounds[id]?.portrait || null,
    homelandBackground: source.backgrounds[id]?.homeland || null,
    roleIcons: [...(rosterEntry?.roleIcons || [])],
    voiceover: character.voiceover || null,
    relationshipData: structuredClone(character.relationshipData || []),
    likes: [...(character.likes || [])],
    dislikes: [...(character.dislikes || [])],
    backstory: character.backstory || "",
    characterData: structuredClone(character),
    capabilities: ["organic", "biological-processes"],
  });
}

function registerEldoriaRoster() {
  const { PLAYABLE_FACTIONS } = require("../../characters/roster");
  const groups = new Map();
  for (const { id, character } of skillSets) {
    const faction = factionId(character.faction);
    if (!groups.has(faction)) groups.set(faction, { label: character.faction === "Unkown" ? "Unknown" : character.faction, ids: [] });
    groups.get(faction).ids.push(id);
  }
  for (const [id, group] of groups) {
    if (PLAYABLE_FACTIONS.some((entry) => entry.id === id)) continue;
    registerFaction({
      id,
      label: group.label,
      factory: ({ side = "ally" } = {}) => group.ids.map((characterId) => createEldoriaActor(characterId, side)),
    });
  }
  return skillSets.map(({ id }) => id);
}

function mergeFactory(baseFactory, extra) {
  if (!extra) return baseFactory;
  return (context) => ({
    ...baseFactory(context),
    ...(typeof extra === "function" ? extra(context) : extra),
  });
}

function createEldoriaBattle(options = {}) {
  registerEldoriaRoster();
  const { createBattle } = require("../../core/battle");
  const { createTrainingOpponents } = require("../../data/trainingOpponents");
  // Fall back to shared training opponents only when the caller supplied neither an
  // opponent roster nor an encounter id, matching the Terra profile's behavior.
  const hasOpponents = options.opponentFactory != null || options.encounter != null;
  return createBattle({
    ...(hasOpponents ? {} : { opponentFactory: createTrainingOpponents }),
    ...options,
    effectHandlers: mergeFactory(createEldoriaEffectHandlers, options.effectHandlers),
    passiveHandlers: mergeFactory(createEldoriaPassiveHandlers, options.passiveHandlers),
    summonHandlers: mergeFactory(createEldoriaSummonHandlers, options.summonHandlers),
  });
}

module.exports = {
  registerEldoriaRoster,
  createEldoriaActor,
  createEldoriaBattle,
  eldoriaCharacterIds: skillSets.map(({ id }) => id),
  skillSets,
  source,
};
