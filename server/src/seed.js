// Built-in exercise library, categories, starter plan templates and default settings.
// Ids are kept from the original single-file app (d*e*) so the diagrams (client/src/exerciseLibrary.jsx)
// keep matching; later additions use x_ ids. `icon` is the key into ICONS / FRAME2 / MUSCLE_MAP on the client.
//
// category is one or more keys, comma separated ("core,crossfit") — the picker lists it under each.
// mode decides what gets logged per set:
//   weight   → weight (kg) + reps           reps → reps only (bodyweight)
//   time_s   → seconds only                 time_min → minutes only

export const MODES = ["weight", "reps", "time_s", "time_min"];

/** Library categories, with plain-language hints for people who don't know where an exercise belongs. */
export const CATEGORIES = [
  { key: "push", label: "Push", blurb: "Chest, shoulders, triceps", dayHint: "an Upper or Push day" },
  { key: "pull", label: "Pull", blurb: "Back, biceps, rear shoulders", dayHint: "an Upper or Pull day" },
  { key: "legs", label: "Legs", blurb: "Quads, hamstrings, glutes, calves", dayHint: "a Lower or Legs day" },
  { key: "core", label: "Core", blurb: "Abs, obliques, lower back", dayHint: "a Core day, or the end of any session" },
  { key: "cardio", label: "Cardio", blurb: "Steady conditioning: running, bike, stairs", dayHint: "a conditioning day, or after weights" },
  { key: "crossfit", label: "CrossFit", blurb: "Functional, high-intensity, whole body", dayHint: "a WOD / conditioning day" },
  { key: "mobility", label: "Mobility", blurb: "Stretching and joint range of motion", dayHint: "a recovery day, or as warm-up / cool-down" },
  { key: "other", label: "Other", blurb: "Custom exercises", dayHint: "wherever it fits" },
];
export const CATEGORY_KEYS = CATEGORIES.map((c) => c.key);

const E = (id, name, target, icon, mode, category) => ({ id, name, target, icon, mode, category });

