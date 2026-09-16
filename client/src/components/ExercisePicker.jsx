import { useEffect, useMemo, useState } from "react";
import { api } from "../api.js";
import { S, C } from "../theme.js";
import { ExerciseThumb } from "./ExerciseDemo.jsx";

const TYPES = [
  { key: "weight", label: "Weight & reps", hint: "3 × 8–12", note: "Dumbbells, cables, machines." },
  { key: "reps", label: "Bodyweight reps", hint: "3 × 10–15", note: "Push-ups, dead bugs — reps only, no weight column." },
  { key: "time_s", label: "Timed (seconds)", hint: "3 × 30–45s", note: "Planks, holds — seconds only." },
  { key: "time_min", label: "Timed (minutes)", hint: "15–20 min", note: "Treadmill, bike — minutes only." },
];

const FALLBACK_CATEGORIES = [
  { key: "push", label: "Push", blurb: "Chest, shoulders, triceps", dayHint: "an Upper or Push day" },
  { key: "pull", label: "Pull", blurb: "Back, biceps, rear shoulders", dayHint: "an Upper or Pull day" },
  { key: "legs", label: "Legs", blurb: "Quads, hamstrings, glutes, calves", dayHint: "a Lower or Legs day" },
  { key: "core", label: "Core", blurb: "Abs, obliques, lower back", dayHint: "a Core day, or the end of any session" },
  { key: "cardio", label: "Cardio", blurb: "Steady conditioning", dayHint: "a conditioning day" },
  { key: "crossfit", label: "CrossFit", blurb: "Functional, high-intensity", dayHint: "a WOD day" },
  { key: "mobility", label: "Mobility", blurb: "Stretching and range of motion", dayHint: "a recovery day" },
  { key: "other", label: "Other", blurb: "Custom exercises", dayHint: "wherever it fits" },
];

/** Category keys of an exercise — may be several, e.g. "core,crossfit". */
export const catsOf = (e) => String(e?.category || "other").split(",").filter(Boolean);

export const modeBadge = (mode) =>
  mode === "reps" ? "bodyweight" : mode === "time_s" || mode === "time_min" ? "timed" : null;

