const test = require("node:test");
const assert = require("node:assert/strict");
const { createBattle } = require("../core/battle");
const { playHeadless } = require("../testkit/headless");
const { createTestParty } = require("../testkit/testActors");

const partyFactory = ({ side }) => createTestParty({ side, count: 3 });
const opponentFactory = ({ side }) => createTestParty({ side, count: 3 });

function play(seed, extra = {}) {
  return playHeadless({ partyFactory, opponentFactory, seed, maxActive: 3, ...extra });
}

test("a battle between generic test parties runs to a result", async () => {
  const { result, rounds } = await play(1);
  assert.ok(["VICTORY", "DEFEAT"].includes(result));
  assert.ok(rounds > 0);
});

test("the same seed replays the same battle", async () => {
  const a = await play(42);
  const b = await play(42);
  assert.equal(a.result, b.result);
  assert.equal(a.rounds, b.rounds);
  assert.deepEqual(a.events.history, b.events.history);
});

test("reserve members deploy when an active member falls", async () => {
  const { events } = await play(7, {
    partyFactory: ({ side }) => createTestParty({ side, count: 4 }),
    maxActive: 3,
  });
  assert.ok(events.history.some((event) => event.type === "ReserveDeployed"));
});
