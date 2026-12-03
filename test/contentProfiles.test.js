"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const registry = require("../content/profiles");

test("profile registry exposes the active adapter through neutral metadata", () => {
  const available = registry.listProfiles();
  assert.ok(available.some((entry) => entry.id === "eldoria" && entry.name === "Eldoria"));
  const profile = registry.loadProfile("eldoria");
  assert.equal(profile.id, "eldoria");
  assert.equal(typeof profile.createActor, "function");
  assert.equal(typeof profile.createBattle, "function");
  assert.ok(profile.characterIds.length >= 1);
  assert.equal(profile.listCharacters().length, profile.characterIds.length);
});

test("profile registry provides clear errors for unsupported profiles", () => {
  assert.throws(() => registry.loadProfile("hollow"), /Unknown content profile.*Available profiles: eldoria, terra/);
});
