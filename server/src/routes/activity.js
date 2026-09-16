import { Router } from "express";
import { db, getUser, activityBetween, rowToActivity } from "../db.js";
import { isValidDate, dateOrToday, addDays } from "../dates.js";
import { isTargetDay } from "../activity.js";

export const activity = Router();

/** Plausibility ceilings — anything above is almost certainly a typo (e.g. 109007 for 10907 steps). */
export const LIMITS = { steps: 100000, minutes: 1440, distanceKm: 300, speedKmh: 60, calories: 20000 };

/**
 * Parse one numeric field. Returns null for "not provided", a number for a valid value, or an
 * Error describing why it was rejected (negative / not a number / above the ceiling).
 */
const num = (v, key, int = false) => {
  if (v === null || v === undefined || v === "") return null;
  const n = Number(v);
  if (!Number.isFinite(n) || n < 0) return new Error(`${key} must be a number ≥ 0`);
  if (n > LIMITS[key]) return new Error(`${key} ${n} is above the limit of ${LIMITS[key]} — check the number`);
  return int ? Math.round(n) : Math.round(n * 100) / 100;
};

/** Activity days in a range (default: last 14 days up to today), each tagged with targetDay. */
activity.get("/api/users/:id/activity", (req, res) => {
  const u = getUser(req.params.id);
  if (!u) return res.status(404).json({ error: "not found" });
  const to = dateOrToday(req.query.to);
  const from = isValidDate(req.query.from) ? req.query.from : addDays(to, -13);
  res.json(
    activityBetween(u.id, from, to).map((a) => ({ ...a, targetDay: isTargetDay(u.settings.steps, a.date) }))
  );
});

/** Upsert one day. The row is removed only when every value (numbers and note) is empty. */
activity.put("/api/users/:id/activity/:date", (req, res) => {
  const u = getUser(req.params.id);
  if (!u) return res.status(404).json({ error: "not found" });
  const date = req.params.date;
  if (!isValidDate(date)) return res.status(400).json({ error: "bad date" });
  const b = req.body || {};
  const parsed = {
    steps: num(b.steps, "steps", true),
    minutes: num(b.minutes, "minutes"),
    distanceKm: num(b.distanceKm, "distanceKm"),
    calories: num(b.calories, "calories", true),
    speedKmh: num(b.speedKmh, "speedKmh"),
  };
  const bad = Object.values(parsed).find((v) => v instanceof Error);
  if (bad) return res.status(400).json({ error: bad.message });
  const { steps, minutes, distanceKm, calories, speedKmh } = parsed;
  const kind = b.kind === "run" ? "run" : "walk";
  const note = b.note ? String(b.note).slice(0, 120) : null;
  if (steps === null && minutes === null && distanceKm === null && calories === null && speedKmh === null && !note) {
    db.prepare("DELETE FROM activity_days WHERE user_id = ? AND date = ?").run(u.id, date);
    return res.json({ ok: true, removed: true });
  }
  db.prepare(
    `INSERT INTO activity_days (user_id, date, steps, minutes, distance_km, calories, kind, note, speed_kmh)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(user_id, date) DO UPDATE SET steps = excluded.steps, minutes = excluded.minutes,
       distance_km = excluded.distance_km, calories = excluded.calories, kind = excluded.kind, note = excluded.note,
       speed_kmh = excluded.speed_kmh`
  ).run(u.id, date, steps, minutes, distanceKm, calories, kind, note, speedKmh);
  const row = db.prepare("SELECT * FROM activity_days WHERE user_id = ? AND date = ?").get(u.id, date);
  res.json({ ...rowToActivity(row), targetDay: isTargetDay(u.settings.steps, date) });
});

activity.delete("/api/users/:id/activity/:date", (req, res) => {
  const u = getUser(req.params.id);
  if (!u) return res.status(404).json({ error: "not found" });
  if (!isValidDate(req.params.date)) return res.status(400).json({ error: "bad date" });
  db.prepare("DELETE FROM activity_days WHERE user_id = ? AND date = ?").run(u.id, req.params.date);
  res.json({ ok: true });
});
