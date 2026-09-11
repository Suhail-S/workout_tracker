// Daily steps target rule. Pure; mirrored on the client in client/src/schedule.js (isStepsTargetDay).
//
// steps settings: { enabled, target, mode: "daily" | "days" | "alternate", weekdays: [0..6], anchor: "YYYY-MM-DD" }
//   daily     → every day is a target day
//   days      → only the listed weekdays (0 = Sunday … 6 = Saturday)
//   alternate → every other day, counted from `anchor` (anchor itself is a target day)

import { parseDate } from "./dates.js";

export function isTargetDay(steps, dateStr) {
  if (!steps || !steps.enabled) return false;
  const d = parseDate(dateStr);
  switch (steps.mode) {
    case "days":
      return (steps.weekdays || []).includes(d.getDay());
    case "alternate": {
      if (!steps.anchor) return true;
      const a = parseDate(steps.anchor);
      const days = Math.round((d - a) / 86400000);
      return ((days % 2) + 2) % 2 === 0;
    }
    default:
      return true;
  }
}

export const targetDaysBetween = (steps, dates) => dates.filter((d) => isTargetDay(steps, d));