export const LIBRARY = [
  // ---- original library (Day 1 — Upper · Push) ----
  E("d1e1", "DB Bench Press", "3 × 8–12", "bench", "weight", "push"),
  E("d1e2", "Incline DB / Cable Press", "3 × 10–12", "incline", "weight", "push"),
  E("d1e6", "Dips", "3 × 6–10", "dips", "weight", "push"),
  E("d1e3", "Seated DB Shoulder Press", "3 × 8–12", "ohp", "weight", "push"),
  E("d1e4", "Lateral Raise", "3 × 12–15", "latraise", "weight", "push"),
  E("d1e5", "Cable Tricep Pushdown", "3 × 12–15", "pushdown", "weight", "push"),
  E("d1e7", "Push-Ups (finisher)", "3 × max reps", "pushup", "reps", "push"),
  // ---- Day 2 — Lower ----
  E("d2e1", "Goblet Squat", "3 × 10–12", "goblet", "weight", "legs"),
  E("d2e2", "DB Romanian Deadlift", "3 × 10–12", "rdl", "weight", "legs"),
  E("d2e3", "Leg Extension", "3 × 12–15", "legext", "weight", "legs"),
  E("d2e4", "Leg Curl", "3 × 12–15", "legcurl", "weight", "legs"),
  E("d2e5", "Calf Raise", "3 × 15–20", "calf", "weight", "legs"),
  E("d2e6", "Plank", "3 × 30–45s", "plank", "time_s", "core"),
  E("d2e7", "Hanging Knee Raise", "3 × 10–15", "vkr", "reps", "core"),
  // ---- Day 3 — Upper · Pull ----
  E("d3e1", "Lat Pulldown", "3 × 8–12", "latpull", "weight", "pull"),
  E("d3e2", "Seated Cable Row", "3 × 10–12", "row", "weight", "pull"),
  E("d3e3", "Single-Arm DB Row", "3 × 10–12 / side", "dbrow", "weight", "pull"),
  E("d3e4", "Bicep Curl", "3 × 12–15", "curl", "weight", "pull"),
  E("d3e5", "Cable Face Pull", "3 × 12–15", "facepull", "weight", "pull"),
  // ---- Day 4 — Legs + Conditioning ----
  E("d4e1", "Lunge / Bulgarian Split Squat", "3 × 8–10 / leg", "lunge", "weight", "legs"),
  E("d4e2", "DB Sumo Squat", "3 × 10–12", "sumo", "weight", "legs"),
  E("d4e5", "Treadmill Incline Walk", "15–20 min", "treadmill", "time_min", "cardio"),
  // ---- Day 5 — Core ----
  E("d5e1", "Cable Crunch (kneeling)", "3 × 12–15", "cablecrunch", "weight", "core"),
  E("d5e2", "Leg Raises (VKR)", "3 × 10–15", "legraise", "reps", "core"),
  E("d5e3", "Weighted Russian Twist", "3 × 20 total", "russtwist", "weight", "core"),
  E("d5e4", "Dead Bug", "3 × 10 / side", "deadbug", "reps", "core"),
  E("d5e5", "Side Plank", "3 × 20–30s / side", "sideplank", "time_s", "core"),

  // ---- Push extras ----
  E("x_chestfly", "Chest Fly (DB / cable)", "3 × 12–15", "chestfly", "weight", "push"),
  E("x_ohtri", "Overhead Tricep Extension", "3 × 10–12", "ohtri", "weight", "push"),
  E("x_arnold", "Arnold Press", "3 × 8–12", "arnold", "weight", "push"),
  // ---- Pull extras ----
  E("x_pullup", "Pull-Ups", "3 × max reps", "pullup", "reps", "pull"),
  E("x_reardelt", "Rear Delt Fly", "3 × 12–15", "reardelt", "weight", "pull"),
  E("x_hammer", "Hammer Curl", "3 × 10–12", "hammer", "weight", "pull"),
  E("x_shrug", "Shrugs", "3 × 12–15", "shrug", "weight", "pull"),
  E("x_bbrow", "Barbell Row", "3 × 8–10", "bbrow", "weight", "pull"),
  // ---- Legs extras ----
  E("x_deadlift", "Deadlift", "3 × 5–8", "deadlift", "weight", "legs"),
  E("x_hipthrust", "Hip Thrust", "3 × 10–12", "hipthrust", "weight", "legs"),
  E("x_legpress", "Leg Press", "3 × 10–12", "legpress", "weight", "legs"),
  E("x_stepup", "Step-Ups", "3 × 10 / leg", "stepup", "weight", "legs"),
  // ---- CrossFit ----
  E("x_kbswing", "Kettlebell Swing", "3 × 15–20", "kbswing", "weight", "crossfit"),
  E("x_burpee", "Burpees", "3 × 10–15", "burpee", "reps", "crossfit"),
  E("x_boxjump", "Box Jump", "3 × 10–12", "boxjump", "reps", "crossfit"),
  E("x_wallball", "Wall Ball", "3 × 15–20", "wallball", "weight", "crossfit"),
  E("x_thruster", "Thruster", "3 × 8–12", "thruster", "weight", "crossfit"),
  E("x_cleanpress", "Clean & Press", "3 × 5–8", "cleanpress", "weight", "crossfit"),
  E("x_airsquat", "Air Squat", "3 × 15–20", "airsquat", "reps", "crossfit"),
  E("x_situp", "Sit-Ups", "3 × 15–20", "situp", "reps", "core,crossfit"),
  E("x_expsitup", "Explosive Sit-Ups", "3 × 10–15", "expsitup", "reps", "core,crossfit"),
  E("x_jumprope", "Jump Rope / Double-Unders", "3 × 50", "jumprope", "reps", "crossfit"),
  E("x_rowerg", "Rowing Machine", "10–20 min", "rowing", "time_min", "crossfit"),
  E("x_bike", "Assault Bike", "10–15 min", "assaultbike", "time_min", "crossfit"),
  // ---- Cardio ----
  E("x_run", "Running", "20–30 min", "running", "time_min", "cardio"),
  E("x_cycle", "Cycling", "20–30 min", "cycle", "time_min", "cardio"),
  E("x_stairs", "Stair Climber", "10–15 min", "stairs", "time_min", "cardio"),
  // ---- Mobility ----
  E("x_hipflex", "Hip Flexor Stretch", "2 × 30–45s / side", "hipflex", "time_s", "mobility"),
  E("x_hamstr", "Hamstring Stretch", "2 × 30–45s / side", "hamstr", "time_s", "mobility"),
  E("x_couch", "Couch Stretch", "2 × 30–45s / side", "couch", "time_s", "mobility"),
  E("x_pigeon", "Pigeon Pose", "2 × 30–45s / side", "pigeon", "time_s", "mobility"),
  E("x_child", "Child's Pose", "2 × 30–60s", "child", "time_s", "mobility"),
  E("x_catcow", "Cat-Cow", "2 × 10", "catcow", "reps", "mobility"),
  E("x_thoracic", "Thoracic Rotation", "2 × 10 / side", "thoracic", "reps", "mobility"),
  E("x_dislocate", "Band Shoulder Dislocates", "2 × 10–15", "dislocate", "reps", "mobility"),
];

const ex = (exerciseId, sets = 3) => {
  const e = LIBRARY.find((l) => l.id === exerciseId);
  if (!e) throw new Error(`seed: unknown exercise ${exerciseId}`);
  return { exerciseId, target: e.target, sets };
};
const day = (label, short, ids) => ({ label, short, exercises: ids.map((id) => (Array.isArray(id) ? ex(id[0], id[1]) : ex(id))) });

