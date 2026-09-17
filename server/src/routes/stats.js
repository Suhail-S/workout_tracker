import { Router } from "express";
import { db, getUser, rowToUser, weighIns, activityBetween } from "../db.js";
import { dateOrToday, mondayOf, addDays } from "../dates.js";
import { isTargetDay } from "../activity.js";

export const stats = Router();

/** Sessions with ≥1 logged set for a user (newest first). */
const loggedSessions = (userId) =>
  db
    .prepare(
      `SELECT s.id, s.date, s.day_label, COUNT(st.id) AS set_count
         FROM sessions s JOIN sets st ON st.session_id = s.id
        WHERE s.user_id = ? AND (st.reps IS NOT NULL OR st.weight IS NOT NULL)
        GROUP BY s.id ORDER BY s.date DESC, s.id DESC`
    )
    .all(userId);

const latestWeight = (userId) => {
  const w = weighIns(userId, 1)[0];
  return w ? { date: w.date, kg: w.kg } : null;
};

/** Start screen: per user, last workout, this week's count, last-7-days dots, steps today, weight. */
stats.get("/api/stats/family", (req, res) => {
  const today = dateOrToday(req.query.date);
  const weekStart = mondayOf(today);
  const last7 = Array.from({ length: 7 }, (_, i) => addDays(today, i - 6));
  const users = db.prepare("SELECT * FROM users ORDER BY created_at, id").all().map(rowToUser);
  res.json(
    users.map((u) => {
      const sess = loggedSessions(u.id);
      const dates = new Set(sess.map((s) => s.date));
      const st = u.settings.steps;
      const acts7 = st?.enabled ? activityBetween(u.id, last7[0], today) : [];
      const actBy = Object.fromEntries(acts7.map((a) => [a.date, a]));
      const act = actBy[today] || null;
      return {
        id: u.id,
        name: u.name,
        emoji: u.emoji,
        color: u.color,
        totalSessions: sess.length,
        weekCount: [...dates].filter((d) => d >= weekStart && d <= today).length,
        last: sess[0] ? { date: sess[0].date, dayLabel: sess[0].day_label } : null,
        last7: last7.map((d) => ({
          date: d,
          trained: dates.has(d),
          steps: actBy[d]?.steps ?? null,
          stepsHit: actBy[d]?.steps != null && actBy[d].steps >= (st?.target || 0),
          kind: actBy[d]?.kind ?? null,
        })),
        activityToday: st?.enabled
          ? { steps: act?.steps ?? null, kind: act?.kind ?? null, target: st.target, targetDay: isTargetDay(st, today) }
          : null,
        latestWeight: latestWeight(u.id),
      };
    })
  );
});

