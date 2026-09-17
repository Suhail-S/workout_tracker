import { DatabaseSync } from "node:sqlite";
import fs from "node:fs";
import path from "node:path";
import { LIBRARY, TEMPLATES, DEFAULT_TEMPLATE, DEFAULT_SETTINGS, MODES, CATEGORY_KEYS } from "./seed.js";
import { mondayOf, dateOrToday } from "./dates.js";
import { orderFor } from "./rotation.js";

const DB_PATH = process.env.DB_PATH || path.resolve("data/workout.db");
fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });

export const db = new DatabaseSync(DB_PATH);

// All statements are CREATE ... IF NOT EXISTS: safe to run on every start against live data.
db.exec(`
  PRAGMA journal_mode = WAL;
  PRAGMA foreign_keys = ON;

  CREATE TABLE IF NOT EXISTS users (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    name          TEXT NOT NULL,
    color         TEXT NOT NULL DEFAULT '#0ABAB5',
    emoji         TEXT NOT NULL DEFAULT '💪',
    settings_json TEXT NOT NULL DEFAULT '{}',
    created_at    TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS exercises (
    id             TEXT PRIMARY KEY,
    name           TEXT NOT NULL,
    icon_key       TEXT,
    default_target TEXT NOT NULL DEFAULT '3 × 8–12',
    is_builtin     INTEGER NOT NULL DEFAULT 0,
    created_by     INTEGER REFERENCES users(id) ON DELETE SET NULL
  );

  CREATE TABLE IF NOT EXISTS routine_days (
    id             INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id        INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    position       INTEGER NOT NULL,
    label          TEXT NOT NULL,
    short          TEXT NOT NULL,
    exercises_json TEXT NOT NULL DEFAULT '[]'
  );

  CREATE TABLE IF NOT EXISTS sessions (
    id             INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id        INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    date           TEXT NOT NULL,
    routine_day_id INTEGER REFERENCES routine_days(id) ON DELETE SET NULL,
    day_label      TEXT NOT NULL DEFAULT '',
    started_at     TEXT NOT NULL DEFAULT (datetime('now')),
    finished_at    TEXT
  );
  CREATE UNIQUE INDEX IF NOT EXISTS sessions_user_date_day
    ON sessions(user_id, date, routine_day_id);

  CREATE TABLE IF NOT EXISTS sets (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    session_id  INTEGER NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
    exercise_id TEXT NOT NULL REFERENCES exercises(id),
    set_index   INTEGER NOT NULL,
    weight      REAL,
    reps        REAL,
    logged_at   TEXT NOT NULL DEFAULT (datetime('now')),
    UNIQUE(session_id, exercise_id, set_index)
  );
  CREATE INDEX IF NOT EXISTS sets_exercise ON sets(exercise_id, session_id);

  -- v2: weekly body-weight log
  CREATE TABLE IF NOT EXISTS weigh_ins (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    date       TEXT NOT NULL,
    weight_kg  REAL NOT NULL,
    note       TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    UNIQUE(user_id, date)
  );

  -- v2: daily steps / walking / running
  CREATE TABLE IF NOT EXISTS activity_days (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    date        TEXT NOT NULL,
    steps       INTEGER,
    minutes     REAL,
    distance_km REAL,
    calories    INTEGER,
    kind        TEXT NOT NULL DEFAULT 'walk',
    note        TEXT,
    created_at  TEXT NOT NULL DEFAULT (datetime('now')),
    UNIQUE(user_id, date)
  );
`);

// ---- migrations for columns added after the first release (additive only) ----
{
  const cols = db.prepare("PRAGMA table_info(exercises)").all().map((c) => c.name);
  if (!cols.includes("mode")) {
    db.exec("ALTER TABLE exercises ADD COLUMN mode TEXT NOT NULL DEFAULT 'weight'");
    console.log("migration: exercises.mode added");
  }
  if (!cols.includes("category")) {
    db.exec("ALTER TABLE exercises ADD COLUMN category TEXT NOT NULL DEFAULT 'other'");
    console.log("migration: exercises.category added");
  }
  const acols = db.prepare("PRAGMA table_info(activity_days)").all().map((c) => c.name);
  if (!acols.includes("speed_kmh")) {
    db.exec("ALTER TABLE activity_days ADD COLUMN speed_kmh REAL");
    console.log("migration: activity_days.speed_kmh added");
  }
  const dcols = db.prepare("PRAGMA table_info(routine_days)").all().map((c) => c.name);
  if (!dcols.includes("rotate")) {
    db.exec("ALTER TABLE routine_days ADD COLUMN rotate INTEGER"); // NULL = follow the profile setting
    console.log("migration: routine_days.rotate added");
  }
  const scols = db.prepare("PRAGMA table_info(sessions)").all().map((c) => c.name);
  if (!scols.includes("order_json")) {
    db.exec("ALTER TABLE sessions ADD COLUMN order_json TEXT");
    console.log("migration: sessions.order_json added");
  }
}

