// Creates (or recreates) a "Test" profile with ~6 weeks of realistic sessions through the API,
// so history, stats, streaks and progression suggestions can be seen without waiting weeks.
//
//   docker exec workout-tracker node server/src/sample.js            # inside the running container
//   API=http://localhost:8080 TODAY=2026-09-08 node src/sample.js     # against a dev server
//
// Deterministic: the same inputs always produce the same data.

const API = process.env.API || "http://127.0.0.1:8080";
const NAME = process.env.SAMPLE_NAME || "Test";
const WEEKS = Number(process.env.SAMPLE_WEEKS) || 6;

const pad = (n) => String(n).padStart(2, "0");
const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parse = (s) => new Date(`${s}T12:00:00`);
const addDays = (s, n) => {
  const d = parse(s);
  d.setDate(d.getDate() + n);
  return iso(d);
};
const mondayOf = (s) => {
  const d = parse(s);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return iso(d);
};
const TODAY = /^\d{4}-\d{2}-\d{2}$/.test(process.env.TODAY || "") ? process.env.TODAY : iso(new Date());

// tiny seeded PRNG so runs are repeatable
let seed = 20260908;
const rnd = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);

const api = async (method, path, body) => {
  const r = await fetch(API + path, {
    method,
    headers: { "content-type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!r.ok) throw new Error(`${method} ${path} → ${r.status} ${await r.text()}`);
  return r.json();
};

// Starting values per exercise: weight (kg) for weight-based, reps/seconds/minutes otherwise.
const START = {
  d1e1: 16, d1e2: 12, d1e6: 0, d1e3: 10, d1e4: 5, d1e5: 15, d1e7: 12,
  d2e1: 16, d2e2: 20, d2e3: 25, d2e4: 20, d2e5: 20, d2e6: 30, d2e7: 8,
  d3e1: 30, d3e2: 25, d3e3: 12, d3e4: 8, d3e5: 15,
  d4e1: 8, d4e2: 16, d4e5: 15,
  d5e1: 20, d5e2: 8, d5e3: 5, d5e4: 10, d5e5: 20,
};
// Exercises that stay stuck under the top of the rep range (to show the "push the reps" nudge).
const STUCK = new Set(["d1e4"]);

const parseRange = (target) => {
  const m = String(target).match(/(\d+(?:\.\d+)?)\s*[–\-—]\s*(\d+(?:\.\d+)?)/);
  if (m) return { low: Number(m[1]), top: Number(m[2]) };
  const single = String(target).match(/[×x]\s*(\d+)/);
  return single ? { low: Number(single[1]), top: Number(single[1]) } : { low: 8, top: 12 };
};

async function main() {
  // reset an existing sample profile
  for (const u of await api("GET", "/api/users")) {
    if (u.name === NAME) {
      console.log(`removing existing "${NAME}" profile (${u.id})`);
      await api("DELETE", `/api/users/${u.id}`);
    }
  }
  const user = await api("POST", "/api/users", { name: NAME, emoji: "🧪", color: "#4C8DF5", today: TODAY, template: "split5" });
  const routine = await api("GET", `/api/users/${user.id}/routine`);
  const lib = Object.fromEntries((await api("GET", "/api/exercises")).map((e) => [e.id, e]));
  const days = routine.days;
  const weekdays = [1, 2, 3, 4];
  const anchor = mondayOf(TODAY);

  // Which training dates happened, and which routine day each maps to (same rotation as the app).
  const plan = [];
  for (let back = WEEKS * 7; back >= 1; back--) {
    const date = addDays(TODAY, -back);
    const wd = parse(date).getDay();
    const pos = weekdays.indexOf(wd);
    if (pos < 0) continue;
    if (rnd() < 0.15) continue; // life happens: skip ~15% of sessions
    const weeks = Math.round((parse(mondayOf(date)) - parse(anchor)) / (7 * 86400000));
    const slot = weeks * weekdays.length + pos;
    plan.push({ date, dayIdx: ((slot % days.length) + days.length) % days.length });
  }

  // Count how many times each exercise occurs so the final two sessions can be "frozen"
  // at the same weight with top reps → the app suggests an increase today.
  const occurrences = {};
  for (const p of plan) for (const e of days[p.dayIdx].exercises) occurrences[e.exerciseId] = (occurrences[e.exerciseId] || 0) + 1;

  const state = {}; // exerciseId -> { value, atValue, seen }
  let sets = 0;
  for (const p of plan) {
    const day = days[p.dayIdx];
    const session = await api("POST", `/api/users/${user.id}/sessions`, { date: p.date, routineDayId: day.id });
    for (const pe of day.exercises) {
      const ex = lib[pe.exerciseId];
      const mode = ex.mode || "weight";
      const { low, top } = parseRange(pe.target);
      const st = (state[pe.exerciseId] ||= { value: START[pe.exerciseId] ?? 10, atValue: 0, seen: 0 });
      st.seen += 1;
      const frozen = st.seen > occurrences[pe.exerciseId] - 2; // last two sessions of this exercise
      const stuck = STUCK.has(pe.exerciseId);

      for (let i = 0; i < (pe.sets || 3); i++) {
        let weight = null;
        let reps;
        if (mode === "weight") {
          weight = st.value;
          const atTop = frozen || st.atValue >= 1;
          reps = stuck ? top - 2 + (i === 0 ? 1 : 0) : atTop ? top : Math.max(low, top - 2 + (i === 0 ? 1 : 0) - Math.floor(rnd() * 2));
          if (i === 2 && !frozen && !stuck && rnd() < 0.3) reps = Math.max(low, reps - 1); // last set fatigue
        } else if (mode === "reps") {
          reps = Math.round(st.value + (i === 0 ? 2 : 0) - i);
        } else {
          reps = Math.round(st.value - i * (mode === "time_s" ? 3 : 0)); // seconds / minutes
        }
        await api("PUT", `/api/sessions/${session.id}/sets/${pe.exerciseId}/${i}`, { weight, reps });
        sets += 1;
      }

      // progress model: after 2–3 sessions at a value, step up (unless frozen or stuck)
      st.atValue += 1;
      if (!frozen && !stuck && st.atValue >= 2 + Math.floor(rnd() * 2)) {
        st.atValue = 0;
        if (mode === "weight") st.value += st.value >= 20 ? 2.5 : 2;
        else if (mode === "reps") st.value += 2;
        else if (mode === "time_s") st.value += 5;
        else st.value += 1;
      }
    }
  }
  // ---- weekly weigh-ins (Mondays), drifting down slowly ----
  let kg = 82.4;
  let weighIns = 0;
  for (let back = WEEKS * 7; back >= 1; back--) {
    const date = addDays(TODAY, -back);
    if (parse(date).getDay() !== 1) continue;
    kg = Math.round((kg - 0.25 + (rnd() - 0.5) * 0.4) * 10) / 10;
    await api("PUT", `/api/users/${user.id}/weight/${date}`, { weightKg: kg });
    weighIns += 1;
  }
  await api("PATCH", `/api/users/${user.id}`, { settings: { goalWeightKg: 78, steps: { enabled: true, target: 10000, mode: "daily" } } });

  // ---- daily steps: walks on weekdays, runs at the weekend, a few days missed ----
  let actDays = 0;
  for (let back = WEEKS * 7; back >= 1; back--) {
    const date = addDays(TODAY, -back);
    if (rnd() < 0.1) continue;
    const wd = parse(date).getDay();
    const run = wd === 0 || wd === 6;
    const steps = Math.round(run ? 11000 + rnd() * 3500 : 6500 + rnd() * 5500);
    const distanceKm = Math.round(steps * (run ? 0.00085 : 0.00075) * 10) / 10;
    const minutes = Math.round(run ? distanceKm * 6.2 : distanceKm * 11);
    const calories = Math.round(steps * (run ? 0.055 : 0.04));
    await api("PUT", `/api/users/${user.id}/activity/${date}`, { steps, minutes, distanceKm, calories, kind: run ? "run" : "walk" });
    actDays += 1;
  }

  console.log(
    `"${NAME}" profile ${user.id}: ${plan.length} sessions, ${sets} sets, ${weighIns} weigh-ins, ${actDays} activity days, ${WEEKS} weeks up to ${addDays(TODAY, -1)}`
  );
}

main().catch((e) => {
  console.error(e.message || e);
  process.exit(1);
});
