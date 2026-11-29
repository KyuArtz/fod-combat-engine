# Architecture

Short map of the engine as it stands in this clean baseline.

## Layers

- **`core/battle.js`** wires everything together: state, event bus, skills, controllers,
  turn engine, formation, and encounter/wave flow. `createBattle(options)` returns
  `{ run, close, state, events, dealDamage }`.
- **`core/turnEngine.js` / `core/turnRunner.js`** run rounds and individual turns. The
  runner asks a *controller* for a decision each turn.
- **Controllers** (`player`, `enemy`, `summon`) are functions or `{ chooseAction(view) }`
  objects. Headless controllers live in `core/controllers.js`; the terminal menu is `ui/battleMenu.js`.
- **`core/turnView.js`** builds the read-only view a controller sees (legal actions and targets).
- **Skills** are declarative data, validated by `core/skillDataValidation.js` and executed by
  `core/skillInterpreter.js`. Effects, passives and summons dispatch through the registries in
  `systems/effects`, `systems/passives` and `systems/summons`.
- **Readiness** is pluggable: `systems/thresholdCombatReadiness.js` (default) or
  `systems/combatReadiness.js` (legacy). `systems/openingInitiative.js` optionally lets the
  player's side act first.
- **Formation** (`systems/formation.js`) manages active slots, the reserve queue, deployment
  on defeat, and win/loss detection.
- **Events**: `core/combatEvents.js` and `core/eventBus.js` emit typed events (optionally
  recorded) alongside the readable log from `ui/battleLog.js`.
- **Determinism**: all randomness flows through `core/rng.js`; the same seed and decisions
  replay the same battle.

## UI boundary

`core/` never touches the terminal. `createBattle({ ui })` takes an object with `ask`, `close`,
`showParty`, `showStatus`, `createBattleMenu` and `createDeploymentSelector`
(`core/headlessUI.js` defines the contract and a silent default; `ui/terminal.js` is the
readline implementation). A test guards that `core/` stays free of readline/stdin/`ui/` imports.

## Content boundaries

The engine never branches on character ids. Content enters through registries:

All registries accept `register(id, definition)` at runtime (`core/registry.js`);
factions use `registerFaction()`.

| Registry | File |
|---|---|
| Playable factions | `characters/roster.js` |
| Character skill data | `characters/skillData/index.js` |
| Enemies | `data/enemies/index.js` |
| Enemy skills | `data/enemySkills/index.js` |
| Enemy AI policies | `data/enemyAI/index.js` |
| Encounters | `data/encounters/index.js` |
| Faction ids / affinities | `systems/factionAffinities.js`, `data/factionAffinities.js` |

## Placeholders

- **Passives:** `data/placeholderPassive.js` is the default passive (no effect, announces itself).
  `systems/passives/registry.js` keeps only generic handlers: announce, HP-threshold flags,
  timed passives, flag set/clear, and apply/consume statuses on damage, evade or skill use.
- **Roles:** `ROLE_PRIORITY` in `ai/targeting.js` is empty until you define roles.

## Known limits

- `core/battle.js` is still one large wiring function and imports the content loaders in `characters/`.
- Two sides only (`ally`, `enemy`); fixed stat set; `maxActive` capped at 1-5.
- Portability: the engine is plain CommonJS for Node 18.17+. Remaining Node-specific pieces are
  `node:crypto` in `core/rng.js` and `structuredClone`; everything terminal-related is in `ui/`.

## Notes for the next pass

- `systems/damage.js` and `core/actionResolver.js` still contain two inherited status
  mechanics (`tacticalMark` crit bonus and `retaliation`). Keep or remove them with your new design.