// ---- seed / sync the built-in library (custom exercises are never touched) ----
{
  const ins = db.prepare(
    "INSERT OR IGNORE INTO exercises (id, name, icon_key, default_target, is_builtin, mode, category) VALUES (?, ?, ?, ?, 1, ?, ?)"
  );
  const upd = db.prepare(
    "UPDATE exercises SET name = ?, icon_key = ?, default_target = ?, mode = ?, category = ? WHERE id = ? AND is_builtin = 1"
  );
  for (const e of LIBRARY) {
    ins.run(e.id, e.name, e.icon, e.target, e.mode, e.category);
    upd.run(e.name, e.icon, e.target, e.mode, e.category, e.id);
  }
}

export const cleanMode = (m) => (MODES.includes(m) ? m : "weight");
/** One or more category keys, comma separated ("core,crossfit"). Unknown keys are dropped; empty → "other". */
export const cleanCategory = (c) => {
  const keys = String(c ?? "")
    .split(",")
    .map((k) => k.trim())
    .filter((k) => CATEGORY_KEYS.includes(k));
  return keys.length ? [...new Set(keys)].join(",") : "other";
};

// ---- helpers ----
export function transaction(fn) {
  db.exec("BEGIN");
  try {
    const out = fn();
    db.exec("COMMIT");
    return out;
  } catch (e) {
    db.exec("ROLLBACK");
    throw e;
  }
}

const NESTED = ["schedule", "weighIn", "steps"];
export const mergeSettings = (base, patch = {}) => {
  const out = { ...DEFAULT_SETTINGS, ...base, ...patch };
  for (const k of NESTED) out[k] = { ...DEFAULT_SETTINGS[k], ...(base?.[k] || {}), ...(patch?.[k] || {}) };
  return out;
};

export function rowToUser(row) {
  if (!row) return null;
  let settings = {};
  try {
    settings = JSON.parse(row.settings_json || "{}");
  } catch {
    settings = {};
  }
  return {
    id: row.id,
    name: row.name,
    color: row.color,
    emoji: row.emoji,
    settings: mergeSettings(settings),
    createdAt: row.created_at,
  };
}

export const getUser = (id) => rowToUser(db.prepare("SELECT * FROM users WHERE id = ?").get(id));

export function rowToDay(row) {
  let exercises = [];
  try {
    exercises = JSON.parse(row.exercises_json || "[]");
  } catch {
    exercises = [];
  }
  // rotate: true/false overrides the profile's "rotate exercise order" setting for this day; null follows it
  return { id: row.id, position: row.position, label: row.label, short: row.short, exercises, rotate: row.rotate == null ? null : !!row.rotate };
}

export const getRoutineDays = (userId) =>
  db
    .prepare("SELECT * FROM routine_days WHERE user_id = ? ORDER BY position")
    .all(userId)
    .map(rowToDay);

export const findTemplate = (key) => TEMPLATES.find((t) => t.key === key) || DEFAULT_TEMPLATE;

export function createRoutineFromTemplate(userId, template = DEFAULT_TEMPLATE) {
  const ins = db.prepare(
    "INSERT INTO routine_days (user_id, position, label, short, exercises_json) VALUES (?, ?, ?, ?, ?)"
  );
  template.days.forEach((d, i) => ins.run(userId, i, d.label, d.short, JSON.stringify(d.exercises)));
}

