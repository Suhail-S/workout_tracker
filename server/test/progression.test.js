import { test } from "node:test";
import assert from "node:assert/strict";
import { parseTarget, suggest } from "../src/progression.js";

const sess = (date, w, reps) => ({ date, sets: reps.map((r) => ({ w, r })) });

test("parseTarget reads sets and rep ranges", () => {
  assert.deepEqual(parseTarget("3 × 8–12"), { sets: 3, repLow: 8, repTop: 12, kind: "reps" });
  assert.equal(parseTarget("3 × 20 total").repTop, 20);
  assert.equal(parseTarget("3 × 10 / side").repTop, 10);
  assert.equal(parseTarget("3 × max reps").kind, "max");
  assert.equal(parseTarget("15–20 min").kind, "time");
  assert.equal(parseTarget("3 × 30–45s").kind, "time");
  assert.equal(parseTarget("3 × 20–30s / side").kind, "time");
});

test("no suggestion until N sessions exist", () => {
  const history = [sess("2026-09-01", 20, [12, 12, 12])];
  assert.equal(suggest({ history, target: "3 × 8–12", n: 2 }), null);
});

test("same weight for N sessions and all sets at the top → increase", () => {
  const history = [sess("2026-09-03", 20, [12, 12, 12]), sess("2026-09-01", 20, [12, 11, 10])];
  const s = suggest({ history, target: "3 × 8–12", n: 2, increment: 2.5 });
  assert.equal(s.kind, "increase");
  assert.equal(s.fromKg, 20);
  assert.equal(s.toKg, 22.5);
  assert.match(s.message, /22\.5 kg/);
});

test("same weight but reps under the top → push-reps", () => {
  const history = [sess("2026-09-03", 20, [12, 11, 9]), sess("2026-09-01", 20, [12, 10, 10])];
  const s = suggest({ history, target: "3 × 8–12", n: 2 });
  assert.equal(s.kind, "push-reps");
  assert.equal(s.toKg, null);
  assert.match(s.message, /12 reps/);
});

test("different weights → null", () => {
  const history = [sess("2026-09-03", 22.5, [12, 12, 12]), sess("2026-09-01", 20, [12, 12, 12])];
  assert.equal(suggest({ history, target: "3 × 8–12", n: 2 }), null);
});

test("respects N = 3", () => {
  const two = [sess("2026-09-03", 20, [12, 12, 12]), sess("2026-09-01", 20, [12, 12, 12])];
  assert.equal(suggest({ history: two, target: "3 × 8–12", n: 3 }), null);
  const three = [...two, sess("2026-08-28", 20, [12, 12, 12])];
  assert.equal(suggest({ history: three, target: "3 × 8–12", n: 3 }).kind, "increase");
});

test("bodyweight / timed targets never suggest kilograms", () => {
  const stalled = [sess("2026-09-03", 0, [15, 12, 10]), sess("2026-09-01", 0, [15, 13, 10])];
  const s = suggest({ history: stalled, target: "3 × max reps", n: 2 });
  assert.equal(s.kind, "push-reps");
  assert.equal(s.toKg, null);
  assert.match(s.message, /37 total reps/);

  const improving = [sess("2026-09-03", 0, [40, 40, 40]), sess("2026-09-01", 0, [35, 35, 35])];
  assert.equal(suggest({ history: improving, target: "3 × 30–45s", n: 2 }), null);

  const timed = [sess("2026-09-03", 0, [40, 40]), sess("2026-09-01", 0, [40, 40])];
  assert.match(suggest({ history: timed, target: "3 × 30–45s", n: 2 }).message, /longer hold — try to beat 80s total today/);
});

test("explicit mode overrides the target text", () => {
  // timed exercise whose target doesn't mention seconds
  const timed = [sess("2026-09-03", 0, [40, 40]), sess("2026-09-01", 0, [40, 40])];
  const s = suggest({ history: timed, target: "2 × hold", mode: "time_s", n: 2 });
  assert.equal(s.kind, "push-reps");
  assert.match(s.message, /beat 80s total today/);
  const m = suggest({ history: timed, target: "2 × hold", mode: "time_min", n: 2 });
  assert.match(m.message, /beat 80 min today/);

  // bodyweight reps mode never suggests kg even if someone typed a weight
  const bw = [sess("2026-09-03", 5, [12, 12, 12]), sess("2026-09-01", 5, [12, 12, 12])];
  const b = suggest({ history: bw, target: "3 × 8–12", mode: "reps", n: 2 });
  assert.equal(b.kind, "push-reps");
  assert.equal(b.toKg, null);
});

test("sessions with no logged reps are ignored", () => {
  const history = [
    { date: "2026-09-05", sets: [{ w: 20, r: null }] },
    sess("2026-09-03", 20, [12, 12, 12]),
    sess("2026-09-01", 20, [12, 12, 12]),
  ];
  assert.equal(suggest({ history, target: "3 × 8–12", n: 2 }).kind, "increase");
});
