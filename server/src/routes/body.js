import { Router } from "express";
import { db, getUser, weighIns, rowToWeighIn } from "../db.js";
import { isValidDate } from "../dates.js";

export const body = Router();

/** Weigh-ins, newest first. */
body.get("/api/users/:id/weight", (req, res) => {
  const u = getUser(req.params.id);
  if (!u) return res.status(404).json({ error: "not found" });
  const limit = Math.min(500, Math.max(1, Number(req.query.limit) || 52));
  res.json(weighIns(u.id, limit));
});

/** Upsert one weigh-in. weightKg null/empty removes the entry. */
body.put("/api/users/:id/weight/:date", (req, res) => {
  const u = getUser(req.params.id);
  if (!u) return res.status(404).json({ error: "not found" });
  if (!isValidDate(req.params.date)) return res.status(400).json({ error: "bad date" });
  const raw = req.body?.weightKg;
  const kg = raw === null || raw === undefined || raw === "" ? null : Number(raw);
  if (kg === null) {
    db.prepare("DELETE FROM weigh_ins WHERE user_id = ? AND date = ?").run(u.id, req.params.date);
    return res.json({ ok: true, removed: true });
  }
  if (!Number.isFinite(kg) || kg <= 0 || kg > 500) return res.status(400).json({ error: "bad weight" });
  const note = req.body?.note ? String(req.body.note).slice(0, 120) : null;
  db.prepare(
    `INSERT INTO weigh_ins (user_id, date, weight_kg, note) VALUES (?, ?, ?, ?)
     ON CONFLICT(user_id, date) DO UPDATE SET weight_kg = excluded.weight_kg, note = excluded.note`
  ).run(u.id, req.params.date, Math.round(kg * 10) / 10, note);
  res.json(rowToWeighIn(db.prepare("SELECT * FROM weigh_ins WHERE user_id = ? AND date = ?").get(u.id, req.params.date)));
});

body.delete("/api/users/:id/weight/:date", (req, res) => {
  db.prepare("DELETE FROM weigh_ins WHERE user_id = ? AND date = ?").run(req.params.id, req.params.date);
  res.json({ ok: true });
});
