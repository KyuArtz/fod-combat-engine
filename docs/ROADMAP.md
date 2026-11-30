# Roadmap

- [ ] Define the first faction and register it in `characters/roster.js`
- [ ] Add the first characters (skill data + actors) and tests for each kit
- [ ] Add the first enemy, enemy skills, AI policy and encounter
- [ ] Write real passive handlers as kits need them
- [ ] Decide whether to keep `tacticalMark` and `retaliation` mechanics
- [ ] Rebuild a headless simulator CLI around the new roster
- [ ] Fill in `ROLE_PRIORITY` in `ai/targeting.js` once roles exist
- [x] Split `core/battle.js` orchestration into focused modules and inject the content loaders
- [x] Make named sides and the stat set configurable while preserving ally/enemy compatibility
- [ ] Add independent multi-side hostility, targeting and victory rules (free-for-all), if needed
- [ ] Support replacing the canonical HP/MP/ATK/MPow/DEF/RES/SPD stat semantics, if needed
