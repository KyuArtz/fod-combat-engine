const { getActiveTaunter, hasActiveTaunt } = require("../systems/targetingRules");

// Target priority by actor.role for the "supportPriority" selection. Placeholder:
// empty until roles are defined, so only the missing-HP term affects the score.
// Example: { healer: 50, support: 30, damage: 18 }.
const ROLE_PRIORITY = Object.freeze({});

function hpRatio(actor) {
  const maxHp = actor?.stats?.HP;
  if (!Number.isFinite(maxHp) || maxHp <= 0 || !Number.isFinite(actor.hp)) return 1;
  return Math.max(0, Math.min(1, actor.hp / maxHp));
}

function finiteStat(actor, key) {
  const value = actor?.stats?.[key];
  return Number.isFinite(value) ? value : 0;
}

function enemyTarget(state, actor, alive) {
  const targets = alive(state, "ally").filter((target) => target?.alive && (!target.summon || target.targetableByEnemy) &&
    !Object.values(target.statuses || {}).some((status) => status?.untargetable));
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
        const bestScore = (rolePriority[best.role] || 0) + (1 - hpRatio(best)) * 12;
        const currentScore = (rolePriority[current.role] || 0) + (1 - hpRatio(current)) * 12;
        return currentScore > bestScore ? current : best;
      });
    }
    case "highestThreat":
      return targets.reduce((best, current) =>
        (finiteStat(current, "ATK") + finiteStat(current, "MPow")) > (finiteStat(best, "ATK") + finiteStat(best, "MPow")) ? current : best);
    case "highestMasteryPower":
      return targets.reduce((best, current) => finiteStat(current, "MPow") > finiteStat(best, "MPow") ? current : best);
    case "weakest":
    default:
      return targets.reduce((weakest, current) =>
        hpRatio(current) < hpRatio(weakest) ? current : weakest);
  }
}

module.exports = { enemyTarget, hasActiveTaunt };
