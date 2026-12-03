# Changelog

## 0.1.8 — Statistical analysis, validation and content profiles

- Renamed the profiles to LOTC (`lotc`) and FOD (`fod`), the package to `kyu-combat-engine`, and terminal configuration variables to `KYU_SEED`, `KYU_ENCOUNTER`, `KYU_SCHEDULER` and `KYU_OPENING`. The browser still uses `COMBATLAB_PROFILE`, with values `lotc` and `fod`; the product title remains Combat Lab.
- Renamed profile launch scripts to `lotc`, `lotc:web` and `fod:web`. Saved benchmark and experiment files created before the rename retain their former profile IDs.
- Composition analysis now uses a deterministic seeded sample without replacement when the combination count exceeds its limit; exhaustive runs retain their existing ordering.
- Hardened the local web server with an explicit static-file allowlist, malformed-path and request validation, byte-limited request bodies, cached state diagnostics and non-overlapping browser polling.
- Removed unused web glyph styles and consolidated duplicate hero and portrait rules while preserving responsive overrides.
- Formatted `ui/web/app.js` with Prettier 3 and added repository formatting configuration.

- Fixed Eldoria batch, composition and benchmark runs failing every battle with "No encounter given". Eldoria now defaults to the same shared training opponents as Terra (`data/trainingOpponents.js`), which also replaces three duplicated copies in the web server, Terra profile and Eldoria launcher. An explicit `opponentFactory` or `encounter` still takes precedence.
- `npm run benchmark -- run` now prints a warning and exits non-zero when any scenario has failed battles instead of reporting success.
- Added regression tests covering batch, benchmark and composition runs for every registered profile.
- Browser lab portraits: added 400 px thumbnails in `ui/web/portraits/thumb/` (about 60% smaller than the originals), and a silhouette fallback (server-side for missing `/portraits/thumb/*.webp`, plus a client-side `error` handler) so unfinished portraits no longer render as broken images. `npm run portraits` rebuilds thumbnails when originals are added or replaced (tracked by content hash in `thumb/manifest.json`), prints per-profile portrait coverage and warns about file-name casing mismatches; a new test fails if any thumbnail is stale.

- Restored configurable browser deployment: choose 1–5 active and 0–4 reserve slots (five total maximum); selected characters fill active slots first and reserves second, and unselected characters are excluded from battle. Default remains 3 active + 2 reserve.
- Phase 7 multi-battle simulation and batch analysis: configurable seeded profile batches with policy and turn-limit controls, aggregated battle outcomes and performance metrics; browser batch analysis and headless stress CLI support.

- Phase 12 reliability hardening: safer diagnostics for malformed snapshots, battle actors and event entries; expanded edge-case regression coverage.
- Simplified composition analysis by removing speculative character-pair synergy scoring; retained team win-rate statistics and role coverage.

- Added Wilson score 95% confidence intervals for team win-rate estimates.
- Added exploratory two-proportion z-tests versus pooled analysis baseline.
- Added Bonferroni adjustment for multiple composition comparisons.
- Added wins/trials, pooled confidence bounds, adjusted p-values and significance flags to composition analysis.
- Added statistical uncertainty and caveat text to composition analysis UI.
- Consolidated release documentation while preserving the `docs/` directory and historical changelog entries; removed generated logs/report artifacts.
- Updated package, stress-report and browser UI version labels to 0.1.8.
- Phase 13 replay & reproducibility: export portable JSON replay records with configuration, event trace, final actor/RNG snapshot, and SHA-256 integrity hash; replay verification reports match/mismatch. Added `npm run replay -- [seed] [output-file]` for a sample deterministic replay artifact.
- Preserved the regression suite as essential baseline validation.
- Phase 14 regression benchmark suite: profile-based benchmark scenarios with fixed seed ranges and configuration metadata; baseline/candidate comparisons for win rate, ally/enemy damage, average rounds, survival and per-character damage/survival; Wilson 95% win-rate intervals; low-sample notices; configurable thresholds; warning/critical regression flags and CLI run/compare commands.
- Phase 16 experiment portability: export validated batch and composition experiment envelopes as JSON or CSV, including configuration, seed ranges, aggregate metrics, battle summaries, ranked teams, role coverage and statistical findings. Added import validation, profile/config compatibility warnings, batch metric deltas, composition rank/win-rate/damage comparisons, web export/import/compare endpoints and UI controls, plus CLI export/validate/compare workflows.
- Phase 15 profile & data validation: roster ID/name/stat checks, actor-factory preflight, declarative skill-set shape validation, profile isolation probes, validation CLI and browser API preflight. Invalid profiles are blocked on startup, switching, and battle launch.
- Phase 17 release polish: expanded quick-start and command documentation; added consolidated `npm run verify` and syntax-only `npm run check:syntax` commands; audited package scripts/version metadata; extended ignore rules for generated verification, coverage and experiment artifacts. Publishing remains a preparation state: no license was selected or added, and the npm package remains private to prevent accidental registry publishing.
- Added GitHub Actions verification for Node.js 18.17, 20 and 22.
- Hardened profile batch input validation: explicit party selections now require unique profile members and respect the active-party limit, while omitted selections retain full-roster reserve behavior.
- Preserved invalid Terra numeric options for engine validation by replacing silent falsy fallback defaults with nullish defaults.
- Classified web API failures with explicit `400` malformed-JSON, `413` oversized-request, `422` validation, and `500` unexpected-error responses.
- Added API, batch and Terra option regression coverage, plus a prominent observational/statistical warning in composition analysis results.
- Replaced Terra’s generic compatibility actions with explicit gameplay kits for all 20 Terra characters. Kits now declare supported damage, healing, shields, buffs, debuffs, cleansing, damage-over-time, multi-hit, mode-selection and summon behaviors.
- Added Terra-specific Meo-9 summon behavior and adapted Terra skills to the shared declarative Eldoria runtime.
- Added runtime support for adaptive shield resistance and low-health conditional bonus damage.
- Terra skill descriptions are now generated from executable engine steps, so displayed text reflects implemented behavior instead of promising unsupported delayed, passive or field mechanics.
- Added full Terra profile validation and gameplay-kit regression coverage; all registered profiles and 109 tests pass under `npm run verify`.


