import { useMemo, useRef, useState } from "react";
import { api, todayKey } from "../api.js";
import { S, C, MONO, PROFILE_COLORS, PROFILE_EMOJI } from "../theme.js";
import { WEEKDAYS, sortWeekdays, scheduledDayIndex, firstSlotOfWeek, anchorFor } from "../schedule.js";
import { ExerciseThumb } from "./ExerciseDemo.jsx";
import ExercisePicker, { catsOf } from "./ExercisePicker.jsx";
import StarterPlans from "./StarterPlans.jsx";
import Switch from "./Switch.jsx";

const clone = (v) => JSON.parse(JSON.stringify(v));
const move = (arr, i, dir) => {
  const j = i + dir;
  if (j < 0 || j >= arr.length) return arr;
  const out = [...arr];
  [out[i], out[j]] = [out[j], out[i]];
  return out;
};
const STEP_TARGETS = [5000, 7500, 10000, 12000, 15000];
const WEIGHT_STEPS = [0.5, 1, 1.25, 2, 2.5, 5, 10];
const SECTIONS = [
  { key: "days", label: "Days", icon: "🗓️" },
  { key: "schedule", label: "Schedule", icon: "📅" },
  { key: "activity", label: "Steps & weight", icon: "🚶" },
  { key: "settings", label: "Settings", icon: "⚙️" },
];