/** Per-user stats page. */
stats.get("/api/users/:id/stats", (req, res) => {
  const u = getUser(req.params.id);
  if (!u) return res.status(404).json({ error: "not found" });
  const today = dateOrToday(req.query.date);
  const sess = loggedSessions(u.id);
  const dates = [...new Set(sess.map((s) => s.date))];

  // Last 12 weeks, oldest first.
  const thisMonday = mondayOf(today);
  const weeks = Array.from({ length: 12 }, (_, i) => {
    const start = addDays(thisMonday, -7 * (11 - i));
    const end = addDays(start, 6);
    return { start, count: dates.filter((d) => d >= start && d <= end).length };
  });

  // Streak: consecutive weeks (ending this week, or last week if this week is still empty) with ≥1 session.
  let streak = 0;
  let cursor = thisMonday;
  const countWeek = (start) => dates.filter((d) => d >= start && d <= addDays(start, 6)).length;
  if (countWeek(cursor) === 0) cursor = addDays(cursor, -7);
  while (countWeek(cursor) > 0 && streak < 520) {
    streak += 1;
    cursor = addDays(cursor, -7);
  }

  // Session streak: consecutive *scheduled* training days with a logged session, walking back from
  // today (today doesn't break it while it's still in progress). Best = longest such run ever.
  const trainDays = new Set(u.settings.schedule?.weekdays || []);
  const doneSet = new Set(dates);
  const isScheduled = (d) => trainDays.has(new Date(d + "T12:00:00").getDay());
  let current = 0;
  {
    let d = today;
    if (isScheduled(d) && !doneSet.has(d)) d = addDays(d, -1); // today still open
    for (let i = 0; i < 400; i++, d = addDays(d, -1)) {
      if (!isScheduled(d)) continue;
      if (doneSet.has(d)) current += 1;
      else break;
    }
  }
  let best = 0;
  if (dates.length) {
    const first = dates[dates.length - 1];
    let run = 0;
    for (let d = first; d <= today; d = addDays(d, 1)) {
      if (!isScheduled(d)) continue;
      if (doneSet.has(d)) {
        run += 1;
        if (run > best) best = run;
      } else if (d !== today) run = 0;
    }
  }
  const sessionStreak = { current, best: Math.max(best, current) };

  const totals = db
    .prepare(
      `SELECT COUNT(st.id) AS sets, COALESCE(SUM(COALESCE(st.weight,0) * COALESCE(st.reps,0)),0) AS volume
         FROM sets st JOIN sessions s ON s.id = st.session_id
        WHERE s.user_id = ? AND (st.reps IS NOT NULL OR st.weight IS NOT NULL)`
    )
    .get(u.id);

  // Per exercise: max weight per session date, plus best set.
  const rows = db
    .prepare(
      `SELECT e.id, e.name, e.mode, s.date, st.weight, st.reps
         FROM sets st JOIN sessions s ON s.id = st.session_id JOIN exercises e ON e.id = st.exercise_id
        WHERE s.user_id = ? AND st.reps IS NOT NULL AND st.reps > 0
        ORDER BY e.id, s.date`
    )
    .all(u.id);
  const byEx = new Map();
  for (const r of rows) {
    const ex = byEx.get(r.id) || { id: r.id, name: r.name, mode: r.mode || "weight", series: [], best: null, sessions: 0 };
    const w = r.weight ?? 0;
    let point = ex.series[ex.series.length - 1];
    if (!point || point.date !== r.date) {
      // maxW = heaviest set that day, reps = reps done at that weight, maxR = best single set, totalReps = all sets
      point = { date: r.date, maxW: w, reps: r.reps, maxR: r.reps, totalReps: 0 };
      ex.series.push(point);
      ex.sessions += 1;
    } else if (w > point.maxW || (w === point.maxW && r.reps > point.reps)) {
      point.maxW = w;
      point.reps = r.reps;
    }
    point.maxR = Math.max(point.maxR, r.reps);
    point.totalReps += r.reps;
    if (!ex.best || w > ex.best.w || (w === ex.best.w && r.reps > ex.best.r))
      ex.best = { w, r: r.reps, date: r.date };
    byEx.set(r.id, ex);
  }

  // ---- body weight ----
  const wi = weighIns(u.id, 200); // newest first
  const weightSeries = [...wi].reverse().slice(-26).map((w) => ({ date: w.date, kg: w.kg }));
  const prevWeek = wi.find((w) => w.date < mondayOf(today)) || null;
  const weight = {
    goal: u.settings.goalWeightKg ?? null,
    latest: wi[0] ? { date: wi[0].date, kg: wi[0].kg } : null,
    first: wi.length ? { date: wi[wi.length - 1].date, kg: wi[wi.length - 1].kg } : null,
    previousWeek: prevWeek ? { date: prevWeek.date, kg: prevWeek.kg } : null,
    thisWeek: wi.find((w) => w.date >= mondayOf(today) && w.date <= today) || null,
    series: weightSeries,
    count: wi.length,
  };

  // ---- steps / cardio ----
  const st = u.settings.steps;
  const from30 = addDays(today, -29);
  const acts = activityBetween(u.id, from30, today);
  const byDate = Object.fromEntries(acts.map((a) => [a.date, a]));
  const days14 = Array.from({ length: 14 }, (_, i) => addDays(today, i - 13)).map((d) => ({
    date: d,
    steps: byDate[d]?.steps ?? null,
    minutes: byDate[d]?.minutes ?? null,
    distanceKm: byDate[d]?.distanceKm ?? null,
    calories: byDate[d]?.calories ?? null,
    kind: byDate[d]?.kind ?? null,
    targetDay: isTargetDay(st, d),
  }));
  const hit = (a) => a.steps != null && a.steps >= (st?.target || 0);
  const weekDates = Array.from({ length: 7 }, (_, i) => addDays(thisMonday, i)).filter((d) => d <= today);
  const monthDates = Array.from({ length: 30 }, (_, i) => addDays(from30, i));
  const summarise = (ds) => {
    const targetDays = ds.filter((d) => isTargetDay(st, d));
    return { targetDays: targetDays.length, hit: targetDays.filter((d) => byDate[d] && hit(byDate[d])).length };
  };
  const withSteps = acts.filter((a) => a.steps != null);
  const sum = (list, key) => Math.round(list.reduce((n, a) => n + (a[key] || 0), 0) * 10) / 10;
  const speedOf = (a) => (a.speedKmh != null ? a.speedKmh : a.distanceKm && a.minutes ? a.distanceKm / (a.minutes / 60) : null);
  const kindStats = (list) => {
    const speeds = list.map(speedOf).filter((v) => v != null && Number.isFinite(v) && v > 0);
    return {
      days: list.length,
      steps: Math.round(sum(list, "steps")),
      km: sum(list, "distanceKm"),
      minutes: Math.round(sum(list, "minutes")),
      calories: Math.round(sum(list, "calories")),
      avgSpeedKmh: speeds.length ? Math.round((speeds.reduce((n, v) => n + v, 0) / speeds.length) * 10) / 10 : null,
      fastestKmh: speeds.length ? Math.round(Math.max(...speeds) * 10) / 10 : null,
    };
  };
  const thisWeekActs = acts.filter((a) => a.date >= thisMonday && a.date <= today);
  // Weekly step totals for the last 8 weeks (oldest first).
  const from8 = addDays(thisMonday, -7 * 7);
  const acts8 = activityBetween(u.id, from8, today);
  const weeks8 = Array.from({ length: 8 }, (_, i) => {
    const start = addDays(thisMonday, -7 * (7 - i));
    const end = addDays(start, 6);
    const inWeek = acts8.filter((a) => a.date >= start && a.date <= end);
    return { start, steps: Math.round(sum(inWeek, "steps")), km: sum(inWeek, "distanceKm"), days: inWeek.filter((a) => a.steps != null).length };
  });
  const activity = {
    enabled: !!st?.enabled,
    target: st?.target || 10000,
    mode: st?.mode || "daily",
    days14,
    weeks8,
    week: { ...summarise(weekDates), ...kindStats(thisWeekActs) },
    month: { ...summarise(monthDates), ...kindStats(acts) },
    walk30: kindStats(acts.filter((a) => a.kind !== "run")),
    run30: kindStats(acts.filter((a) => a.kind === "run")),
    avgSteps30: withSteps.length ? Math.round(withSteps.reduce((n, a) => n + a.steps, 0) / withSteps.length) : null,
    bestSteps: withSteps.length ? withSteps.reduce((b, a) => (a.steps > b.steps ? a : b)) : null,
    longestRun: acts.filter((a) => a.kind === "run" && a.distanceKm).sort((a, b) => b.distanceKm - a.distanceKm)[0] || null,
  };

  res.json({
    totalSessions: dates.length,
    totalSets: totals.sets,
    totalVolumeKg: Math.round(totals.volume),
    streakWeeks: streak,
    sessionStreak,
    weeks,
    exercises: [...byEx.values()].sort((a, b) => b.sessions - a.sessions || a.name.localeCompare(b.name)),
    recent: sess.slice(0, 10).map((s) => ({ id: s.id, date: s.date, dayLabel: s.day_label, setCount: s.set_count })),
    weight,
    activity,
  });
});
