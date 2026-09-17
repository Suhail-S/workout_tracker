import { Router } from "express";
import { db, getUser, getRoutineDays, transaction, mergeSettings } from "../db.js";
import { DEFAULT_DAYS, TEMPLATES } from "../seed.js";

export const routines = Router();

/** Starter plans (for the new-profile screen and "reset to a plan"). */
routines.get("/api/routine/templates", (_req, res) => {
  res.json(
    TEMPLATES.map((t) => ({
      key: t.key,
      name: t.name,
      description: t.description,
      weekdays: t.weekdays,
      dayCount: t.days.length,
      days: t.days.map((d) => ({ ...d, id: null })),
    }))
  );
});

routines.get("/api/routine/default", (_req, res) => {
  res.json({ days: DEFAULT_DAYS.map((d) => ({ ...d, id: null })) });
});

routines.get("/api/users/:id/routine", (req, res) => {
  const u = getUser(req.params.id);
  if (!u) return res.status(404).json({ error: "not found" });
  res.json({ days: getRoutineDays(u.id), schedule: u.settings.schedule });
});

const cleanExercise = (e) => {
  const exerciseId = String(e?.exerciseId ?? "");
  if (!exerciseId) return null;
  const sets = Math.min(10, Math.max(1, Math.round(Number(e.sets) || 3)));
  const target = String(e?.target ?? "").trim().slice(0, 40);
  return { exerciseId, target, sets };
};

/**
 * Replace the user's routine. Days that carry an existing id are updated in place (so past
 * sessions keep pointing at them); days without an id are inserted; days no longer present are
 * deleted (sessions keep their day_label snapshot).
 */
routines.put("/api/users/:id/routine", (req, res) => {
  const u = getUser(req.params.id);
  if (!u) return res.status(404).json({ error: "not found" });
  const daysIn = Array.isArray(req.body?.days) ? req.body.days : null;
  if (!daysIn || !daysIn.length) return res.status(400).json({ error: "days must be a non-empty array" });

  const knownIds = new Set(
    db.prepare("SELECT id FROM exercises").all().map((r) => r.id)
  );
  const existing = new Set(getRoutineDays(u.id).map((d) => d.id));

  const days = daysIn.map((d, i) => {
    const label = String(d?.label ?? "").trim().slice(0, 40) || `Day ${i + 1}`;
    const short = String(d?.short ?? "").trim().slice(0, 12) || label.slice(0, 6);
    const exercises = (Array.isArray(d?.exercises) ? d.exercises : [])
      .map(cleanExercise)
      .filter((e) => e && knownIds.has(e.exerciseId));
    const id = Number.isInteger(d?.id) && existing.has(d.id) ? d.id : null;
    // rotate: true / false = this day's own choice, null = follow the profile setting
    const rotate = d?.rotate === true ? 1 : d?.rotate === false ? 0 : null;
    return { id, label, short, exercises, rotate };
  });

  transaction(() => {
    const keep = days.filter((d) => d.id).map((d) => d.id);
    if (keep.length) {
      db.prepare(
        `DELETE FROM routine_days WHERE user_id = ? AND id NOT IN (${keep.map(() => "?").join(",")})`
      ).run(u.id, ...keep);
    } else {
      db.prepare("DELETE FROM routine_days WHERE user_id = ?").run(u.id);
    }
    const upd = db.prepare(
      "UPDATE routine_days SET position = ?, label = ?, short = ?, exercises_json = ?, rotate = ? WHERE id = ? AND user_id = ?"
    );
    const ins = db.prepare(
      "INSERT INTO routine_days (user_id, position, label, short, exercises_json, rotate) VALUES (?, ?, ?, ?, ?, ?)"
    );
    days.forEach((d, i) => {
      const json = JSON.stringify(d.exercises);
      if (d.id) upd.run(i, d.label, d.short, json, d.rotate, d.id, u.id);
      else ins.run(u.id, i, d.label, d.short, json, d.rotate);
    });
    if (req.body?.schedule) {
      const settings = mergeSettings(u.settings, { schedule: req.body.schedule });
      db.prepare("UPDATE users SET settings_json = ? WHERE id = ?").run(JSON.stringify(settings), u.id);
    }
  });

  const fresh = getUser(u.id);
  res.json({ days: getRoutineDays(u.id), schedule: fresh.settings.schedule });
});