export default function RoutineEditor({ user, routine, library, libById, onLibraryChange, onSaved, onDeleted }) {
  const [section, setSection] = useState("days");
  const [days, setDays] = useState(() => clone(routine.days));
  const [open, setOpen] = useState(() => new Set()); // expanded day indexes
  const [weekdays, setWeekdays] = useState(() => sortWeekdays(user.settings.schedule?.weekdays || [1, 2, 3, 4]));
  const [startIndex, setStartIndex] = useState(() => {
    const first = firstSlotOfWeek(user.settings.schedule);
    return first ? scheduledDayIndex(user.settings.schedule, routine.days.length, first) ?? 0 : 0;
  });
  const [profile, setProfile] = useState({ name: user.name, emoji: user.emoji, color: user.color });
  const [settings, setSettings] = useState({
    progressionSessions: user.settings.progressionSessions,
    incrementKg: user.settings.incrementKg,
    sound: user.settings.sound,
    rotateExercises: user.settings.rotateExercises !== false,
  });
  const [customStep, setCustomStep] = useState(() => (WEIGHT_STEPS.includes(Number(user.settings.incrementKg)) ? "" : String(user.settings.incrementKg)));
  const [goalWeight, setGoalWeight] = useState(user.settings.goalWeightKg != null ? String(user.settings.goalWeightKg) : "");
  const [weighIn, setWeighIn] = useState(user.settings.weighIn?.enabled !== false);
  const [steps, setSteps] = useState(() => ({
    ...user.settings.steps,
    weekdays: sortWeekdays(user.settings.steps?.weekdays || [1, 2, 3, 4, 5, 6, 0]),
    runWeekdays: sortWeekdays(user.settings.steps?.runWeekdays || []),
  }));
  const [customTarget, setCustomTarget] = useState(() => (STEP_TARGETS.includes(Number(user.settings.steps?.target)) ? "" : String(user.settings.steps?.target || "")));
  const [picker, setPicker] = useState(null); // day index
  const [plans, setPlans] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  // ---- hold-and-drag reordering of days (pointer events on the ⠿ handle) ----
  const cardRefs = useRef([]);
  const [dragIdx, setDragIdx] = useState(null);
  const dragFrom = useRef(null);
  const onHandleMove = (e) => {
    if (dragFrom.current === null) return;
    const y = e.clientY;
    const from = dragFrom.current;
    let to = from;
    cardRefs.current.forEach((el, k) => {
      if (!el || k === from) return;
      const r = el.getBoundingClientRect();
      const mid = r.top + r.height / 2;
      if (k < from && y < mid) to = Math.min(to, k);
      if (k > from && y > mid) to = Math.max(to, k);
    });
    if (to !== from) {
      setDays((ds) => {
        const out = [...ds];
        const [item] = out.splice(from, 1);
        out.splice(to, 0, item);
        return out;
      });
      dragFrom.current = to;
      setDragIdx(to);
    }
  };
  const onHandleUp = () => {
    dragFrom.current = null;
    setDragIdx(null);
    window.removeEventListener("pointermove", onHandleMove);
    window.removeEventListener("pointerup", onHandleUp);
    window.removeEventListener("pointercancel", onHandleUp);
  };
  const onHandleDown = (i) => (e) => {
    e.preventDefault();
    dragFrom.current = i;
    setDragIdx(i);
    setOpen(new Set());
    // listen on the window so the drag keeps working wherever the finger/pointer goes
    window.addEventListener("pointermove", onHandleMove);
    window.addEventListener("pointerup", onHandleUp);
    window.addEventListener("pointercancel", onHandleUp);
  };

  const snapshot = JSON.stringify({ days, weekdays, startIndex, profile, settings, customStep, goalWeight, weighIn, steps, customTarget });
  const initial = useRef(snapshot);
  const dirty = snapshot !== initial.current;

  const updDay = (i, patch) => setDays((ds) => ds.map((d, k) => (k === i ? { ...d, ...patch } : d)));
  const updEx = (i, j, patch) => updDay(i, { exercises: days[i].exercises.map((e, k) => (k === j ? { ...e, ...patch } : e)) });
  const toggleOpen = (i) =>
    setOpen((o) => {
      const n = new Set(o);
      n.has(i) ? n.delete(i) : n.add(i);
      return n;
    });

  const addDay = () => {
    setDays((ds) => [...ds, { id: null, label: `Day ${ds.length + 1}`, short: `D${ds.length + 1}`, exercises: [] }]);
    setOpen((o) => new Set([...o, days.length]));
  };
  const removeDay = (i) => {
    if (!window.confirm(`Remove "${days[i].label}" from the routine? Past sessions are kept.`)) return;
    setDays((ds) => ds.filter((_, k) => k !== i));
    setOpen(new Set());
  };
  const moveDay = (i, dir) => {
    if (i + dir < 0 || i + dir >= days.length) return;
    setDays((ds) => move(ds, i, dir));
    setOpen((o) => (o.has(i) ? new Set([i + dir]) : new Set()));
  };

  const applyPlan = (t, how) => {
    const fresh = t.days.map((d) => ({ ...clone(d), id: null }));
    if (how === "replace") {
      setDays(fresh);
      setWeekdays(sortWeekdays(t.weekdays || [1, 2, 3, 4]));
      setStartIndex(0);
    } else {
      setDays((ds) => [...ds, ...fresh]);
      setWeekdays((w) => sortWeekdays([...w, ...(t.weekdays || [])]));
    }
    setOpen(new Set());
    setPlans(false);
    setMsg(`${how === "replace" ? "Loaded" : "Added"} "${t.name}" — press Save to keep it.`);
  };

  const toggleWeekday = (n) => setWeekdays((w) => sortWeekdays(w.includes(n) ? w.filter((x) => x !== n) : [...w, n]));
  const toggleStepDay = (n) => setSteps((s) => ({ ...s, weekdays: sortWeekdays(s.weekdays.includes(n) ? s.weekdays.filter((x) => x !== n) : [...s.weekdays, n]) }));
  const toggleRunDay = (n) => setSteps((s) => ({ ...s, runWeekdays: sortWeekdays(s.runWeekdays.includes(n) ? s.runWeekdays.filter((x) => x !== n) : [...s.runWeekdays, n]) }));

  const save = async () => {
    if (busy) return;
    if (!days.length) {
      setSection("days");
      return setMsg("Add at least one day.");
    }
    setBusy(true);
    setMsg(null);
    try {
      await api.put(`/api/users/${user.id}/routine`, {
        days,
        schedule: { weekdays, anchor: anchorFor(), startIndex: Math.min(startIndex, Math.max(0, days.length - 1)) },
      });
      const goal = goalWeight.trim() === "" ? null : Number(goalWeight.replace(",", "."));
      const target = customTarget.trim() !== "" ? Number(customTarget) : Number(steps.target) || 10000;
      const step = customStep.trim() !== "" ? Number(customStep.replace(",", ".")) : Number(settings.incrementKg) || 2.5;
      await api.patch(`/api/users/${user.id}`, {
        ...profile,
        settings: {
          ...settings,
          incrementKg: Number.isFinite(step) && step > 0 ? Math.round(step * 100) / 100 : 2.5,
          goalWeightKg: Number.isFinite(goal) && goal > 0 ? goal : null,
          weighIn: { enabled: weighIn },
          steps: {
            enabled: !!steps.enabled,
            target: Number.isFinite(target) && target > 0 ? Math.round(target) : 10000,
            mode: steps.mode || "daily",
            weekdays: steps.weekdays,
            anchor: steps.mode === "alternate" ? steps.anchor || todayKey() : steps.anchor || null,
            runWeekdays: steps.runWeekdays,
          },
        },
      });
      initial.current = snapshot;
      setMsg("Saved ✓");
      onSaved();
    } catch (e) {
      setMsg("Couldn't save: " + e.message);
    } finally {
      setBusy(false);
    }
  };

  const deleteProfile = async () => {
    setBusy(true);
    try {
      await api.del(`/api/users/${user.id}`);
      onDeleted();
    } catch (e) {
      setMsg("Couldn't delete: " + e.message);
      setBusy(false);
    }
  };

  const dayNames = useMemo(() => weekdays.map((n) => WEEKDAYS.find((w) => w.n === n)?.label).join(", "), [weekdays]);

  return (
    <div style={S.app}>
      <div style={S.eyebrow}>Routine & settings</div>
      <div style={S.h1}>
        {profile.emoji} {profile.name}
      </div>

      {/* ---- section tabs ---- */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 6, margin: "16px 0 14px" }} role="tablist">
        {SECTIONS.map((sec) => {
          const on = section === sec.key;
          return (
            <button key={sec.key} role="tab" aria-selected={on} onClick={() => setSection(sec.key)} style={{ ...S.toggle(on), padding: "9px 2px", fontSize: 11.5, lineHeight: 1.2 }}>
              <div style={{ fontSize: 16 }}>{sec.icon}</div>
              {sec.label}
            </button>
          );
        })}
      </div>

      {/* ================= DAYS ================= */}
      {section === "days" && (
        <>
          <Intro>
            Your plan is a list of days. Tap a day to open it, then add exercises from the library (organised by Push / Pull /
            Legs / Core…) and set targets. This list is the base order; each session starts one exercise further down it (see{" "}
            <Link onClick={() => setSection("settings")}>Settings</Link>). Rotation across the week is under <Link onClick={() => setSection("schedule")}>Schedule</Link>.
          </Intro>
          <div style={{ display: "flex", gap: 8, marginBottom: 12 }}>
            <button style={{ ...S.btn, flex: 1 }} onClick={() => setPlans(true)}>
              📋 Load a starter plan…
            </button>
            <button style={{ ...S.btn, flex: 1 }} onClick={addDay}>
              + Add day
            </button>
          </div>

          {days.length === 0 && <div style={{ ...S.card, color: C.muted }}>No days yet — load a starter plan or add a day.</div>}

          {days.map((d, i) => {
            const isOpen = open.has(i);
            return (
              <div
                key={d.id ?? `new-${i}`}
                ref={(el) => (cardRefs.current[i] = el)}
                style={{ ...S.card, padding: 0, overflow: "hidden", borderColor: dragIdx === i ? C.accent : C.border, boxShadow: dragIdx === i ? "0 8px 24px rgba(0,0,0,0.5)" : "none", transition: "border-color 0.15s" }}
              >
                <div style={{ display: "flex", alignItems: "stretch" }}>
                  <button
                    onClick={() => toggleOpen(i)}
                    aria-expanded={isOpen}
                    style={{ flex: 1, minWidth: 0, textAlign: "left", background: "none", border: "none", color: C.text, padding: "12px 10px 12px 14px", display: "flex", alignItems: "center", gap: 10 }}
                  >
                    <span style={{ ...S.badge, marginLeft: 0, background: C.accentBg, color: C.accent, fontFamily: MONO }}>D{i + 1}</span>
                    <span style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontWeight: 800, fontSize: 15, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{d.label || "Untitled day"}</div>
                      <div style={{ fontSize: 12, color: C.muted, marginTop: 2, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                        {d.exercises.length} exercise{d.exercises.length === 1 ? "" : "s"}
                        {d.rotate === false && " · fixed order"}
                        {d.rotate === true && !settings.rotateExercises && " · rotates"}
                        {d.exercises.length > 0 && ` · ${d.exercises.slice(0, 3).map((e) => libById[e.exerciseId]?.name || e.exerciseId).join(", ")}${d.exercises.length > 3 ? "…" : ""}`}
                      </div>
                    </span>
                    <span style={{ color: C.muted, fontSize: 14, transform: isOpen ? "rotate(180deg)" : "none", transition: "transform 0.15s" }}>▾</span>
                  </button>
                  {/* order controls: always visible, outside the expand area */}
                  <div style={{ display: "flex", flexDirection: "column", justifyContent: "center", gap: 2, padding: "6px 8px 6px 0", borderLeft: `1px solid ${C.border}` }}>
                    <button style={{ ...S.iconBtn, width: 30, height: 24, fontSize: 11, marginLeft: 8 }} onClick={() => moveDay(i, -1)} disabled={i === 0} aria-label="Move day up">▲</button>
                    <div
                      role="button"
                      aria-label="Hold and drag to reorder"
                      title="Hold and drag to reorder"
                      onPointerDown={onHandleDown(i)}
                      style={{ textAlign: "center", color: dragIdx === i ? C.accent : C.dim, fontSize: 16, lineHeight: "18px", cursor: "grab", touchAction: "none", userSelect: "none", marginLeft: 8, width: 30 }}
                    >
                      ⠿
                    </div>
                    <button style={{ ...S.iconBtn, width: 30, height: 24, fontSize: 11, marginLeft: 8 }} onClick={() => moveDay(i, 1)} disabled={i === days.length - 1} aria-label="Move day down">▼</button>
                  </div>
                </div>

                {isOpen && (
                  <div style={{ padding: "0 14px 12px", borderTop: `1px solid ${C.border}` }}>
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 88px", gap: 8, marginTop: 12 }}>
                      <div>
                        <div style={{ ...S.setLabel, marginBottom: 3 }}>Day name</div>
                        <input style={{ ...S.textInput, fontSize: 15, padding: "8px 10px" }} value={d.label} maxLength={40} onChange={(e) => updDay(i, { label: e.target.value })} placeholder="e.g. Upper · Push" aria-label="Day name" />
                      </div>
                      <div>
                        <div style={{ ...S.setLabel, marginBottom: 3 }}>Tab</div>
                        <input style={{ ...S.textInput, fontSize: 15, padding: "8px 10px" }} value={d.short} maxLength={12} onChange={(e) => updDay(i, { short: e.target.value })} placeholder="Push" aria-label="Short tab label" />
                      </div>
                    </div>

                    {(() => {
                      const effective = d.rotate == null ? !!settings.rotateExercises : !!d.rotate;
                      return (
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, marginTop: 12 }}>
                          <div style={{ fontSize: 13 }}>
                            🔁 Rotate exercise order
                            <div style={{ fontSize: 11.5, color: C.dim, marginTop: 2 }}>
                              {d.rotate == null ? `Following your profile setting (${settings.rotateExercises ? "on" : "off"})` : effective ? "On for this day" : "Off for this day — always the order below"}
                            </div>
                          </div>
                          <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                            {d.rotate != null && (
                              <button onClick={() => updDay(i, { rotate: null })} style={{ ...S.btnGhost, padding: "4px 8px", fontSize: 12 }} title="Follow the profile setting again">
                                ↺ profile
                              </button>
                            )}
                            <Switch checked={effective} onChange={(v) => updDay(i, { rotate: v })} label={`Rotate exercise order for ${d.label || "this day"}`} />
                          </div>
                        </div>
                      );
                    })()}

                    <div style={{ ...S.setLabel, margin: "14px 0 4px" }}>Exercises</div>
                    {d.exercises.length === 0 && <div style={{ fontSize: 13, color: C.muted, padding: "6px 0" }}>Nothing yet — add the first exercise below.</div>}
                    {d.exercises.map((e, j) => {
                      const lib = libById[e.exerciseId];
                      return (
                        <div key={`${e.exerciseId}-${j}`} style={{ borderTop: `1px solid ${C.border}`, padding: "10px 0" }}>
                          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                            <ExerciseThumb iconKey={lib?.icon} />
                            <div style={{ flex: 1, minWidth: 0, fontWeight: 700, fontSize: 14, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                              {lib?.name || e.exerciseId}
                              {lib && catsOf(lib).filter((c) => c !== "other").map((c) => <span key={c} style={S.chip}>{c}</span>)}
                            </div>
                            <button style={S.iconBtn} onClick={() => updDay(i, { exercises: move(d.exercises, j, -1) })} disabled={j === 0} aria-label="Move up">▲</button>
                            <button style={S.iconBtn} onClick={() => updDay(i, { exercises: move(d.exercises, j, 1) })} disabled={j === d.exercises.length - 1} aria-label="Move down">▼</button>
                            <button style={{ ...S.iconBtn, color: C.red }} onClick={() => updDay(i, { exercises: d.exercises.filter((_, k) => k !== j) })} aria-label="Remove exercise">✕</button>
                          </div>
                          <div style={{ display: "grid", gridTemplateColumns: "1fr 88px", gap: 8, marginTop: 8 }}>
                            <div>
                              <div style={{ ...S.setLabel, marginBottom: 3 }}>Target</div>
                              <input style={{ ...S.textInput, fontSize: 14, padding: "7px 10px" }} value={e.target} maxLength={40} onChange={(ev) => updEx(i, j, { target: ev.target.value })} placeholder={lib?.target} />
                            </div>
                            <div>
                              <div style={{ ...S.setLabel, marginBottom: 3 }}>Sets</div>
                              <select value={e.sets || 3} onChange={(ev) => updEx(i, j, { sets: Number(ev.target.value) })} style={{ ...S.select, width: "100%", padding: "7px 28px 7px 10px" }} aria-label="Planned sets">
                                {[1, 2, 3, 4, 5, 6].map((n) => (
                                  <option key={n} value={n}>{n}</option>
                                ))}
                              </select>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                    <button style={{ ...S.addSet, marginTop: 8 }} onClick={() => setPicker(i)}>
                      + Add exercise
                    </button>

                    <div style={{ display: "flex", gap: 6, marginTop: 12, justifyContent: "flex-end", alignItems: "center" }}>
                      <span style={{ fontSize: 11.5, color: C.dim, marginRight: "auto" }}>Reorder with the ▲ ▼ on the right, or hold ⠿ and drag.</span>
                      <button style={{ ...S.btnGhost, color: C.red }} onClick={() => removeDay(i)}>
                        Remove day
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </>
      )}

      {/* ================= SCHEDULE ================= */}
      {section === "schedule" && (
        <>
          <Intro>Pick the weekdays you go to the gym. Your days rotate through those slots in order, so you never repeat until the list is done.</Intro>
          <div style={S.card}>
            <div style={{ ...S.setLabel, marginBottom: 6 }}>Gym days</div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 6 }}>
              {WEEKDAYS.map((w) => (
                <button key={w.n} onClick={() => toggleWeekday(w.n)} aria-pressed={weekdays.includes(w.n)} style={{ ...S.toggle(weekdays.includes(w.n)), padding: "10px 0", fontSize: 12.5 }}>
                  {w.label}
                </button>
              ))}
            </div>
            <div style={{ ...S.setLabel, margin: "16px 0 6px" }}>This week starts with</div>
            <select value={startIndex} onChange={(e) => setStartIndex(Number(e.target.value))} style={{ ...S.select, width: "100%" }} aria-label="First day this week">
              {days.map((d, i) => (
                <option key={i} value={i}>
                  Day {i + 1} · {d.label}
                </option>
              ))}
            </select>
            <div style={{ fontSize: 12, color: C.muted, marginTop: 12, lineHeight: 1.5 }}>
              {days.length} day{days.length === 1 ? "" : "s"} across {weekdays.length} gym day{weekdays.length === 1 ? "" : "s"} ({dayNames || "none"})
              {weekdays.length && days.length ? ` — the plan repeats every ${lcmWeeks(days.length, weekdays.length)} week${lcmWeeks(days.length, weekdays.length) === 1 ? "" : "s"}.` : "."}{" "}
              The other days are steps / run days. You can always open any day from the tabs on the Workout screen.
            </div>
          </div>
          <RotationPreview days={days} weekdays={weekdays} startIndex={startIndex} />
        </>
      )}

      {/* ================= STEPS & WEIGHT ================= */}
      {section === "activity" && (
        <>
          <Intro>Daily steps and runs are separate from the gym plan — set your own target and days here. Body weight is asked once a week.</Intro>
          <div style={S.h2}>🚶 Daily steps & cardio</div>
          <div style={S.card}>
            <Row label="Track steps">
              <button onClick={() => setSteps({ ...steps, enabled: !steps.enabled })} aria-pressed={!!steps.enabled} style={S.toggle(!!steps.enabled)}>
                {steps.enabled ? "On" : "Off"}
              </button>
            </Row>
            {steps.enabled && (
              <>
                <div style={{ ...S.setLabel, margin: "12px 0 6px" }}>Daily target</div>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 6, alignItems: "center" }}>
                  {STEP_TARGETS.map((t) => {
                    const on = customTarget === "" && Number(steps.target) === t;
                    return (
                      <button key={t} onClick={() => { setSteps({ ...steps, target: t }); setCustomTarget(""); }} aria-pressed={on} style={S.toggle(on)}>
                        {t / 1000}k
                      </button>
                    );
                  })}
                  <input style={{ ...S.input, width: 96, padding: "7px 10px", fontSize: 14 }} inputMode="numeric" placeholder="custom" aria-label="Custom step target" value={customTarget} onChange={(e) => /^\d{0,6}$/.test(e.target.value) && setCustomTarget(e.target.value)} />
                </div>
                <div style={{ ...S.setLabel, margin: "14px 0 6px" }}>Target days</div>
                <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                  {[["daily", "Every day"], ["alternate", "Every other day"], ["days", "Pick days"]].map(([k, l]) => (
                    <button key={k} onClick={() => setSteps({ ...steps, mode: k })} aria-pressed={steps.mode === k} style={S.toggle(steps.mode === k)}>
                      {l}
                    </button>
                  ))}
                </div>
                {steps.mode === "days" && (
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 6, marginTop: 8 }}>
                    {WEEKDAYS.map((w) => (
                      <button key={w.n} onClick={() => toggleStepDay(w.n)} aria-pressed={steps.weekdays.includes(w.n)} style={{ ...S.toggle(steps.weekdays.includes(w.n)), padding: "8px 0", fontSize: 12 }}>
                        {w.label}
                      </button>
                    ))}
                  </div>
                )}
                {steps.mode === "alternate" && <div style={{ fontSize: 11.5, color: C.dim, marginTop: 6 }}>Counts from {steps.anchor || "today"}; the days in between are free days.</div>}
                <div style={{ ...S.setLabel, margin: "14px 0 6px" }}>Running days</div>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 6 }}>
                  {WEEKDAYS.map((w) => (
                    <button key={w.n} onClick={() => toggleRunDay(w.n)} aria-pressed={steps.runWeekdays.includes(w.n)} style={{ ...S.toggle(steps.runWeekdays.includes(w.n)), padding: "8px 0", fontSize: 12 }}>
                      {w.label}
                    </button>
                  ))}
                </div>
                <div style={{ fontSize: 11.5, color: C.dim, marginTop: 6, lineHeight: 1.45 }}>
                  On running days the Workout tab shows "Run day" and the activity card starts on Run. Log steps, minutes, km, km/h and kcal each day.
                </div>
              </>
            )}
          </div>

          <div style={S.h2}>⚖️ Body weight</div>
          <div style={S.card}>
            <Row label="Goal weight">
              <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <input style={{ ...S.input, width: 86, padding: "7px 10px", fontSize: 14 }} inputMode="decimal" placeholder="—" aria-label="Goal weight in kg" value={goalWeight} onChange={(e) => /^\d{0,3}([.,]\d{0,1})?$/.test(e.target.value) && setGoalWeight(e.target.value)} />
                <span style={{ fontSize: 13, color: C.muted }}>kg</span>
              </div>
            </Row>
            <Row label="Weekly weigh-in prompt">
              <button onClick={() => setWeighIn(!weighIn)} aria-pressed={weighIn} style={S.toggle(weighIn)}>
                {weighIn ? "On" : "Off"}
              </button>
            </Row>
            <div style={{ fontSize: 11.5, color: C.dim, marginTop: 8, lineHeight: 1.45 }}>Each new week the Workout screen asks for one weigh-in. Trend and distance to goal are under Stats.</div>
          </div>
        </>
      )}

      {/* ================= SETTINGS ================= */}
      {section === "settings" && (
        <>
          <Intro>How the app nudges you to add weight, sounds, and how your profile looks. The profile colour becomes the app's colour for you.</Intro>
          <div style={S.h2}>📈 Progression</div>
          <div style={S.card}>
            <Row label="Suggest more weight after">
              <select value={settings.progressionSessions} onChange={(e) => setSettings({ ...settings, progressionSessions: Number(e.target.value) })} style={S.select}>
                {[1, 2, 3, 4, 5].map((n) => (
                  <option key={n} value={n}>{n} session{n === 1 ? "" : "s"}</option>
                ))}
              </select>
            </Row>
            <div style={{ ...S.setLabel, margin: "12px 0 6px" }}>Weight step</div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6, alignItems: "center" }}>
              {WEIGHT_STEPS.map((n) => {
                const on = customStep === "" && Number(settings.incrementKg) === n;
                return (
                  <button key={n} onClick={() => { setSettings({ ...settings, incrementKg: n }); setCustomStep(""); }} aria-pressed={on} style={S.toggle(on)}>
                    +{n} kg
                  </button>
                );
              })}
              <input style={{ ...S.input, width: 90, padding: "7px 10px", fontSize: 14 }} inputMode="decimal" placeholder="custom" aria-label="Custom weight step" value={customStep} onChange={(e) => /^\d{0,2}([.,]\d{0,2})?$/.test(e.target.value) && setCustomStep(e.target.value)} />
            </div>
            <div style={{ fontSize: 11.5, color: C.dim, marginTop: 8, lineHeight: 1.45 }}>
              Small steps (0.5–1.25 kg) suit dumbbells and shoulder work; 5–10 kg suits leg press, squats and deadlifts. The step is per profile.
            </div>
          </div>

          <div style={S.h2}>🔁 Exercise order</div>
          <div style={S.card}>
            <Row label="Rotate order each session">
              <Switch checked={!!settings.rotateExercises} onChange={(v) => setSettings({ ...settings, rotateExercises: v })} label="Rotate order each session" />
            </Row>
            <div style={{ fontSize: 11.5, color: C.dim, marginTop: 8, lineHeight: 1.45 }}>
              Each time you train a day it starts one exercise further down the list (A B C D → B C D A → C D A B…), so the last
              exercise isn't always done tired. The list under Days is the base order.
            </div>
          </div>

          <div style={S.h2}>🔊 Sounds</div>
          <div style={S.card}>
            <Row label="Sound effects">
              <button onClick={() => setSettings({ ...settings, sound: !settings.sound })} aria-pressed={settings.sound} style={S.toggle(settings.sound)}>
                {settings.sound ? "🔊 On" : "🔇 Off"}
              </button>
            </Row>
          </div>

          <div style={S.h2}>🙂 Profile</div>
          <div style={S.card}>
            <div style={{ ...S.setLabel, marginBottom: 4 }}>Name</div>
            <input style={S.textInput} value={profile.name} maxLength={40} onChange={(e) => setProfile({ ...profile, name: e.target.value })} aria-label="Name" />
            <div style={{ ...S.setLabel, margin: "12px 0 6px" }}>Icon</div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
              {PROFILE_EMOJI.map((e) => (
                <button key={e} onClick={() => setProfile({ ...profile, emoji: e })} aria-pressed={profile.emoji === e} style={{ width: 40, height: 40, borderRadius: 10, fontSize: 20, background: profile.emoji === e ? C.accentBg : C.bg, border: `1px solid ${profile.emoji === e ? C.accent : C.border}` }}>
                  {e}
                </button>
              ))}
            </div>
            <div style={{ ...S.setLabel, margin: "12px 0 6px" }}>Colour (also the app's accent for you)</div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
              {PROFILE_COLORS.map((c) => (
                <button key={c} onClick={() => setProfile({ ...profile, color: c })} aria-label={`colour ${c}`} aria-pressed={profile.color === c} style={{ width: 32, height: 32, borderRadius: 16, background: c, border: `3px solid ${profile.color === c ? C.text : "transparent"}` }} />
              ))}
            </div>
          </div>

          <div style={{ marginTop: 24, borderTop: `1px solid ${C.border}`, paddingTop: 16 }}>
            {!confirmDelete ? (
              <button style={{ ...S.btnGhost, color: C.red }} onClick={() => setConfirmDelete(true)}>
                Delete this profile…
              </button>
            ) : (
              <div style={{ ...S.card, borderColor: C.red }}>
                <div style={{ fontSize: 13.5, marginBottom: 10 }}>
                  Delete <strong>{user.name}</strong> and every logged session? This cannot be undone.
                </div>
                <div style={{ display: "flex", gap: 8 }}>
                  <button style={{ ...S.btn, background: C.red, borderColor: C.red, color: "#fff" }} onClick={deleteProfile} disabled={busy}>
                    Yes, delete
                  </button>
                  <button style={S.btn} onClick={() => setConfirmDelete(false)}>
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </div>
        </>
      )}

      {/* ---- sticky save ---- */}
      <div style={{ position: "sticky", bottom: "calc(66px + env(safe-area-inset-bottom))", marginTop: 16, display: "flex", gap: 10, alignItems: "center", background: C.bg, padding: "8px 0" }}>
        <button style={{ ...S.btnPrimary, flex: 1, opacity: dirty || busy ? 1 : 0.6 }} onClick={save} disabled={busy}>
          {busy ? "Saving…" : dirty ? "Save changes" : "Saved"}
        </button>
        {dirty && !msg && <span style={{ fontSize: 12.5, color: C.accentText }}>● unsaved changes</span>}
        {msg && <span style={{ fontSize: 13, color: msg.startsWith("Saved") ? C.accent : msg.startsWith("Couldn't") ? C.red : C.accentText }}>{msg}</span>}
      </div>

      {picker !== null && (
        <ExercisePicker
          library={library}
          exclude={new Set(days[picker].exercises.map((e) => e.exerciseId))}
          userId={user.id}
          onCreated={onLibraryChange}
          onPick={(ex) => {
            updDay(picker, { exercises: [...days[picker].exercises, { exerciseId: ex.id, target: ex.target, sets: 3 }] });
            setPicker(null);
          }}
          onClose={() => setPicker(null)}
        />
      )}
      {plans && <StarterPlans onApply={applyPlan} onClose={() => setPlans(false)} />}
    </div>
  );
}

function Intro({ children }) {
  return <div style={{ fontSize: 12.5, color: C.muted, lineHeight: 1.5, marginBottom: 12 }}>{children}</div>;
}

function Link({ onClick, children }) {
  return (
    <button onClick={onClick} style={{ background: "none", border: "none", padding: 0, color: C.accentText, fontSize: "inherit", fontWeight: 700 }}>
      {children}
    </button>
  );
}

function Row({ label, children }) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, padding: "8px 0", borderBottom: `1px solid ${C.border}` }}>
      <span style={{ fontSize: 14 }}>{label}</span>
      {children}
    </div>
  );
}