export function createUser({ name, color, emoji, today, template }) {
  const tpl = findTemplate(template);
  const settings = mergeSettings(
    {},
    { schedule: { weekdays: tpl.weekdays, anchor: mondayOf(dateOrToday(today)), startIndex: 0 } }
  );
  return transaction(() => {
    const r = db
      .prepare("INSERT INTO users (name, color, emoji, settings_json) VALUES (?, ?, ?, ?)")
      .run(name, color || "#0ABAB5", emoji || "💪", JSON.stringify(settings));
    const id = Number(r.lastInsertRowid);
    createRoutineFromTemplate(id, tpl);
    return getUser(id);
  });
}

/** Sets for one session grouped by exercise: { [exerciseId]: [{ w, r }, ...] } (index-aligned). */
export function setsForSession(sessionId) {
  const rows = db
    .prepare("SELECT exercise_id, set_index, weight, reps FROM sets WHERE session_id = ? ORDER BY set_index")
    .all(sessionId);
  const out = {};
  for (const r of rows) {
    const arr = (out[r.exercise_id] ||= []);
    while (arr.length < r.set_index) arr.push({ w: null, r: null });
    arr[r.set_index] = { w: r.weight, r: r.reps };
  }
  return out;
}

/** Most recent sessions (before `beforeDate`) in which `exerciseId` was logged, newest first. */
export function exerciseHistory(userId, exerciseId, beforeDate, limit = 5) {
  const sessions = db
    .prepare(
      `SELECT DISTINCT s.id, s.date
         FROM sessions s JOIN sets st ON st.session_id = s.id
        WHERE s.user_id = ? AND st.exercise_id = ? AND s.date < ?
          AND (st.reps IS NOT NULL OR st.weight IS NOT NULL)
        ORDER BY s.date DESC, s.id DESC LIMIT ?`
    )
    .all(userId, exerciseId, beforeDate, limit);
  const q = db.prepare(
    "SELECT set_index, weight, reps FROM sets WHERE session_id = ? AND exercise_id = ? ORDER BY set_index"
  );
  return sessions.map((s) => ({
    date: s.date,
    sets: q.all(s.id, exerciseId).map((x) => ({ w: x.weight, r: x.reps })),
  }));
}

// ---- exercise-order rotation ----
/** Earlier days (before `beforeDate`) on which this routine day was trained (≥1 logged set). */
export const priorSessionCount = (userId, dayId, beforeDate) =>
  db
    .prepare(
      `SELECT COUNT(DISTINCT s.date) AS n
         FROM sessions s JOIN sets st ON st.session_id = s.id
        WHERE s.user_id = ? AND s.routine_day_id = ? AND s.date < ?
          AND (st.reps IS NOT NULL OR st.weight IS NOT NULL)`
    )
    .get(userId, dayId, beforeDate).n;

export const parseOrder = (json) => {
  try {
    const v = json ? JSON.parse(json) : null;
    return Array.isArray(v) ? v : null;
  } catch {
    return null;
  }
};

/** Is rotation on for this day? The day's own switch wins; otherwise the profile setting. */
export const rotationEnabled = (user, day) => (day.rotate == null ? user.settings.rotateExercises !== false : !!day.rotate);

/** Today's exercise order for a routine day: { order: [exerciseId…], offset }. */
export function sessionOrder(user, day, date, storedJson = null) {
  return orderFor({
    ids: day.exercises.map((e) => e.exerciseId),
    enabled: rotationEnabled(user, day),
    stored: parseOrder(storedJson),
    priorSessions: priorSessionCount(user.id, day.id, date),
  });
}

// ---- v2 helpers ----
export const rowToWeighIn = (r) => ({ date: r.date, kg: r.weight_kg, note: r.note });

export const weighIns = (userId, limit = 52) =>
  db
    .prepare("SELECT * FROM weigh_ins WHERE user_id = ? ORDER BY date DESC LIMIT ?")
    .all(userId, limit)
    .map(rowToWeighIn);

export const rowToActivity = (r) => ({
  date: r.date,
  steps: r.steps,
  minutes: r.minutes,
  distanceKm: r.distance_km,
  calories: r.calories,
  speedKmh: r.speed_kmh,
  kind: r.kind || "walk",
  note: r.note,
});

export const activityBetween = (userId, from, to) =>
  db
    .prepare("SELECT * FROM activity_days WHERE user_id = ? AND date >= ? AND date <= ? ORDER BY date")
    .all(userId, from, to)
    .map(rowToActivity);
