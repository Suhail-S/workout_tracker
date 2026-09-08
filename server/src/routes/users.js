import { Router } from "express";
import { db, getUser, createUser, mergeSettings, rowToUser } from "../db.js";

export const users = Router();

const cleanName = (n) => String(n ?? "").trim().slice(0, 40);

users.get("/api/users", (_req, res) => {
  res.json(db.prepare("SELECT * FROM users ORDER BY created_at, id").all().map(rowToUser));
});

users.post("/api/users", (req, res) => {
  const name = cleanName(req.body?.name);
  if (!name) return res.status(400).json({ error: "name is required" });
  const user = createUser({
    name,
    color: req.body?.color,
    emoji: req.body?.emoji,
    today: req.body?.today,
    template: req.body?.template,
  });
  res.status(201).json(user);
});

users.get("/api/users/:id", (req, res) => {
  const u = getUser(req.params.id);
  if (!u) return res.status(404).json({ error: "not found" });
  res.json(u);
});

users.patch("/api/users/:id", (req, res) => {
  const u = getUser(req.params.id);
  if (!u) return res.status(404).json({ error: "not found" });
  const b = req.body || {};
  const name = b.name !== undefined ? cleanName(b.name) || u.name : u.name;
  const color = b.color || u.color;
  const emoji = b.emoji || u.emoji;
  const settings = mergeSettings(u.settings, b.settings || {});
  db.prepare("UPDATE users SET name = ?, color = ?, emoji = ?, settings_json = ? WHERE id = ?").run(
    name,
    color,
    emoji,
    JSON.stringify(settings),
    u.id
  );
  res.json(getUser(u.id));
});

users.delete("/api/users/:id", (req, res) => {
  const r = db.prepare("DELETE FROM users WHERE id = ?").run(req.params.id);
  if (!r.changes) return res.status(404).json({ error: "not found" });
  res.json({ ok: true });
});