## 0.1.7: modular battle composition and configurable battle data

- Split party selection and encounter/wave lifecycle out of `core/battle.js`; added focused
  damage handling, configuration and content-adapter modules to keep orchestration separate
  from loaders.
- Added injectable content loaders through `createBattle({ content })`, with defaults retained
  for every omitted loader.
- Added configurable named sides through `createBattle({ sides })`. Named sides map to the
  existing ally/enemy hostility groups, and actors/summons expose `sideId` while retaining `side`.
- Added configurable required stat sets through `createBattle({ statSet })`, including
  application-defined numeric stats while retaining the engine's required core stats.
- Preserved the existing mastery damage identities, deterministic simulator, balance analytics,
  build comparison, controller system, and UI injection interfaces.

### Breaking changes

- None. All new battle configuration is optional; existing factories and the `ally`/`enemy`
  side values remain supported.


## 0.1.6: separate physical baseline from mastery damage identities

- Removed character-level mastery assignments and the default Kinetic mastery.
- Basic attacks remain Physical damage and scale from ATK; mastery damage identities
  are declared by individual skills and use their configured scaling stats.
- Removed mastery assignment from enemy creation, actor previews, deployment filtering
  and controller-facing turn views. Per-identity mastery bonuses and resistances remain.

### Breaking changes

- Any code that reads a character's or enemy's mastery assignment field will need to be updated.
- Skill configurations that previously relied on a character-level mastery identity must now declare their own damage identity explicitly.

## 0.1.5: combat balance analytics and build comparison

- Added per-character event-stream analytics: damage dealt and received split by
  HP vs. shield absorption, healing, skill usage, KOs, survival rate and average
  remaining HP.
- Added per-skill effectiveness metrics: uses, damage per use, healing and shield
  utility, status applications and KOs. Attribution spans from action selection
  through the end of the actor's turn, so effects resolving before the `SkillUsed`
  event are credited to the skill that caused them.
- Added encounter-level metrics: outcome, duration, party survival, average
  remaining HP and a heuristic difficulty score. The difficulty score is a
  diagnostic proxy for tuning encounters, not a calibrated player-experience measure.
- Added enemy AI diagnostics for accepted and rejected decisions, target switching
  and low-HP finish-opportunity conversion; these are heuristics rather than
  ground-truth measures of policy quality.
- Analytics are aggregated while battles stream instead of being retained per
  battle, keeping large batches memory-bounded. Detailed per-battle analytics
  remain opt-in through `includeBattleSummaries`.
- Added `compareStressReports()` and `npm run compare -- [baseline] [candidate]`
  comparing win rate, battle duration, per-character damage and survival, skill
  damage per use, and configuration differences between two reports. Legacy 0.1.4
  reports load for summary-level comparison only; per-skill and per-battle diffs
  require both sides to be 0.1.5 or newer.
- Added regression coverage for event attribution, streaming aggregation,
  difficulty scoring, AI metrics, cross-build comparison and legacy report
  compatibility.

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
- Corrected package and internal changelog version metadata to 0.1.4; the preceding
  combat interaction hardening release is 0.1.3.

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
  as newly applied.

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
  boundaries.

## 0.1.1: bug fix for probability validation in the skill interpreter

- Probabilities must be numeric, finite, and within 0–100. Invalid inputs throw a
  descriptive `RangeError` without consuming RNG state.
- Deterministic behavior preserved for valid inputs.
- Added four tests covering seed normalization, deterministic sequences, boundaries
  and invalid inputs.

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
- Removed character-specific passive handlers (catalyst, tether, reinforcement, fracture,
  recoil dampeners, resistance-on-heal), the `consumeTetherMarks` effect and its validation,
  and old status labels. Added `data/placeholderPassive.js` and an empty `ROLE_PRIORITY` table.
- Terminal I/O moved out of `core/`: `createBattle` takes an injected `ui` (silent headless
  default, `ui/terminal.js` for readline play). `battleLog` moved to `core/`. The `input`
  and `promptOutput` options moved to `createTerminalUI`.
- Content registries now support `register(id, definition)`; factions use `registerFaction()`.
- Party/roster minimums relaxed: `maxActive` is a cap, rosters and encounter waves need only one combatant.
- Node engine requirement raised to 18.17 (recursive `readdir` used by the layering test).
- Fresh tests: engine smoke, determinism, reserve deployment, empty-registry guards,
  registration, injected UI, layering guard and small parties.
