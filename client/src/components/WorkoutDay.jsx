import { useEffect, useMemo, useRef, useState, useCallback } from "react";
import { api, todayKey } from "../api.js";
import { S, C, MONO, fmtDate } from "../theme.js";
import { scheduledDayIndex } from "../schedule.js";
import { sounds } from "../sounds.js";
import ExerciseCard, { isFilled } from "./ExerciseCard.jsx";
import WeighInCard from "./WeighInCard.jsx";
import ActivityCard from "./ActivityCard.jsx";

const emptyRow = () => ({ w: "", r: "" });
const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const weekdayNames = (weekdays = []) =>
  [...weekdays].sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7)).map((n) => DAY_NAMES[n]).join(", ") || "no days yet";
const toStr = (v) => (v == null ? "" : String(v));

/** Convert server sets ({exId: [{w,r}]}, numbers/null) to editable strings. */
const toLocal = (sets) =>
  Object.fromEntries(Object.entries(sets || {}).map(([k, rows]) => [k, rows.map((s) => ({ w: toStr(s.w), r: toStr(s.r) }))]));

export default function WorkoutDay({ user, routine, libById, onBack, soundOn, onToggleSound, onUserChange }) {
  const days = routine.days;
  const today = todayKey();
  const scheduledIdx = useMemo(
    () => scheduledDayIndex(user.settings.schedule, days.length),
    [user.settings.schedule, days.length]
  );
  const [dayIdx, setDayIdx] = useState(scheduledIdx ?? 0);
  const day = days[Math.min(dayIdx, days.length - 1)];
  const modeOf = (exId) => libById[exId]?.mode || "weight";
  const filled = (exId, s) => isFilled(modeOf(exId), s);

  const [entries, setEntries] = useState({}); // { [dayId]: { [exId]: [{w,r}] } }
  const [loaded, setLoaded] = useState(false);
  const [ctx, setCtx] = useState({});
  const [order, setOrder] = useState(null); // today's exercise order for this day (rotation)
  const [rotation, setRotation] = useState({ offset: 0, on: true });
  const [history, setHistory] = useState({ total: 0, sessions: [] });
  const [saveState, setSaveState] = useState("idle");
  const [toast, setToast] = useState(null);
  const [justLogged, setJustLogged] = useState(null); // `${exId}:${idx}`
  const [stepsView, setStepsView] = useState(scheduledIdx === null); // the "Steps"/"Run" tab
  const welcomeKey = `gym-log:welcome-dismissed:${user.id}`;
  const [welcomeDismissed, setWelcomeDismissed] = useState(() => {
    try {
      return localStorage.getItem(welcomeKey) === "1";
    } catch {
      return false;
    }
  });
  const dismissWelcome = () => {
    setWelcomeDismissed(true);
    try {
      localStorage.setItem(welcomeKey, "1");
    } catch {
      /* ignore */
    }
  };

  const entriesRef = useRef(entries);
  entriesRef.current = entries;
  const sessionIds = useRef({}); // dayId -> session id
  const sessionPromises = useRef({});
  const timers = useRef(new Map());
  const loggedRef = useRef(new Set());
  const doneExRef = useRef(new Set());
  const doneDayRef = useRef(new Set());
  const celebratedRef = useRef(new Set());

  const loadHistory = useCallback(async () => {
    try {
      setHistory(await api.get(`/api/users/${user.id}/sessions?limit=10`));
    } catch {
      /* non-critical */
    }
  }, [user.id]);

  // ---- initial load: today's sessions (all days) + history ----
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const list = await api.get(`/api/users/${user.id}/sessions/${today}`);
        if (!alive) return;
        const next = {};
        for (const s of list) {
          if (s.routineDayId == null) continue;
          sessionIds.current[s.routineDayId] = s.id;
          next[s.routineDayId] = toLocal(s.sets);
          for (const [exId, rows] of Object.entries(next[s.routineDayId]))
            rows.forEach((r, i) => filled(exId, r) && loggedRef.current.add(`${s.routineDayId}:${exId}:${i}`));
        }
        // seed "already complete" markers so a reload doesn't replay the chimes
        for (const d of days) {
          let all = d.exercises.length > 0;
          for (const pe of d.exercises) {
            const rows = next[d.id]?.[pe.exerciseId] || [];
            const done = rows.slice(0, pe.sets || 3).filter((r) => filled(pe.exerciseId, r)).length >= (pe.sets || 3);
            if (done) doneExRef.current.add(`${d.id}:${pe.exerciseId}`);
            else all = false;
          }
          if (all) doneDayRef.current.add(d.id);
        }
        setEntries(next);
      } catch (e) {
        setSaveState("error");
      }
      setLoaded(true);
      loadHistory();
    })();
    return () => {
      alive = false;
    };
    // libById is read through modeOf() but must not retrigger the load (it would clobber unsaved edits)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user.id, today, days, loadHistory]);

  // ---- per-day context: last session + suggestion ----
  useEffect(() => {
    if (!day) return;
    let alive = true;
    api
      .get(`/api/users/${user.id}/day/${day.id}/context?date=${today}`)
      .then((c) => {
        if (!alive) return;
        setCtx(c.byExercise || {});
        setOrder(Array.isArray(c.order) ? c.order : null);
        setRotation({ offset: c.rotationOffset || 0, on: c.rotation !== false });
      })
      .catch(() => alive && setCtx({}));
    return () => {
      alive = false;
    };
  }, [user.id, day?.id, today]);

  const ensureSession = (dayId) => {
    if (sessionIds.current[dayId]) return Promise.resolve(sessionIds.current[dayId]);
    if (!sessionPromises.current[dayId]) {
      sessionPromises.current[dayId] = api
        .post(`/api/users/${user.id}/sessions`, { date: today, routineDayId: dayId })
        .then((s) => {
          sessionIds.current[dayId] = s.id;
          return s.id;
        })
        .catch((e) => {
          delete sessionPromises.current[dayId];
          throw e;
        });
    }
    return sessionPromises.current[dayId];
  };

  /** Write one set to the server using the latest local value. */
  const flush = async (dayId, exId, idx) => {
    try {
      const sid = await ensureSession(dayId);
      const row = entriesRef.current[dayId]?.[exId]?.[idx] || emptyRow();
      await api.put(`/api/sessions/${sid}/sets/${exId}/${idx}`, {
        weight: row.w === "" ? null : Number(row.w),
        reps: row.r === "" ? null : Number(row.r),
      });
      if (timers.current.size === 0) {
        setSaveState("saved");
        setTimeout(() => setSaveState((s) => (s === "saved" ? "idle" : s)), 1500);
        loadHistory();
      }
    } catch {
      setSaveState("error");
    }
  };

  const persist = (dayId, exId, idx) => {
    const key = `${dayId}:${exId}:${idx}`;
    clearTimeout(timers.current.get(key));
    setSaveState("saving");
    timers.current.set(
      key,
      setTimeout(() => {
        timers.current.delete(key);
        flush(dayId, exId, idx);
      }, 500)
    );
  };

  // Leaving the screen (Stats / Routine / switch person) must not lose a set that is still
  // inside the debounce window — flush everything pending immediately.
  useEffect(
    () => () => {
      for (const [key, t] of timers.current) {
        clearTimeout(t);
        const [dayId, exId, idx] = key.split(":");
        flush(Number(dayId), exId, Number(idx));
      }
      timers.current.clear();
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  /** Is every planned set of this exercise filled in right now? */
  const exerciseDone = (dayId, pe) => {
    const rows = entries[dayId]?.[pe.exerciseId] || [];
    const planned = pe.sets || 3;
    return rows.slice(0, planned).filter((r) => filled(pe.exerciseId, r)).length >= planned;
  };
  const dayDone = (d) => d.exercises.length > 0 && d.exercises.every((pe) => exerciseDone(d.id, pe));

  // Keep the sound-gating refs honest: when a set is cleared, forget that it was logged/done so the
  // markers disappear and the chimes can play again once it's re-logged.
  useEffect(() => {
    for (const d of days) {
      let allDone = d.exercises.length > 0;
      for (const pe of d.exercises) {
        const rows = entries[d.id]?.[pe.exerciseId] || [];
        rows.forEach((r, i) => {
          if (!filled(pe.exerciseId, r)) loggedRef.current.delete(`${d.id}:${pe.exerciseId}:${i}`);
        });
        if (!exerciseDone(d.id, pe)) {
          doneExRef.current.delete(`${d.id}:${pe.exerciseId}`);
          allDone = false;
        }
      }
      if (!allDone) doneDayRef.current.delete(d.id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entries, days]);

  const rowsFor = (dayId, pe) => {
    const rows = entries[dayId]?.[pe.exerciseId] || [];
    const planned = pe.sets || 3;
    if (rows.length >= planned) return rows;
    return [...rows, ...Array.from({ length: planned - rows.length }, emptyRow)];
  };

  const updateSet = (exId, idx, field, value) => {
    if (value !== "" && !/^\d{0,4}([.,]\d{0,2})?$/.test(value)) return;
    value = value.replace(",", ".");
    const pe = day.exercises.find((e) => e.exerciseId === exId);
    setEntries((prev) => {
      const dayEntries = { ...(prev[day.id] || {}) };
      const rows = [...rowsFor(day.id, pe)];
      while (rows.length <= idx) rows.push(emptyRow());
      rows[idx] = { ...rows[idx], [field]: value };
      dayEntries[exId] = rows;
      return { ...prev, [day.id]: dayEntries };
    });
    persist(day.id, exId, idx);
  };

  const addSet = (exId) => {
    const pe = day.exercises.find((e) => e.exerciseId === exId);
    setEntries((prev) => {
      const dayEntries = { ...(prev[day.id] || {}) };
      dayEntries[exId] = [...rowsFor(day.id, pe), emptyRow()];
      return { ...prev, [day.id]: dayEntries };
    });
  };

  const onBlur = (exId, idx) => {
    const row = entriesRef.current[day.id]?.[exId]?.[idx];
    if (!filled(exId, row)) return;
    const key = `${day.id}:${exId}:${idx}`;
    if (loggedRef.current.has(key)) return;
    loggedRef.current.add(key);
    setJustLogged(`${exId}:${idx}`);
    setTimeout(() => setJustLogged((j) => (j === `${exId}:${idx}` ? null : j)), 600);

    let played = false;
    const sugg = ctx[exId]?.suggestion;
    if (sugg && sugg.fromKg > 0 && Number(row.w) > sugg.fromKg && !celebratedRef.current.has(exId)) {
      celebratedRef.current.add(exId);
      sounds.newWeight();
      played = true;
    }

    const pe = day.exercises.find((e) => e.exerciseId === exId);
    const planned = pe?.sets || 3;
    const rows = entriesRef.current[day.id]?.[exId] || [];
    const exDone = rows.slice(0, planned).filter((r) => filled(exId, r)).length >= planned;
    const exKey = `${day.id}:${exId}`;
    if (exDone && !doneExRef.current.has(exKey)) {
      doneExRef.current.add(exKey);
      setTimeout(() => sounds.exerciseDone(), played ? 350 : 0);
      played = true;
      const allDone = day.exercises.every((e) => doneExRef.current.has(`${day.id}:${e.exerciseId}`));
      if (allDone && !doneDayRef.current.has(day.id)) {
        doneDayRef.current.add(day.id);
        setTimeout(() => sounds.sessionDone(), 600);
        setToast(`${day.label} complete — great session, ${user.name}! 🎉`);
        setTimeout(() => setToast(null), 4500);
      }
    }
    if (!played) sounds.setLogged();
  };

  // Today's order for this day: the rotated order from the server, with anything added to the day
  // since appended; falls back to the routine's own order.
  const orderedExercises = (() => {
    if (!day || !order) return day?.exercises || [];
    const byId = new Map(day.exercises.map((pe) => [pe.exerciseId, pe]));
    const out = order.map((id) => byId.get(id)).filter(Boolean);
    const seen = new Set(out.map((pe) => pe.exerciseId));
    return [...out, ...day.exercises.filter((pe) => !seen.has(pe.exerciseId))];
  })();

  if (!loaded) {
    return (
      <div style={S.app}>
        <div style={{ ...S.eyebrow, marginTop: 80, textAlign: "center" }}>Loading {user.name}'s log…</div>
      </div>
    );
  }

  if (!day) {
    return (
      <div style={S.app}>
        <Header user={user} onBack={onBack} soundOn={soundOn} onToggleSound={onToggleSound} total={history.total} />
        <div style={{ ...S.card, marginTop: 20, color: C.muted }}>
          This routine has no days yet. Open <strong>Routine</strong> below to build one.
        </div>
      </div>
    );
  }

  // derive the weekday from the same `today` string the rest of the screen uses (not the live clock)
  const isRunDay = (user.settings.steps?.runWeekdays || []).includes(new Date(today + "T12:00:00").getDay());
  const stepsOn = !!user.settings.steps?.enabled;
  const tabStyle = (active) => ({
    padding: "10px 4px",
    borderRadius: 10,
    border: active ? `1px solid ${C.accent}` : `1px solid ${C.border}`,
    background: active ? C.accentBg : C.card,
    color: active ? C.accent : "#C9CBCE",
    fontWeight: 700,
    fontSize: 13,
    position: "relative",
  });
  const todayDot = <span style={{ position: "absolute", top: 6, right: 6, width: 6, height: 6, borderRadius: 3, background: C.accent }} />;

  // Day tabs: the routine days plus the Steps / Run day, shown on every page.
  const tabs = (
    <div style={{ display: "grid", gridTemplateColumns: `repeat(${Math.min(days.length + 1, 6)}, 1fr)`, gap: 6, margin: "18px 0 8px" }}>
      {days.map((d, i) => {
        const active = !stepsView && i === dayIdx;
        const done = dayDone(d);
        return (
          <button
            key={d.id}
            onClick={() => {
              setDayIdx(i);
              setStepsView(false);
            }}
            aria-label={`Day ${i + 1}: ${d.label}`}
            aria-pressed={active}
            style={tabStyle(active)}
          >
            {scheduledIdx === i && todayDot}
            {done && <span style={{ position: "absolute", top: 4, left: 6, fontSize: 10, color: C.accent }}>✓</span>}
            D{i + 1}
            <div style={{ fontSize: 10.5, fontWeight: 500, color: C.muted, marginTop: 2, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
              {d.short}
            </div>
          </button>
        );
      })}
      <button onClick={() => setStepsView(true)} aria-label={isRunDay ? "Run day" : "Steps day"} aria-pressed={stepsView} style={tabStyle(stepsView)}>
        {scheduledIdx === null && todayDot}
        {isRunDay ? "🏃" : "🚶"}
        <div style={{ fontSize: 10.5, fontWeight: 500, color: C.muted, marginTop: 2 }}>{isRunDay ? "Run" : "Steps"}</div>
      </button>
    </div>
  );

  // ---- Steps / Run day page: activity first, no exercise list ----
  if (stepsView) {
    return (
      <div style={S.app}>
        <Header user={user} onBack={onBack} soundOn={soundOn} onToggleSound={onToggleSound} total={history.total} />
        <div style={S.h1}>{isRunDay ? "Run day 🏃" : stepsOn ? "Steps day 🚶" : "Rest day"}</div>
        <div style={{ color: C.muted, fontSize: 13 }}>
          {new Date().toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "short" })}
          {scheduledIdx === null ? (
            <> · no gym session scheduled — {isRunDay ? "log your run below" : stepsOn ? "get your steps in" : "recover well"}.</>
          ) : (
            <> · gym day is <strong style={{ color: C.text }}>{days[scheduledIdx].label}</strong> — tap its tab when you're ready.</>
          )}
        </div>

        {tabs}
        <div style={{ height: 8 }} />

        <WeighInCard user={user} today={today} />
        <ActivityCard user={user} today={today} onUserChange={onUserChange} />

        {history.sessions.length > 0 && (
          <div style={{ marginTop: 28 }}>
            <div style={{ ...S.eyebrow, marginBottom: 6 }}>Recent sessions</div>
            {history.sessions.slice(0, 5).map((h) => (
              <div key={h.id} style={S.histRow}>
                <span>
                  {h.date === today ? "Today" : fmtDate(h.date)}
                  <span style={{ color: C.muted }}> · {h.dayLabel}</span>
                </span>
                <span style={{ fontFamily: MONO, color: C.accentText }}>{h.setCount} sets</span>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <div style={S.app}>
      <Header user={user} onBack={onBack} soundOn={soundOn} onToggleSound={onToggleSound} total={history.total} />

      <div style={S.h1}>
        Day {dayIdx + 1} <span style={{ color: C.orange }}>·</span> {day.label}
      </div>
      <div style={{ color: C.muted, fontSize: 13 }}>
        {new Date().toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "short" })}
        {scheduledIdx === dayIdx && <span style={S.badge}>Today's session</span>}
        {scheduledIdx === null && (
          <span style={{ marginLeft: 8 }}>{isRunDay ? "Run day 🏃 — extra gym session" : "Rest day — extra gym session"}</span>
        )}
      </div>

      {tabs}

      <div style={{ fontSize: 11.5, color: C.dim, margin: "0 0 14px", textAlign: "right", minHeight: 14 }}>
        {saveState === "saving" && "Saving…"}
        {saveState === "saved" && <span style={{ color: C.accent }}>Saved ✓</span>}
        {saveState === "error" && <span style={{ color: C.red }}>Couldn't save — check the server</span>}
      </div>

      <WeighInCard user={user} today={today} />
      <ActivityCard user={user} today={today} onUserChange={onUserChange} />

      {history.total === 0 && !welcomeDismissed && (
        <div style={{ ...S.card, borderColor: C.accentBorder, background: C.orangeBg, position: "relative" }}>
          <button
            onClick={dismissWelcome}
            aria-label="Dismiss"
            style={{ position: "absolute", top: 8, right: 10, background: "none", border: "none", color: C.muted, fontSize: 16 }}
          >
            ×
          </button>
          <div style={{ fontWeight: 800, fontSize: 15, marginBottom: 6 }}>Welcome, {user.name} 👋</div>
          <div style={{ fontSize: 13, lineHeight: 1.5, color: C.text }}>
            {days.length > 0 ? (
              <>
                Your plan is set up: <strong>{days.length} day{days.length === 1 ? "" : "s"}</strong> ({days.map((d) => d.short).join(" · ")}) on{" "}
                <strong>{weekdayNames(user.settings.schedule?.weekdays)}</strong>. Nothing to configure —{" "}
                {scheduledIdx !== null ? (
                  <>today is <strong>{days[scheduledIdx].label}</strong>, so work down the list below</>
                ) : (
                  <>today is a rest day, so come back on your next training day or pick any tab</>
                )}
                . For each exercise, do a set, type the weight and reps, and move on. Everything saves by itself.
              </>
            ) : (
              <>You started with an empty routine. Open <strong>Routine</strong> below to add days and exercises, or pick a starter plan there.</>
            )}
          </div>
          <div style={{ fontSize: 12, color: C.muted, marginTop: 8 }}>
            Not sure about a weight? Start light enough to hit the top of the rep range with good form. The app will tell you when to add weight.
          </div>
        </div>
      )}

      {day.exercises.length === 0 && (
        <div style={{ ...S.card, color: C.muted }}>No exercises in this day yet — add some under Routine.</div>
      )}

      {rotation.on && orderedExercises.length > 1 && (
        <div style={{ fontSize: 12, color: C.muted, margin: "0 2px 10px", lineHeight: 1.4 }} data-testid="rotation-note">
          🔁 Order rotates each session
          {rotation.offset > 0 ? (
            <>
              {" — today starts with "}
              <strong style={{ color: C.text }}>{libById[orderedExercises[0].exerciseId]?.name || orderedExercises[0].exerciseId}</strong>.
            </>
          ) : (
            " — today is the base order."
          )}
        </div>
      )}

      {orderedExercises.map((pe) => {
        const ex = libById[pe.exerciseId] || { id: pe.exerciseId, name: pe.exerciseId, icon: null };
        return (
          <ExerciseCard
            key={pe.exerciseId}
            exercise={ex}
            planned={{ target: pe.target || ex.target, sets: pe.sets || 3 }}
            rows={rowsFor(day.id, pe)}
            ctx={ctx[pe.exerciseId]}
            onChange={(i, f, v) => updateSet(pe.exerciseId, i, f, v)}
            onBlur={(i) => onBlur(pe.exerciseId, i)}
            onAddSet={() => addSet(pe.exerciseId)}
            justLogged={justLogged && justLogged.startsWith(pe.exerciseId + ":") ? Number(justLogged.split(":")[1]) : null}
          />
        );
      })}

      {history.sessions.length > 0 && (
        <div style={{ marginTop: 28 }}>
          <div style={{ ...S.eyebrow, marginBottom: 6 }}>Recent sessions</div>
          {history.sessions.map((h) => (
            <div key={h.id} style={S.histRow}>
              <span>
                {h.date === today ? "Today" : fmtDate(h.date)}
                <span style={{ color: C.muted }}> · {h.dayLabel}</span>
              </span>
              <span style={{ fontFamily: MONO, color: C.orange }}>{h.setCount} sets</span>
            </div>
          ))}
        </div>
      )}

      <div style={{ marginTop: 26, fontSize: 12, color: C.dim, lineHeight: 1.5 }}>
        Progress rule: when you hit the top of the rep range on all sets for {user.settings.progressionSessions} sessions,
        the app suggests +{user.settings.incrementKg} kg. Everything saves automatically to the home server.
        <div style={{ marginTop: 6, fontFamily: MONO, fontSize: 11 }}>version {__APP_VERSION__}</div>
      </div>

      {toast && (
        <div
          role="status"
          style={{
            position: "fixed",
            left: "50%",
            bottom: "calc(76px + env(safe-area-inset-bottom))",
            transform: "translateX(-50%)",
            background: C.accent,
            color: C.bg,
            fontWeight: 800,
            padding: "12px 18px",
            borderRadius: 12,
            boxShadow: "0 8px 30px rgba(0,0,0,0.5)",
            animation: "toast-in 0.25s ease-out",
            zIndex: 60,
            maxWidth: "90vw",
            textAlign: "center",
          }}
        >
          {toast}
        </div>
      )}
    </div>
  );
}

function Header({ user, onBack, soundOn, onToggleSound, total }) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
      <button
        onClick={onBack}
        aria-label="Switch person"
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: 8,
          background: C.card,
          border: `1px solid ${C.border}`,
          borderRadius: 999,
          padding: "5px 12px 5px 6px",
          color: C.text,
          fontWeight: 700,
          fontSize: 13,
        }}
      >
        <span
          style={{
            width: 26,
            height: 26,
            borderRadius: 13,
            background: user.color,
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: 14,
          }}
        >
          {user.emoji}
        </span>
        {user.name}
        <span style={{ color: C.muted, fontSize: 11 }}>▾</span>
      </button>
      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        <div style={{ textAlign: "right" }}>
          <div style={{ fontSize: 22, fontWeight: 800, fontFamily: MONO, lineHeight: 1 }}>{total}</div>
          <div style={{ ...S.eyebrow, fontSize: 9.5 }}>sessions</div>
        </div>
        <button onClick={onToggleSound} aria-label={soundOn ? "Mute sounds" : "Unmute sounds"} style={{ ...S.iconBtn, fontSize: 16 }}>
          {soundOn ? "🔊" : "🔇"}
        </button>
      </div>
    </div>
  );
}