export default function ExercisePicker({ library, exclude = new Set(), userId, onPick, onCreated, onClose, initialCategory = "all" }) {
  const [q, setQ] = useState("");
  const [tab, setTab] = useState(initialCategory);
  const [categories, setCategories] = useState(FALLBACK_CATEGORIES);
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState("");
  const [mode, setMode] = useState("weight");
  const [category, setCategory] = useState("other");
  const [target, setTarget] = useState("3 × 8–12");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    api.get("/api/exercises/categories").then((c) => c?.length && setCategories(c)).catch(() => {});
  }, []);

  const needle = q.trim().toLowerCase();
  const tabs = useMemo(() => {
    const present = new Set(library.flatMap(catsOf));
    const cats = categories.filter((c) => present.has(c.key) && c.key !== "other");
    const hasCustom = library.some((e) => !e.builtin);
    return [{ key: "all", label: "All" }, ...cats, ...(hasCustom ? [{ key: "custom", label: "Custom" }] : [])];
  }, [library, categories]);
  const activeCat = categories.find((c) => c.key === tab);

  const list = library.filter((e) => {
    if (needle) return e.name.toLowerCase().includes(needle);
    if (tab === "all") return true;
    if (tab === "custom") return !e.builtin;
    return catsOf(e).includes(tab);
  });
  const catLabel = (key) => categories.find((c) => c.key === key)?.label || key;

  const pickType = (key) => {
    setMode(key);
    const t = TYPES.find((x) => x.key === key);
    if (!target.trim() || TYPES.some((x) => x.hint === target)) setTarget(t.hint);
  };

  const openCreate = () => {
    setCreating(true);
    setName(q);
    setCategory(tab !== "all" && tab !== "custom" ? tab : "other");
  };

  const create = async (e) => {
    e.preventDefault();
    if (!name.trim() || busy) return;
    setBusy(true);
    try {
      const ex = await api.post("/api/exercises", {
        name: name.trim(),
        target: target.trim() || TYPES.find((x) => x.key === mode).hint,
        mode,
        category,
        createdBy: userId,
      });
      onCreated(ex);
      onPick(ex);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div style={S.overlay} onClick={onClose}>
      <div style={S.sheet} onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Add exercise">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
          <div style={{ fontWeight: 800, fontSize: 17 }}>Add exercise</div>
          <button style={S.btnGhost} onClick={onClose}>
            Close
          </button>
        </div>

        {!creating ? (
          <>
            <input autoFocus style={{ ...S.textInput, flexShrink: 0 }} placeholder="Search all exercises…" value={q} onChange={(e) => setQ(e.target.value)} />

            <div style={{ display: "flex", gap: 6, overflowX: "auto", padding: "10px 0 4px", scrollbarWidth: "none", flexShrink: 0 }} role="tablist">
              {tabs.map((t) => {
                const on = tab === t.key && !needle;
                return (
                  <button
                    key={t.key}
                    role="tab"
                    aria-selected={on}
                    onClick={() => {
                      setTab(t.key);
                      setQ("");
                    }}
                    style={{ ...S.toggle(on), padding: "6px 11px", fontSize: 12.5, whiteSpace: "nowrap", flexShrink: 0 }}
                  >
                    {t.label}
                  </button>
                );
              })}
            </div>
            <div style={{ fontSize: 12, color: C.muted, minHeight: 32, lineHeight: 1.4, padding: "2px 0 6px", flexShrink: 0 }}>
              {needle ? (
                <>Searching everything for "{q}".</>
              ) : activeCat ? (
                <>
                  <strong style={{ color: C.text }}>{activeCat.label}:</strong> {activeCat.blurb}. Goes on {activeCat.dayHint}.
                </>
              ) : tab === "custom" ? (
                <>Exercises your family created.</>
              ) : (
                <>Not sure where something belongs? Pick a tab — each one says which day it suits.</>
              )}
            </div>

            <div style={{ overflowY: "auto", flex: 1, minHeight: 0 }}>
              {list.map((e) => {
                const used = exclude.has(e.id);
                const badge = modeBadge(e.mode);
                return (
                  <button
                    key={e.id}
                    disabled={used}
                    onClick={() => onPick(e)}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 8,
                      width: "100%",
                      textAlign: "left",
                      background: "none",
                      border: "none",
                      borderBottom: `1px solid ${C.border}`,
                      padding: "6px 0",
                      color: C.text,
                    }}
                  >
                    <ExerciseThumb iconKey={e.icon} />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontWeight: 700, fontSize: 14, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                        {e.name}
                        {(tab === "all" || tab === "custom" || needle) && catsOf(e).map((c) => <span key={c} style={S.chip}>{catLabel(c)}</span>)}
                        {!e.builtin && <span style={{ ...S.chip, color: C.accentText, borderColor: C.accentBorder }}>custom</span>}
                      </div>
                      <div style={{ fontSize: 12, color: C.muted }}>
                        {e.target}
                        {badge ? ` · ${badge}` : ""}
                        {used ? " · already in this day" : ""}
                      </div>
                    </div>
                    <span style={{ color: C.accent, fontWeight: 800 }}>{used ? "" : "+"}</span>
                  </button>
                );
              })}
              {list.length === 0 && <div style={{ color: C.muted, fontSize: 13, padding: "12px 0" }}>Nothing matches "{q}".</div>}
            </div>
            <button style={{ ...S.btn, marginTop: 10 }} onClick={openCreate}>
              + Create custom exercise
            </button>
          </>
        ) : (
          <form onSubmit={create} style={{ overflowY: "auto" }}>
            <label style={{ ...S.setLabel, display: "block", marginBottom: 4 }}>Name</label>
            <input autoFocus style={S.textInput} value={name} maxLength={60} onChange={(e) => setName(e.target.value)} placeholder="e.g. Kettlebell Swing" />

            <label style={{ ...S.setLabel, display: "block", margin: "12px 0 6px" }}>Category (which day it belongs to)</label>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
              {categories.map((c) => (
                <button type="button" key={c.key} onClick={() => setCategory(c.key)} aria-pressed={category === c.key} style={{ ...S.toggle(category === c.key), padding: "6px 10px", fontSize: 12.5 }}>
                  {c.label}
                </button>
              ))}
            </div>
            <div style={{ fontSize: 11.5, color: C.dim, marginTop: 4 }}>
              {categories.find((c) => c.key === category)?.blurb} — goes on {categories.find((c) => c.key === category)?.dayHint}.
            </div>

            <label style={{ ...S.setLabel, display: "block", margin: "12px 0 6px" }}>What do you log?</label>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6 }}>
              {TYPES.map((t) => {
                const on = mode === t.key;
                return (
                  <button
                    type="button"
                    key={t.key}
                    onClick={() => pickType(t.key)}
                    aria-pressed={on}
                    style={{
                      textAlign: "left",
                      padding: "8px 10px",
                      borderRadius: 10,
                      border: `1px solid ${on ? C.accent : C.border}`,
                      background: on ? C.accentBg : C.bg,
                      color: on ? C.accent : C.text,
                    }}
                  >
                    <div style={{ fontWeight: 700, fontSize: 13 }}>{t.label}</div>
                    <div style={{ fontSize: 11, color: C.muted, marginTop: 2 }}>{t.note}</div>
                  </button>
                );
              })}
            </div>

            <label style={{ ...S.setLabel, display: "block", margin: "12px 0 4px" }}>Target</label>
            <input style={S.textInput} value={target} maxLength={40} onChange={(e) => setTarget(e.target.value)} placeholder={TYPES.find((x) => x.key === mode).hint} />
            <div style={{ fontSize: 11.5, color: C.dim, marginTop: 6, lineHeight: 1.4 }}>
              Use a range like <span style={{ color: C.muted }}>{TYPES.find((x) => x.key === mode).hint}</span> so the app knows when you've hit the
              top and can suggest the next step.
            </div>
            {error && <div style={{ color: C.red, fontSize: 13, marginTop: 8 }}>{error}</div>}
            <div style={{ display: "flex", gap: 8, marginTop: 14 }}>
              <button type="submit" style={{ ...S.btnPrimary, flex: 1 }} disabled={!name.trim() || busy}>
                Create & add
              </button>
              <button type="button" style={S.btn} onClick={() => setCreating(false)}>
                Back
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
