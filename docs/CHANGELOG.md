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

## 0.1.2: combat reliability pass

- Damage calculations clamp critical chance to 0–100%, prevent negative defense from
  amplifying damage, validate damage power and reject invalid RNG outputs.
- Damage and healing application reject negative and non-finite amounts.
- Status application validates IDs, payloads, durations, stackability and DoT values;
  defeated actors no longer receive new statuses.
- Cooldown helpers validate skill keys and costs, handle malformed cooldown state safely,
  and ignore non-finite MP discounts.
- Skill execution validates living targets and correct target sides before payment.
  If a skill handler throws, in-memory combatant state, RNG state, spawned actors and
  battle timers are restored before the error is rethrown. Already-emitted UI messages
  and external event-listener side effects cannot be rolled back.
- Enemy targeting handles missing/invalid HP and stat values safely; AI policy validation
  rejects malformed HP thresholds, condition keys and action definitions.
- Added isolated regression coverage for damage, status, cooldown, skill transaction and AI
  boundaries. Test suite now contains 27 passing tests.


## 0.1.3: combat interaction hardening

- Fixed cooldown timing: a newly assigned cooldown no longer loses a turn at the
  actor's very next turn-start. A cooldown of N now keeps the skill unavailable
  for N complete subsequent actor turns.
- Implemented explicit stackable-status accumulation with independent durations.
  Stack count now scales stat modifiers, DoT ticks, healing-over-time, damage
  modifiers and resistance modifiers; non-stackable reapplication still refreshes
  duration without increasing potency.
- Added integration coverage for DoT/shield ordering, resistance before shield
  absorption, independent status-stack expiry and potency, cooldown timing,
  conditional enemy AI skill selection, and multi-hit termination on defeat.
- Added an interpreter-level regression test confirming skill use marks cooldowns
  as newly applied. Test suite now contains 34 passing tests.

## 0.1.4: deterministic battle stress testing

- Added a headless seeded batch simulator with configurable battle count, seed range,
  per-battle actor-turn limits, controller policy and optional per-battle summaries.
- Added deterministic replay checks at a configurable interval; replay mismatches retain
  the failing seed and are reported separately from battle crashes.
- Added post-battle state validation for actor identity, HP/MP bounds, alive/defeated
  consistency, status/shield storage, shield values, round counters and RNG state.
- Added machine-readable balance metrics for outcomes, win rate, rounds, turns, damage,
  shield absorption, healing, skill usage, basic attacks, deaths, status applications
  and rejected decisions, plus median and 95th-percentile battle duration.
- Added a configurable actor-turn safety limit to stop runaway battle loops and report
  the reproducible seed as a TURN_LIMIT failure.
- Added `npm run stress -- [battleCount] [startSeed]` for local batch runs.
- Added stress-runner regression tests for batch reports, replay determinism, turn-limit
  detection, invalid-state detection and configuration validation.
