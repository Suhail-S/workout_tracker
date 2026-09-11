import { isoDate } from "./api.js";

export const WEEKDAYS = [
  { n: 1, label: "Mon" },
  { n: 2, label: "Tue" },
  { n: 3, label: "Wed" },
  { n: 4, label: "Thu" },
  { n: 5, label: "Fri" },
  { n: 6, label: "Sat" },
  { n: 0, label: "Sun" },
];

/** Monday of the week containing `d` (local time, noon to dodge DST edges). */
export const mondayOf = (d) => {
  const m = new Date(d);
  m.setHours(12, 0, 0, 0);
  m.setDate(m.getDate() - ((m.getDay() + 6) % 7));
  return m;
};

const weekOrder = (wd) => (wd + 6) % 7; // Mon=0 … Sun=6

export const sortWeekdays = (weekdays) => [...new Set(weekdays)].sort((a, b) => weekOrder(a) - weekOrder(b));

/**
 * Which routine day (index) is scheduled on `d`, or null on a rest day.
 * Training slots (chosen weekdays) rotate through the routine's days starting from
 * `schedule.startIndex` on the first slot of the anchor week.
 */
export function scheduledDayIndex(schedule, dayCount, d = new Date()) {
  if (!dayCount) return null;
  const weekdays = sortWeekdays(schedule?.weekdays ?? [1, 2, 3, 4]);
  if (!weekdays.length) return null;
  const pos = weekdays.indexOf(d.getDay());
  if (pos < 0) return null;
  const anchor = schedule?.anchor ? mondayOf(new Date(schedule.anchor + "T12:00:00")) : mondayOf(d);
  const weeks = Math.round((mondayOf(d) - anchor) / (7 * 86400000));
  const slot = weeks * weekdays.length + pos + (Number(schedule?.startIndex) || 0);
  return ((slot % dayCount) + dayCount) % dayCount;
}

/** The first training date of the week containing `d`, or null if no weekdays are chosen. */
export function firstSlotOfWeek(schedule, d = new Date()) {
  const weekdays = sortWeekdays(schedule?.weekdays ?? []);
  if (!weekdays.length) return null;
  const mon = mondayOf(d);
  const first = new Date(mon);
  first.setDate(mon.getDate() + weekOrder(weekdays[0]));
  return first;
}

export const anchorFor = (d = new Date()) => isoDate(mondayOf(d));

/**
 * Daily steps target rule — mirrors server/src/activity.js.
 * steps: { enabled, target, mode: "daily" | "days" | "alternate", weekdays, anchor }
 */
export function isStepsTargetDay(steps, d = new Date()) {
  if (!steps || !steps.enabled) return false;
  const day = new Date(d);
  day.setHours(12, 0, 0, 0);
  switch (steps.mode) {
    case "days":
      return (steps.weekdays || []).includes(day.getDay());
    case "alternate": {
      if (!steps.anchor) return true;
      const a = new Date(steps.anchor + "T12:00:00");
      const days = Math.round((day - a) / 86400000);
      return ((days % 2) + 2) % 2 === 0;
    }
    default:
      return true;
  }
}
