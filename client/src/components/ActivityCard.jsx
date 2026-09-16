import { useEffect, useRef, useState } from "react";
import { api } from "../api.js";
import { S, C, MONO, fmtInt } from "../theme.js";
import { isStepsTargetDay } from "../schedule.js";
import { sounds } from "../sounds.js";

const FIELDS = [
  { key: "steps", label: "Steps", inputMode: "numeric", re: /^\d{0,6}$/ },
  { key: "minutes", label: "Minutes", inputMode: "numeric", re: /^\d{0,4}$/ },
  { key: "distanceKm", label: "km", inputMode: "decimal", re: /^\d{0,3}([.,]\d{0,2})?$/ },
  { key: "speedKmh", label: "km/h", inputMode: "decimal", re: /^\d{0,2}([.,]\d{0,1})?$/ },
  { key: "calories", label: "kcal", inputMode: "numeric", re: /^\d{0,5}$/ },
];
const empty = (kind = "walk") => ({ steps: "", minutes: "", distanceKm: "", speedKmh: "", calories: "", kind });
const toStr = (v) => (v == null ? "" : String(v));
const fromServer = (a, kind) =>
  a ? { steps: toStr(a.steps), minutes: toStr(a.minutes), distanceKm: toStr(a.distanceKm), speedKmh: toStr(a.speedKmh), calories: toStr(a.calories), kind: a.kind || "walk" } : empty(kind);

