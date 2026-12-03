"use strict";

const eldoria = require("../eldoria");
const source = eldoria.source;
const roster = source.rosters.eldoria;

function listCharacters() {
  return roster.map((entry) => {
    const character = source.charactersInfo[entry.id] || {};
    return {
      id: entry.id,
      name: character.name || entry.displayName,
      faction: character.faction || entry.faction,
      role: character.role || (entry.roles || []).join(" / "),
      codename: character.codename || entry.subtitle,
      stats: character.stats || {},
      portrait: source.backgrounds[entry.id]?.portrait || null,
      profile: entry.profile || null,
      subtitle: entry.subtitle || null,
    };
  });
}


module.exports = {
  id: "eldoria",
  name: "Eldoria",
  description: "Fantasy character content profile",
  listCharacters,
  characterIds: eldoria.eldoriaCharacterIds,
  createActor: eldoria.createEldoriaActor,
  createBattle: eldoria.createEldoriaBattle,
  skillSets: eldoria.skillSets,
  source,
};
