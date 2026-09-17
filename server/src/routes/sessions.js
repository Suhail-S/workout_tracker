import { Router } from "express";
import { db, getUser, getRoutineDays, setsForSession, exerciseHistory, sessionOrder, parseOrder, rotationEnabled } from "../db.js";
import { isValidDate, dateOrToday } from "../dates.js";
import { suggest } from "../progression.js";

export const sessions = Router();

const rowToSession = (r) => ({
  id: r.id,
  userId: r.user_id,
  date: r.date,
  routineDayId: r.routine_day_id,
  dayLabel: r.day_label,
  startedAt: r.started_at,
  order: parseOrder(r.order_json),
  sets: setsForSession(r.id),
});

/** Recent sessions that contain at least one logged set (+ total count) — the history list. */
sessions.get("/api/users/:id/sessions", (req, res) => {
  const u = getUser(req.params.id);
  if (!u) return res.status(404).json({ error: "not found" });
  const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 10));
  const rows = db
    .prepare(
      `SELECT s.id, s.date, s.routine_day_id, s.day_label, COUNT(st.id) AS set_count
         FROM sessions s JOIN sets st ON st.session_id = s.id
        WHERE s.user_id = ? AND (st.reps IS NOT NULL OR st.weight IS NOT NULL)
        GROUP BY s.id ORDER BY s.date DESC, s.id DESC LIMIT ?`
    )
    .all(u.id, limit);
  const total = db
    .prepare(
      `SELECT COUNT(DISTINCT s.id) AS n FROM sessions s JOIN sets st ON st.session_id = s.id
        WHERE s.user_id = ? AND (st.reps IS NOT NULL OR st.weight IS NOT NULL)`
    )
    .get(u.id).n;
  res.json({
    total,
    sessions: rows.map((r) => ({
      id: r.id,
      date: r.date,
      routineDayId: r.routine_day_id,
      dayLabel: r.day_label,
      setCount: r.set_count,
    })),
  });
});

/** All sessions on one date (one per routine day). */
sessions.get("/api/users/:id/sessions/:date", (req, res) => {
  const u = getUser(req.params.id);
  if (!u) return res.status(404).json({ error: "not found" });
  if (!isValidDate(req.params.date)) return res.status(400).json({ error: "bad date" });
  const rows = db
    .prepare("SELECT * FROM sessions WHERE user_id = ? AND date = ? ORDER BY id")
    .all(u.id, req.params.date);
  res.json(rows.map(rowToSession));
});

/**
 * Create (or return the existing) session for a date + routine day. On creation the exercise
 * order for this session is decided (rotation) and stored, so it stays put for the whole day.
 */
sessions.post("/api/users/:id/sessions", (req, res) => {
  const u = getUser(req.params.id);
  if (!u) return res.status(404).json({ error: "not found" });
  const date = req.body?.date;
  if (!isValidDate(date)) return res.status(400).json({ error: "bad date" });
  const dayId = Number(req.body?.routineDayId);
  const day = getRoutineDays(u.id).find((d) => d.id === dayId);
  if (!day) return res.status(400).json({ error: "unknown routine day" });

  let row = db
    .prepare("SELECT * FROM sessions WHERE user_id = ? AND date = ? AND routine_day_id = ?")
    .get(u.id, date, dayId);
  if (!row) {
    const { order } = sessionOrder(u, day, date);
    const r = db
      .prepare("INSERT INTO sessions (user_id, date, routine_day_id, day_label, order_json) VALUES (?, ?, ?, ?, ?)")
      .run(u.id, date, dayId, day.short || day.label, JSON.stringify(order));
    row = db.prepare("SELECT * FROM sessions WHERE id = ?").get(Number(r.lastInsertRowid));
    return res.status(201).json(rowToSession(row));
  }
  res.json(rowToSession(row));
});

const num = (v) => {
  if (v === null || v === undefined || v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 ? n : null;
};

/** Upsert one set. Both values null → the set row is removed. */
sessions.put("/api/sessions/:id/sets/:exerciseId/:idx", (req, res) => {
  const s = db.prepare("SELECT id FROM sessions WHERE id = ?").get(req.params.id);
  if (!s) return res.status(404).json({ error: "session not found" });
  const idx = Number(req.params.idx);
  if (!Number.isInteger(idx) || idx < 0 || idx > 20) return res.status(400).json({ error: "bad set index" });
  if (!db.prepare("SELECT 1 FROM exercises WHERE id = ?").get(req.params.exerciseId))
    return res.status(400).json({ error: "unknown exercise" });

  const weight = num(req.body?.weight);
  const reps = num(req.body?.reps);
  if (weight === null && reps === null) {
    db.prepare("DELETE FROM sets WHERE session_id = ? AND exercise_id = ? AND set_index = ?").run(
      s.id,
      req.params.exerciseId,
      idx
    );
  } else {
    db.prepare(
      `INSERT INTO sets (session_id, exercise_id, set_index, weight, reps) VALUES (?, ?, ?, ?, ?)
       ON CONFLICT(session_id, exercise_id, set_index)
       DO UPDATE SET weight = excluded.weight, reps = excluded.reps, logged_at = datetime('now')`
    ).run(s.id, req.params.exerciseId, idx, weight, reps);
  }
  res.json({ ok: true, weight, reps });
});

/** Delete a whole session (all its sets go with it). Used to remove a day logged by mistake. */
sessions.delete("/api/sessions/:id", (req, res) => {
  const r = db.prepare("DELETE FROM sessions WHERE id = ?").run(Number(req.params.id));
  if (!r.changes) return res.status(404).json({ error: "session not found" });
  res.json({ ok: true });
});

sessions.delete("/api/sessions/:id/sets/:exerciseId/:idx", (req, res) => {
  db.prepare("DELETE FROM sets WHERE session_id = ? AND exercise_id = ? AND set_index = ?").run(
    req.params.id,
    req.params.exerciseId,
    Number(req.params.idx)
  );
  res.json({ ok: true });
});

/**
 * Everything the workout screen needs for one routine day besides today's sets:
 *   byExercise: { [exerciseId]: { last, suggestion } }
 *   order:      today's exercise order (rotation), rotationOffset: how far it is shifted
 */
sessions.get("/api/users/:id/day/:dayId/context", (req, res) => {
  const u = getUser(req.params.id);
  if (!u) return res.status(404).json({ error: "not found" });
  const day = getRoutineDays(u.id).find((d) => d.id === Number(req.params.dayId));
  if (!day) return res.status(404).json({ error: "unknown routine day" });
  const date = dateOrToday(req.query.date);
  const modeOf = db.prepare("SELECT mode FROM exercises WHERE id = ?");
  const byExercise = {};
  for (const e of day.exercises) {
    const history = exerciseHistory(u.id, e.exerciseId, date, 6);
    const last = history.find((h) => h.sets.some((s) => s.w != null || s.r != null)) || null;
    byExercise[e.exerciseId] = {
      last,
      suggestion: suggest({
        history,
        target: e.target,
        mode: modeOf.get(e.exerciseId)?.mode,
        n: u.settings.progressionSessions,
        increment: u.settings.incrementKg,
      }),
    };
  }
  const stored = db
    .prepare("SELECT order_json FROM sessions WHERE user_id = ? AND date = ? AND routine_day_id = ?")
    .get(u.id, date, day.id);
  const { order, offset } = sessionOrder(u, day, date, stored?.order_json);
  res.json({ byExercise, order, rotationOffset: offset, rotation: rotationEnabled(u, day) });
});
