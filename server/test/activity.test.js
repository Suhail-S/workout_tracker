import { test } from "node:test";
import assert from "node:assert/strict";
import { isTargetDay } from "../src/activity.js";

// 2026-09-07 is a Monday
test("disabled → never a target day", () => {
  assert.equal(isTargetDay({ enabled: false, mode: "daily" }, "2026-09-07"), false);
  assert.equal(isTargetDay(null, "2026-09-07"), false);
});

test("daily → every day", () => {
  const s = { enabled: true, mode: "daily" };
  for (let i = 7; i <= 13; i++) assert.equal(isTargetDay(s, `2026-09-${i}`), true);
});

test("days → only the chosen weekdays", () => {
  const s = { enabled: true, mode: "days", weekdays: [1, 3, 5] }; // Mon Wed Fri
  assert.equal(isTargetDay(s, "2026-09-07"), true); // Mon
  assert.equal(isTargetDay(s, "2026-09-08"), false); // Tue
  assert.equal(isTargetDay(s, "2026-09-09"), true); // Wed
  assert.equal(isTargetDay(s, "2026-09-12"), false); // Sat
  assert.equal(isTargetDay(s, "2026-09-13"), false); // Sun
  assert.equal(isTargetDay({ enabled: true, mode: "days", weekdays: [0, 6] }, "2026-09-13"), true);
});

test("alternate → every other day from the anchor, both directions", () => {
  const s = { enabled: true, mode: "alternate", anchor: "2026-09-07" };
  assert.equal(isTargetDay(s, "2026-09-07"), true);
  assert.equal(isTargetDay(s, "2026-09-08"), false);
  assert.equal(isTargetDay(s, "2026-09-09"), true);
  assert.equal(isTargetDay(s, "2026-09-06"), false);
  assert.equal(isTargetDay(s, "2026-09-05"), true);
  assert.equal(isTargetDay({ enabled: true, mode: "alternate", anchor: null }, "2026-09-08"), true);
});
