import express from "express";
import path from "node:path";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { users } from "./routes/users.js";
import { exercises } from "./routes/exercises.js";
import { routines } from "./routes/routines.js";
import { sessions } from "./routes/sessions.js";
import { stats } from "./routes/stats.js";
import { body } from "./routes/body.js";
import { activity } from "./routes/activity.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = process.env.PUBLIC_DIR || path.join(__dirname, "..", "public");
const PORT = Number(process.env.PORT) || 8080;

const app = express();
app.disable("x-powered-by");
app.use(express.json({ limit: "256kb" }));

app.get("/api/health", (_req, res) => res.json({ ok: true, time: new Date().toISOString() }));

// Build version of the client bundled into this image (written by the client build). Phones compare
// it with the version they are running and reload themselves when it changes.
const VERSION_FILE = path.join(PUBLIC_DIR, "version.txt");
const APP_VERSION = fs.existsSync(VERSION_FILE) ? fs.readFileSync(VERSION_FILE, "utf8").trim() : "dev";
app.get("/api/version", (_req, res) => {
  res.setHeader("Cache-Control", "no-store");
  res.json({ version: APP_VERSION });
});
app.use(users);
app.use(exercises);
app.use(routines);
app.use(sessions);
app.use(stats);
app.use(body);
app.use(activity);

app.use("/api", (_req, res) => res.status(404).json({ error: "not found" }));

// Built client (client/dist copied to server/public in the Docker image).
if (fs.existsSync(PUBLIC_DIR)) {
  app.use(
    express.static(PUBLIC_DIR, {
      index: "index.html",
      setHeaders(res, filePath) {
        // hashed bundles never change → cache forever; everything else must be revalidated
        if (filePath.includes(`${path.sep}assets${path.sep}`)) res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
        else res.setHeader("Cache-Control", "no-cache");
      },
    })
  );
  app.use((req, res, next) => {
    if (req.method !== "GET") return next();
    res.setHeader("Cache-Control", "no-cache");
    res.sendFile(path.join(PUBLIC_DIR, "index.html"));
  });
}

// eslint-disable-next-line no-unused-vars
app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(err.status || 500).json({ error: err.message || "server error" });
});

app.listen(PORT, "0.0.0.0", () => {
  console.log(`workout tracker listening on http://0.0.0.0:${PORT}`);
});