/** Starter plans. Optional — existing routines are never changed by these. The first one is the default. */
export const TEMPLATES = [
  {
    key: "split5",
    name: "Recommended · 5-day split",
    description: "Push / Lower / Pull / Legs / Core rotating over Mon–Thu. Good all-round plan if you're not sure.",
    weekdays: [1, 2, 3, 4],
    days: [
      day("Upper · Push", "Push", ["d1e1", "d1e2", "d1e6", "d1e3", "d1e4", "d1e5", "d1e7"]),
      day("Lower", "Lower", ["d2e1", "d2e2", "d2e3", "d2e4", "d2e5"]),
      day("Upper · Pull", "Pull", ["d3e1", "d3e2", "d3e3", "d3e4", "d3e5"]),
      day("Legs + Conditioning", "Legs", ["d4e1", "d4e2", "d2e4", "d2e3", ["d4e5", 1]]),
      day("Core", "Core", ["d5e1", "d5e2", "d5e3", "d5e4", "x_situp", "x_expsitup", "d2e6", "d5e5"]),
    ],
  },
  {
    key: "fullbody3",
    name: "Beginner · 3-day full body",
    description: "The same full-body session three times a week (Mon / Wed / Fri). Simple and easy to stick to.",
    weekdays: [1, 3, 5],
    days: [day("Full Body", "Full", ["d2e1", "d1e1", "d3e2", "d2e2", "d1e3", "d3e4", "d2e6"])],
  },
  {
    key: "upperlower4",
    name: "Upper / Lower · 4-day",
    description: "Upper and lower body twice a week (Mon / Tue / Thu / Fri). Balanced strength plan.",
    weekdays: [1, 2, 4, 5],
    days: [
      day("Upper A", "Up A", ["d1e1", "d3e1", "d1e3", "d3e2", "d1e5", "d3e4"]),
      day("Lower A", "Low A", ["d2e1", "d2e2", "d2e3", "d2e4", "d2e5", "d2e6"]),
      day("Upper B", "Up B", ["d1e2", "x_pullup", "x_arnold", "d3e3", "d3e5", "x_hammer"]),
      day("Lower B", "Low B", ["x_deadlift", "d4e1", "x_hipthrust", "x_legpress", "d2e5", "d5e5"]),
    ],
  },
  {
    key: "ppl6",
    name: "Push / Pull / Legs · 6-day",
    description: "Each muscle group twice a week, Mon–Sat. For people who like training most days.",
    weekdays: [1, 2, 3, 4, 5, 6],
    days: [
      day("Push A", "Push A", ["d1e1", "d1e3", "d1e2", "d1e4", "d1e5", "d1e7"]),
      day("Pull A", "Pull A", ["d3e1", "d3e2", "d3e3", "d3e5", "d3e4"]),
      day("Legs A", "Legs A", ["d2e1", "d2e2", "d2e3", "d2e4", "d2e5", "d2e6"]),
      day("Push B", "Push B", ["x_arnold", "x_chestfly", "d1e6", "x_ohtri", "d1e4", "d5e4"]),
      day("Pull B", "Pull B", ["x_pullup", "x_bbrow", "x_reardelt", "x_hammer", "x_shrug", "d2e7"]),
      day("Legs B", "Legs B", ["x_deadlift", "d4e1", "x_hipthrust", "x_legpress", "x_stepup", "d5e5"]),
    ],
  },
  {
    key: "crossfit3",
    name: "CrossFit · 3 WOD days",
    description: "Three functional high-intensity days (Mon / Wed / Fri). Log rounds as sets; keep rest short.",
    weekdays: [1, 3, 5],
    days: [
      day("WOD A · Engine", "WOD A", ["x_kbswing", "x_burpee", "x_boxjump", "x_situp", ["x_rowerg", 1]]),
      day("WOD B · Power", "WOD B", ["x_thruster", "x_wallball", "x_pullup", "x_jumprope", "x_airsquat"]),
      day("WOD C · Strength", "WOD C", ["x_deadlift", "x_cleanpress", "x_burpee", "d5e1", ["x_bike", 1]]),
    ],
  },
  {
    key: "mobility1",
    name: "Mobility & stretching day",
    description: "One recovery day of stretches and holds. Best added on top of another plan (e.g. on Sunday).",
    weekdays: [0],
    days: [day("Mobility", "Mobility", ["x_hipflex", "x_hamstr", "x_couch", "x_pigeon", "x_thoracic", "x_catcow", "x_dislocate", "x_child"])],
  },
  {
    key: "empty",
    name: "Start empty",
    description: "No days yet — build your own routine under the Routine tab.",
    weekdays: [1, 2, 3, 4],
    days: [],
  },
];

export const DEFAULT_TEMPLATE = TEMPLATES[0];
export const DEFAULT_DAYS = DEFAULT_TEMPLATE.days;

export const DEFAULT_SETTINGS = {
  progressionSessions: 2,
  incrementKg: 2.5,
  sound: true,
  rotateExercises: true, // each session of a day starts one exercise later than the last
  schedule: { weekdays: [1, 2, 3, 4], anchor: null, startIndex: 0 },
  goalWeightKg: null,
  weighIn: { enabled: true },
  steps: { enabled: false, target: 10000, mode: "daily", weekdays: [1, 2, 3, 4, 5, 6, 0], anchor: null, runWeekdays: [] },
};
