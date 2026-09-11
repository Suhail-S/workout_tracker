import { Router } from "express";
import { db, cleanMode, cleanCategory } from "../db.js";
import { CATEGORIES } from "../seed.js";

export const exercises = Router();

export const rowToExercise = (r) => ({
  id: r.id,
  name: r.name,
  icon: r.icon_key,
  target: r.default_target,
  mode: r.mode || "weight",
  category: r.category || "other",
  builtin: !!r.is_builtin,
  createdBy: r.created_by,
});

exercises.get("/api/exercises", (_req, res) => {
  res.json(
    db.prepare("SELECT * FROM exercises ORDER BY is_builtin DESC, name").all().map(rowToExercise)
  );
});

exercises.get("/api/exercises/categories", (_req, res) => {
  res.json(CATEGORIES);
});

exercises.post("/api/exercises", (req, res) => {
  const name = String(req.body?.name ?? "").trim().slice(0, 60);
  if (!name) return res.status(400).json({ error: "name is required" });
  const target = String(req.body?.target ?? "3 × 8–12").trim().slice(0, 40) || "3 × 8–12";
  const mode = cleanMode(req.body?.mode);
  const category = cleanCategory(req.body?.category);
  const id = `c_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
  db.prepare(
    "INSERT INTO exercises (id, name, icon_key, default_target, is_builtin, created_by, mode, category) VALUES (?, ?, NULL, ?, 0, ?, ?, ?)"
  ).run(id, name, target, req.body?.createdBy ?? null, mode, category);
  res.status(201).json(rowToExercise(db.prepare("SELECT * FROM exercises WHERE id = ?").get(id)));
});

exercises.patch("/api/exercises/:id", (req, res) => {
  const row = db.prepare("SELECT * FROM exercises WHERE id = ?").get(req.params.id);
  if (!row) return res.status(404).json({ error: "not found" });
  if (row.is_builtin) return res.status(400).json({ error: "built-in exercises cannot be edited" });
  const name = String(req.body?.name ?? row.name).trim().slice(0, 60) || row.name;
  const target = String(req.body?.target ?? row.default_target).trim().slice(0, 40) || row.default_target;
  const mode = req.body?.mode ? cleanMode(req.body.mode) : row.mode;
  const category = req.body?.category ? cleanCategory(req.body.category) : row.category;
  db.prepare("UPDATE exercises SET name = ?, default_target = ?, mode = ?, category = ? WHERE id = ?").run(
    name,
    target,
    mode,
    category,
    row.id
  );
  res.json(rowToExercise(db.prepare("SELECT * FROM exercises WHERE id = ?").get(row.id)));
});
