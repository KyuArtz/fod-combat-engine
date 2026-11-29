# Changelog

## 0.1.0: clean start

- Created from the B6.4B prototype with all content removed: characters, enemies,
  encounters, skill data, faction/tactical AI, reference data, reports and old docs.
- Engine, systems and UI kept as-is, except:
  - No default roster or encounter. `createBattle` needs `partyFactory`/interactive
    selection and either `encounter` or `opponentFactory`.
  - Content loaders (`characters/skills.js`, `roster.js`, `enemies.js`) read from empty registries.
  - Faction list in `systems/factionAffinities.js` is empty.
  - Passive default status id `verraToxicResistance` renamed to `affinityResistance`.
- Removed CLI simulation and experiment tools (they were built around the old roster).
- Fresh tests: engine smoke, determinism, reserve deployment, empty-registry guards.
- Removed character-specific passive handlers (catalyst, tether, reinforcement, fracture,
  recoil dampeners, resistance-on-heal), the `consumeTetherMarks` effect and its validation,
  and old status labels. Added `data/placeholderPassive.js` and an empty `ROLE_PRIORITY` table.
- Terminal I/O moved out of `core/`: `createBattle` takes an injected `ui` (silent headless
  default, `ui/terminal.js` for readline play). `battleLog` moved to `core/`. The `input` and
  `promptOutput` options moved to `createTerminalUI`.
- Content registries now support `register(id, definition)`; factions use `registerFaction()`.
- Party/roster minimums relaxed: `maxActive` is a cap, rosters and encounter waves need only one combatant.
- Node engine requirement raised to 18.17 (recursive `readdir` used by the layering test).
- New tests: registration, injected UI, layering guard, small parties (13 total).


## 0.1.1: bug fix for probability validation in the skill interpreter

- Probabilities must be numeric, finite, and within 0–100
- Invalid inputs throw a descriptive RangeError without consuming RNG state
- Deterministic behavior preserved for valid inputs
- Four new tests covering seed normalization, deterministic sequences, boundaries, and invalid inputs