const yesterdayOf = (today) => {
  const d = new Date(today + "T12:00:00");
  d.setDate(d.getDate() - 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

/**
 * "Today's activity" — steps / minutes / km / kcal for today, walk or run. Shown every day once
 * steps tracking is on; before that it offers a one-tap "Turn on". Autosaves like sets; flushes on unmount.
 */
export default function ActivityCard({ user, today, onUserChange }) {
  const st = user.settings.steps;
  const enabled = !!st?.enabled;
  const target = Number(st?.target) || 10000;
  const todayDate = new Date(today + "T12:00:00");
  const targetDay = isStepsTargetDay(st, todayDate);
  const runDay = (st?.runWeekdays || []).includes(todayDate.getDay());
  const [form, setForm] = useState(() => empty(runDay ? "run" : "walk"));
  const [yesterday, setYesterday] = useState(null);
  const [loaded, setLoaded] = useState(false);
  const [state, setState] = useState("idle");
  const [errorMsg, setErrorMsg] = useState(null);
  const [enabling, setEnabling] = useState(false);
  const formRef = useRef(form);
  formRef.current = form;
  const timer = useRef(null);
  const hitRef = useRef(false);

  useEffect(() => {
    if (!enabled) return;
    let alive = true;
    api
      .get(`/api/users/${user.id}/activity?from=${yesterdayOf(today)}&to=${today}`)
      .then((list) => {
        if (!alive) return;
        const t = list.find((a) => a.date === today);
        setForm(fromServer(t, runDay ? "run" : "walk"));
        hitRef.current = !!(t?.steps != null && t.steps >= target);
        setYesterday(list.find((a) => a.date === yesterdayOf(today)) || null);
        setLoaded(true);
      })
      .catch(() => alive && setLoaded(true));
    return () => {
      alive = false;
    };
  }, [user.id, today, enabled, target, runDay]);

  const flush = async () => {
    const f = formRef.current;
    try {
      await api.put(`/api/users/${user.id}/activity/${today}`, {
        steps: f.steps === "" ? null : Number(f.steps),
        minutes: f.minutes === "" ? null : Number(f.minutes),
        distanceKm: f.distanceKm === "" ? null : Number(f.distanceKm.replace(",", ".")),
        calories: f.calories === "" ? null : Number(f.calories),
        speedKmh: f.speedKmh === "" ? null : Number(f.speedKmh.replace(",", ".")),
        kind: f.kind,
      });
      setState("saved");
      setErrorMsg(null);
      setTimeout(() => setState((s) => (s === "saved" ? "idle" : s)), 1500);
    } catch (e) {
      setState("error");
      setErrorMsg(e?.message || null);
    }
  };
  const schedule = () => {
    clearTimeout(timer.current);
    setState("saving");
    timer.current = setTimeout(() => {
      timer.current = null;
      flush();
    }, 600);
  };
  useEffect(
    () => () => {
      if (timer.current) {
        clearTimeout(timer.current);
        flush();
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  const turnOn = async () => {
    if (enabling) return;
    setEnabling(true);
    try {
      await api.patch(`/api/users/${user.id}`, { settings: { steps: { enabled: true, target: 10000, mode: "daily" } } });
      onUserChange?.();
    } catch {
      setEnabling(false);
    }
  };

  if (!enabled) {
    return (
      <div style={{ ...S.card, padding: "10px 14px", display: "flex", alignItems: "center", gap: 10 }}>
        <span style={{ fontSize: 18 }}>🚶</span>
        <div style={{ flex: 1, fontSize: 12.5, color: C.muted, lineHeight: 1.4 }}>
          <strong style={{ color: C.text }}>Track daily steps & runs?</strong> Starts at 10,000 every day — change the target and days under Routine.
        </div>
        <button style={{ ...S.btnPrimary, padding: "8px 12px", fontSize: 13 }} onClick={turnOn} disabled={enabling}>
          {enabling ? "…" : "Turn on"}
        </button>
      </div>
    );
  }
  if (!loaded) return null;

  const update = (key, value) => {
    const f = FIELDS.find((x) => x.key === key);
    if (value !== "" && !f.re.test(value)) return;
    setForm((prev) => ({ ...prev, [key]: value }));
    schedule();
  };
  const setKind = (kind) => {
    setForm((prev) => ({ ...prev, kind }));
    schedule();
  };
  const onBlur = () => {
    const steps = Number(formRef.current.steps);
    if (steps >= target && !hitRef.current) {
      hitRef.current = true;
      sounds.exerciseDone();
    }
    if (steps < target) hitRef.current = false; // cleared or lowered → can celebrate again later
  };

  const steps = Number(form.steps) || 0;
  const pct = Math.min(100, Math.round((steps / target) * 100));
  const hit = steps >= target;
  const suspicious = steps > 40000; // a real day is rarely above 40k — most likely an extra digit
  const km = Number(String(form.distanceKm).replace(",", ".")) || 0;
  const mins = Number(form.minutes) || 0;
  const loggedSpeed = Number(String(form.speedKmh).replace(",", ".")) || 0;
  const derived = (() => {
    const parts = [];
    if (km > 0 && mins > 0) {
      const pace = mins / km;
      parts.push(`pace ${Math.floor(pace)}:${String(Math.round((pace % 1) * 60)).padStart(2, "0")} min/km`);
      if (!loggedSpeed) parts.push(`≈ ${(km / (mins / 60)).toFixed(1)} km/h`);
    }
    if (loggedSpeed) parts.push(`${loggedSpeed} km/h`);
    return parts.length ? parts.join(" · ") : null;
  })();

  return (
    <div style={{ ...S.card, borderColor: hit ? C.accentBorder : C.border, background: hit ? C.accentBg : C.card }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
        <div style={{ fontWeight: 800, fontSize: 15 }}>
          {form.kind === "run" ? "🏃" : "🚶"} {DAY_NAMES[todayDate.getDay()]}'s {runDay || form.kind === "run" ? "run" : "steps"}
          <span style={{ ...S.chip, color: targetDay ? C.accent : C.muted, borderColor: targetDay ? C.accentBorder : C.border }}>
            {targetDay ? `target ${fmtInt(target)}` : "free day"}
          </span>
          {runDay && <span style={{ ...S.chip, color: C.accentText, borderColor: C.accentBorder }}>run day</span>}
        </div>
        <div style={{ display: "flex", gap: 4 }}>
          {["walk", "run"].map((k) => (
            <button key={k} onClick={() => setKind(k)} aria-pressed={form.kind === k} style={{ ...S.toggle(form.kind === k), padding: "5px 10px", fontSize: 12 }}>
              {k === "walk" ? "Walk" : "Run"}
            </button>
          ))}
        </div>
      </div>

      <div style={{ marginTop: 10, height: 8, borderRadius: 4, background: C.bg, border: `1px solid ${C.border}`, overflow: "hidden" }} aria-hidden>
        <div style={{ width: `${pct}%`, height: "100%", background: hit ? C.accent : C.accent, transition: "width 0.3s" }} />
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, color: C.muted, marginTop: 4 }}>
        <span>
          <span style={{ fontFamily: MONO, color: suspicious ? C.red : hit ? C.accent : C.text, fontWeight: 700 }}>{fmtInt(steps)}</span> / {fmtInt(target)} steps
          {hit && " · target hit 🎉"}
        </span>
        <span style={{ color: C.dim }}>
          {state === "saving" && "Saving…"}
          {state === "saved" && <span style={{ color: C.accent }}>Saved ✓</span>}
          {state === "error" && <span style={{ color: C.red }}>Couldn't save</span>}
        </span>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 6, marginTop: 10 }}>
        {FIELDS.map((f) => (
          <label key={f.key} style={{ display: "block" }}>
            <div style={{ ...S.setLabel, marginBottom: 3 }}>{f.label}</div>
            <input
              style={{ ...S.input, padding: "8px 8px", fontSize: 15 }}
              inputMode={f.inputMode}
              placeholder="—"
              aria-label={`Today's ${f.label.toLowerCase()}`}
              value={form[f.key]}
              onChange={(e) => update(f.key, e.target.value)}
              onBlur={onBlur}
              onKeyDown={(e) => e.key === "Enter" && e.target.blur()}
            />
          </label>
        ))}
      </div>

      {suspicious && (
        <div role="alert" style={{ fontSize: 12.5, color: C.red, marginTop: 8, fontWeight: 700 }}>
          ⚠ {fmtInt(steps)} steps — that's over 40,000. Check for an extra digit (10,907 not 109,007).
        </div>
      )}
      {state === "error" && errorMsg && <div style={{ fontSize: 12, color: C.red, marginTop: 6 }}>{errorMsg}</div>}
      {derived && <div style={{ fontSize: 12, color: C.muted, marginTop: 8 }}>{derived}</div>}

      {yesterday && (
        <div style={{ fontSize: 12, color: C.dim, marginTop: 8 }}>
          Yesterday: {yesterday.steps != null ? `${fmtInt(yesterday.steps)} steps` : "no steps logged"}
          {yesterday.distanceKm != null ? ` · ${yesterday.distanceKm} km` : ""}
          {yesterday.minutes != null ? ` · ${yesterday.minutes} min` : ""}
          {yesterday.kind === "run" ? " · run" : ""}
        </div>
      )}
    </div>
  );
}
