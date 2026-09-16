import { test } from "node:test";
import assert from "node:assert/strict";
import { rotate, reconcile, offsetOf, orderFor } from "../src/rotation.js";

const IDS = ["a", "b", "c", "d"];

test("rotate shifts left by the offset and wraps", () => {
  assert.deepEqual(rotate(IDS, 0), IDS);
  assert.deepEqual(rotate(IDS, 1), ["b", "c", "d", "a"]);
  assert.deepEqual(rotate(IDS, 2), ["c", "d", "a", "b"]);
  assert.deepEqual(rotate(IDS, 4), IDS);
  assert.deepEqual(rotate(IDS, 5), ["b", "c", "d", "a"]);
  assert.deepEqual(rotate([], 3), []);
});

test("orderFor: each session starts one exercise later", () => {
  assert.deepEqual(orderFor({ ids: IDS, priorSessions: 0 }).order, IDS);
  assert.deepEqual(orderFor({ ids: IDS, priorSessions: 1 }), { order: ["b", "c", "d", "a"], offset: 1 });
  assert.deepEqual(orderFor({ ids: IDS, priorSessions: 2 }), { order: ["c", "d", "a", "b"], offset: 2 });
  assert.deepEqual(orderFor({ ids: IDS, priorSessions: 6 }), { order: ["c", "d", "a", "b"], offset: 2 });
});

test("orderFor: rotation off → canonical order", () => {
  assert.deepEqual(orderFor({ ids: IDS, enabled: false, priorSessions: 3 }), { order: IDS, offset: 0 });
  assert.deepEqual(orderFor({ ids: IDS, enabled: false, stored: ["d", "a", "b", "c"] }), { order: IDS, offset: 0 });
});

test("orderFor: a stored order for today wins and is reconciled with edits to the day", () => {
  // exercise "b" removed from the day, "e" added since the session was created
  const r = orderFor({ ids: ["a", "c", "d", "e"], stored: ["c", "d", "a", "b"], priorSessions: 9 });
  assert.deepEqual(r.order, ["c", "d", "a", "e"]);
  assert.equal(r.offset, 1); // "c" is index 1 of the current list
});

test("reconcile / offsetOf edge cases", () => {
  assert.deepEqual(reconcile(null, IDS), IDS);
  assert.deepEqual(reconcile(["z"], IDS), IDS);
  assert.equal(offsetOf(["z"], IDS), 0);
  assert.equal(offsetOf([], IDS), 0);
  assert.equal(offsetOf(["d"], IDS), 3);
});

test("a single-exercise day never rotates", () => {
  assert.deepEqual(orderFor({ ids: ["a"], priorSessions: 5 }), { order: ["a"], offset: 0 });
});
