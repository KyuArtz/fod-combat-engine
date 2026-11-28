# F.O.D. Combat Engine (clean start)

A dependency-free Node.js turn-based combat engine and deterministic battle
simulator. This is a clean baseline: the engine, systems and UI are in place,
but there are **no characters, enemies, encounters, skills, reports or legacy
docs yet**. Everything content-related is an empty registry waiting to be filled.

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


## Deterministic stress testing (0.1.4)

Run a seeded batch using the generic test parties:

```bash
npm run stress -- 1000 1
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
