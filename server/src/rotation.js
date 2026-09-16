// Exercise-order rotation within a routine day (pure, no DB). Tested in test/rotation.test.js.
//
// Session 1: A B C D · session 2: B C D A · session 3: C D A B … so every exercise takes a turn
// at the front and nobody always does the same movement tired at the end.

/** Rotate `ids` left by `offset` positions. */
export const rotate = (ids, offset) => {
  const n = ids.length;
  if (!n) return [];
  const k = ((offset % n) + n) % n;
  return [...ids.slice(k), ...ids.slice(0, k)];
};

/**
 * Bring a stored order in line with the day's current exercise list: drop ids that were removed
 * from the day, append ids that were added since (in canonical order).
 */
export const reconcile = (stored, ids) => {
  const current = new Set(ids);
  const kept = (stored || []).filter((id) => current.has(id));
  const seen = new Set(kept);
  return [...kept, ...ids.filter((id) => !seen.has(id))];
};

/** Which canonical position the given order starts at (0 when it can't be told). */
export const offsetOf = (order, ids) => {
  if (!order?.length || !ids.length) return 0;
  const i = ids.indexOf(order[0]);
  return i < 0 ? 0 : i;
};

/**
 * Decide today's order for a day.
 *  - rotation off → canonical order, offset 0
 *  - a stored order for today (session already created) → that order, reconciled with the current list
 *  - otherwise → canonical rotated by (number of earlier sessions of this day) mod n
 */
export function orderFor({ ids, enabled = true, stored = null, priorSessions = 0 }) {
  if (!enabled) return { order: [...ids], offset: 0 };
  if (stored && stored.length) {
    const order = reconcile(stored, ids);
    return { order, offset: offsetOf(order, ids) };
  }
  const offset = ids.length ? priorSessions % ids.length : 0;
  return { order: rotate(ids, offset), offset };
}
