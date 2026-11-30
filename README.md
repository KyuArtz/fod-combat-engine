# F.O.D. Combat Engine (clean start)

A dependency-free Node.js turn-based combat engine and deterministic battle
simulator. This is a clean baseline: the engine, systems and UI are in place,
but there are **no playable characters, enemy kits, encounters or skill kits yet**.
The simulator can generate diagnostic reports using generic test parties while
game-specific content is being built.

## Requirements

- Node.js 18 or newer
- No third-party dependencies

## Quick start

```bash
npm test     # engine tests (generic test actors only)
npm start    # tells you what's missing until a faction and encounter exist
```

## What's included

| Folder | Purpose |
|---|---|
| `core/` | Terminal-free battle setup, turn engine/runner, action resolver, controllers, events, seeded RNG, skill interpreter and data validation, telemetry |
| `systems/` | Damage, shields, status effects, cooldowns, readiness schedulers (threshold + legacy), opening initiative, formation/reserves, passive/effect/summon registries, faction affinity schema |
| `ui/` | Terminal UI (`terminal.js`): battle menu, status display, deployment selection |
| `ai/` | Generic enemy AI runner and targeting rules |
| `characters/` | Actor factory plus loaders for rosters, skills and enemies (all registries empty) |
| `data/` | Empty registries for encounters, enemies, enemy skills, enemy AI policies, faction affinities |
| `testkit/` | Generic placeholder actors and a headless battle runner for tests |
| `test/` | Fresh engine tests |
| `docs/` | Fresh architecture notes, changelog and roadmap |

## Adding content

Content is registered at runtime, before `createBattle` is called. Every registry
(`characters/skillData`, `data/enemies`, `data/enemySkills`, `data/enemyAI`, `data/encounters`)
is a plain object keyed by id with a `register(id, definition)` method.

```js
const { registerFaction } = require("./characters/roster");
require("./characters/skillData").register("myHero", myHeroSkillData);
require("./data/enemies").register("my-enemy", myEnemy);
require("./data/encounters").register("myFight", { id: "myFight", name: "My Fight", enemies: ["my-enemy"] });
registerFaction({ id: "guild", label: "The Guild", factory: ({ side }) => createGuildParty(side) });
```

- **Character**: skill data plus actors built with `makeActor` (see `testkit/testActors.js`
  for the minimum shape). `registerFaction` also registers the faction id for affinity profiles.
- **Enemy / encounter**: definitions in `data/enemies` and `data/encounters`; encounters can have
  any number of enemies per wave (at least one).
- **Passives**: start from `data/placeholderPassive.js`; add handlers with `register` on the passive registry.

Skill data is validated by `core/skillDataValidation.js`, which is the reference for accepted fields.

## Damage identities

Basic attacks use **Physical** damage and scale from `ATK`. Characters do not carry a
character-level `mastery` assignment. Mastery damage identities are separate,
skill-defined damage types (the sci-fi equivalent of elemental or magical damage):
each mastery-based skill declares its damage identity and may choose its scaling stat
(for example `MPow`). `stats.masteryBonus` and `stats.masteryResistance` hold
per-identity modifiers; they do not determine a character's basic attack type.

## Runtime configuration

| Variable | Values | Default | Purpose |
|---|---|---|---|
| `FOD_SCHEDULER` | `threshold`, `legacy` | `threshold` | Readiness scheduler |
| `FOD_OPENING` | `player-first`, `speed` | `player-first` | Opening initiative policy |
| `FOD_SEED` | unsigned 32-bit integer | random | Reproducible battle seed |
| `FOD_ENCOUNTER` | encounter id | none | Encounter for `npm start` |

## Running a battle from code

`core/` contains no terminal code. Prompts and screens come from an injected `ui`; the
default is a silent headless UI, so scripted battles need a player controller and a `partyOrder`.

```js
const { createBattle } = require("./core/battle");
const { createTerminalUI } = require("./ui/terminal");

const battle = createBattle({
  ui: createTerminalUI(),                           // omit for headless runs
  partyFactory: ({ side }) => myParty(side),        // player roster
  opponentFactory: ({ side }) => myOpponents(side), // or: encounter: "myFight"
  partyOrder: ["a", "b"],                           // skips the formation prompt (headless)
  controllers: { player: myController },            // see core/controllers.js
  seed: 42,
  maxActive: 3,                                     // a cap: smaller parties fill fewer slots
});
const result = await battle.run(); // "VICTORY" | "DEFEAT"
battle.close();
```