/** Shows which day lands on which gym day for the next two weeks. */
function RotationPreview({ days, weekdays, startIndex }) {
  if (!days.length || !weekdays.length) return null;
  const sorted = sortWeekdays(weekdays);
  const cells = [];
  let slot = startIndex;
  for (let w = 0; w < 2; w++) {
    for (const wd of sorted) {
      cells.push({ week: w, label: WEEKDAYS.find((x) => x.n === wd)?.label, day: days[((slot % days.length) + days.length) % days.length] });
      slot += 1;
    }
  }
  return (
    <div style={S.card}>
      <div style={{ ...S.setLabel, marginBottom: 8 }}>Next two weeks</div>
      {[0, 1].map((w) => (
        <div key={w} style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 6 }}>
          <span style={{ fontSize: 11, color: C.dim, width: 54, alignSelf: "center" }}>{w === 0 ? "This week" : "Next week"}</span>
          {cells
            .filter((c) => c.week === w)
            .map((c, i) => (
              <span key={i} style={{ ...S.chip, marginLeft: 0, color: C.text, padding: "3px 8px", textTransform: "none", letterSpacing: 0 }}>
                {c.label} · {c.day?.short || c.day?.label}
              </span>
            ))}
        </div>
      ))}
    </div>
  );
}

const gcd = (a, b) => (b ? gcd(b, a % b) : a);
const lcmWeeks = (daysN, slots) => (daysN * slots) / gcd(daysN, slots) / slots;
