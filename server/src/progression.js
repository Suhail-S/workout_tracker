// Progression suggestions. Pure functions, no DB access, unit-tested in test/progression.test.js.
//
// history: sessions for one exercise, most recent first, excluding today:
//   [{ date: "2026-09-01", sets: [{ w: 20, r: 12 }, ...] }, ...]
// target:  the routine's target string, e.g. "3 × 8–12", "3 × max reps", "15–20 min", "3 × 30–45s"

const NUM = "(\\d+(?:\\.\\d+)?)";
const RANGE = new RegExp(`${NUM}\\s*[–\\-—]\\s*${NUM}`);

export function parseTarget(target = "") {
  const t = String(target).toLowerCase();
  const out = { sets: null, repLow: null, repTop: null, kind: "reps" };

  const setsMatch = t.match(/^\s*(\d+)\s*[×x]/);
  if (setsMatch) out.sets = Number(setsMatch[1]);

  if (/\bmax\b/.test(t)) out.kind = "max";
  else if (/\bmin(ute)?s?\b/.test(t) || /\d\s*s(ec(ond)?s?)?\b/.test(t)) out.kind = "time";

  const range = t.match(RANGE);
  if (range) {
    out.repLow = Number(range[1]);
    out.repTop = Number(range[2]);
  } else {
    // "3 × 20 total", "3 × 10 / side" → single number after the ×
    const single = t.match(/[×x]\s*(\d+)/);
    if (single) out.repTop = Number(single[1]);
  }
  return out;
}

const workingWeight = (session) =>
  session.sets.reduce((m, s) => (s.w != null && s.w > m ? Number(s.w) : m), 0);

const loggedSets = (session) => session.sets.filter((s) => s.r != null && s.r > 0);

const totalReps = (session) => loggedSets(session).reduce((n, s) => n + Number(s.r), 0);

const fmtKg = (n) => (Number.isInteger(n) ? String(n) : String(Math.round(n * 100) / 100));

/**
 * Returns null or { kind: "increase" | "push-reps", fromKg, toKg, message }.
 * mode: "weight" | "reps" | "time_s" | "time_min" (from the exercise library); when given it
 * overrides what parseTarget guesses from the target text.
 */
export function suggest({ history = [], target = "", mode, n = 2, increment = 2.5 } = {}) {
  n = Math.max(1, Number(n) || 2);
  increment = Number(increment) || 2.5;

  const usable = history.filter((s) => s && loggedSets(s).length > 0);
  if (usable.length < n) return null;

  const recent = usable.slice(0, n);
  const ww = workingWeight(recent[0]);
  const sameWeight = recent.every((s) => workingWeight(s) === ww);
  if (!sameWeight) return null;

  const t = parseTarget(target);
  const timed = mode ? mode === "time_s" || mode === "time_min" : t.kind === "time";
  const weightBased = mode ? mode === "weight" : t.kind === "reps";
  const unit = timed
    ? mode === "time_min" || (!mode && /\bmin/.test(String(target).toLowerCase()))
      ? "min"
      : "s"
    : "reps";

  // Bodyweight / timed / max-effort work: nudge on reps, never on kilograms.
  if (ww === 0 || !weightBased) {
    if (recent.length < 2) return null;
    const last = totalReps(recent[0]);
    const prev = totalReps(recent[1]);
    if (last > prev) return null; // still improving, leave them alone
    const where = ww > 0 ? ` at ${fmtKg(ww)} kg` : "";
    const message =
      unit === "s"
        ? `${n} sessions${where} without a longer hold — try to beat ${last}s total today.`
        : unit === "min"
          ? `${n} sessions${where} at the same time — try to beat ${last} min today.`
          : `${n} sessions${where} without a rep increase — try to beat ${last} total reps today.`;
    return { kind: "push-reps", fromKg: ww, toKg: null, message };
  }

  const lastSets = loggedSets(recent[0]);
  const top = t.repTop;
  const hitTop = top != null && lastSets.every((s) => Number(s.r) >= top);

  if (hitTop) {
    const to = Math.round((ww + increment) * 100) / 100;
    return {
      kind: "increase",
      fromKg: ww,
      toKg: to,
      message: `${n} sessions at ${fmtKg(ww)} kg and every set hit ${top} — try ${fmtKg(to)} kg today.`,
    };
  }

  if (top != null) {
    return {
      kind: "push-reps",
      fromKg: ww,
      toKg: null,
      message: `${n} sessions at ${fmtKg(ww)} kg — aim for ${top} reps on every set, then add weight.`,
    };
  }
  return null;
}
