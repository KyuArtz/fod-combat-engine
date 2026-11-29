const { getActiveTaunter, hasActiveTaunt } = require("../systems/targetingRules");

// Target priority by actor.role for the "supportPriority" selection. Placeholder:
// empty until roles are defined, so only the missing-HP term affects the score.
// Example: { healer: 50, support: 30, damage: 18 }.
const ROLE_PRIORITY = Object.freeze({});

function enemyTarget(state, actor, alive) {
  const targets = alive(state, "ally").filter((target) => (!target.summon || target.targetableByEnemy) &&
    !Object.values(target.statuses || {}).some((status) => status.untargetable));
  if (!targets.length) return null;
  // Shared payload-based Taunt lookup: longest duration wins; ties keep formation order.
  const taunter = getActiveTaunter(targets);
  if (taunter) return taunter;

  switch (actor.targetSelection || "weakest") {
    case "frontline":
      return targets[0];
    case "supportPriority": {
      const rolePriority = ROLE_PRIORITY;
      return targets.reduce((best, current) => {
        const bestScore = (rolePriority[best.role] || 0) + (1 - best.hp / best.stats.HP) * 12;
        const currentScore = (rolePriority[current.role] || 0) + (1 - current.hp / current.stats.HP) * 12;
        return currentScore > bestScore ? current : best;
      });
    }
    case "highestThreat":
      return targets.reduce((best, current) =>
        (current.stats.ATK + current.stats.MPow) > (best.stats.ATK + best.stats.MPow) ? current : best);
    case "highestMasteryPower":
      return targets.reduce((best, current) => current.stats.MPow > best.stats.MPow ? current : best);
    case "weakest":
    default:
      return targets.reduce((weakest, current) =>
        current.hp / current.stats.HP < weakest.hp / weakest.stats.HP ? current : weakest);
  }
}

module.exports = { enemyTarget, hasActiveTaunt };