A custom `ui` (GUI, test double) only needs the methods listed in `core/headlessUI.js`.
`testkit/headless.js` wraps all of this for silent, scripted battles.

### Injectable content, named sides and stat sets

`createBattle()` keeps the built-in content loaders by default, but individual loaders can
be replaced through `content`. The available keys are `encounters`, `validateEncounterData`,
`createEncounterWaveEnemies`, `createEncounterReinforcements`, `createPlayableRoster`,
`playableFactions`, `createSkills` and `enemyPolicies`.

Named sides and application-specific numeric stats can be declared without changing the
existing actor contract:

```js
const battle = createBattle({
  // Multiple named sides can share an ally/enemy hostility allegiance.
  sides: [
    { id: "coalition", allegiance: "ally", label: "Coalition" },
    { id: "raiders", allegiance: "enemy", label: "Raiders" },
    { id: "sentinels", allegiance: "enemy", label: "Sentinels" },
  ],
  // Core stats remain required; FOCUS becomes an additional required stat.
  statSet: ["HP", "MP", "ATK", "MPow", "DEF", "RES", "SPD", "CritRate", "Evasion", "FOCUS"],
  partyFactory: ({ side, sideId, statSet }) => createParty({ side, sideId, statSet }),
  opponentFactory: ({ side, sideId, statSet }) => createOpponents({ side, sideId, statSet }),
});
```

Actors retain `side: "ally"` or `side: "enemy"` for compatibility and may additionally
carry `sideId` to identify their named side; summons inherit their owner's named side. The current targeting and victory rules still
operate across the two hostility allegiances; independent free-for-all combat is not yet
implemented. Custom stat sets extend the required numeric stats but cannot replace the
engine's core HP/MP/ATK/MPow/DEF/RES/SPD semantics.


## Deterministic stress testing and balance analytics (0.1.5)

Run a seeded batch using the generic test parties:

```bash
npm run --silent stress -- 1000 1
```

The arguments are `[battleCount] [startSeed]`. The default run performs 1,000
battles beginning at seed 1, limits each battle to 1,000 actor turns, and replays
every tenth seed to check determinism. The JSON report includes outcomes, battle
length percentiles, damage/healing/skill metrics, invalid-state failures, crashes,
turn-limit failures and reproducible seeds.

For a custom game roster, import `runStressTest` from `simulator/stressTest.js`
and supply fresh `partyFactory` and `opponentFactory` functions. Factories must
create new actor instances for every battle. Set `includeBattleSummaries: true`
to retain per-battle metrics, or `verifyEvery: 0` to disable replay checks.


## Combat balance analytics (0.1.5)

Stress-test reports now include aggregate analytics in addition to the original
crash, state-validation and determinism checks:

- Per-character damage, HP damage, shield damage, healing, skill usage, KOs,
  survival rate and average remaining HP.
- Per-skill uses, damage per use, healing/shield utility, status applications
  and KOs. Skill damage is attributed from the action event through the end of
  that actor's turn, because `SkillUsed` is emitted after skill effects resolve.
- Encounter win/loss outcomes, average duration, party KOs, survival, remaining
  HP and a transparent heuristic difficulty score. The score is a comparison aid,
  not a calibrated measure of player-perceived difficulty.
- Enemy AI decision acceptance/rejection, target switching and low-HP finish
  opportunity conversion. These are diagnostic heuristics, not proof of optimal play.

Save reports and compare builds:

```bash
npm run --silent stress -- 1000 1 > baseline.json
# Change the roster, AI, balance or engine and run the same seed range:
npm run --silent stress -- 1000 1 > candidate.json
npm run --silent compare -- baseline.json candidate.json
```

`compareStressReports(baseline, candidate)` is also exported from `index.js`.
It compares summary outcomes, per-character damage/survival and per-skill
effectiveness, and flags differing seed ranges, turn limits, active-party sizes
or controller policies. Legacy 0.1.4 reports can be compared on summary metrics;
they do not contain the newer per-character/per-skill analytics. For a fair
balance comparison, keep encounter factories, seed ranges, party sizes and
controller policies identical.
