import { S, C, fmtKg, fmtDate } from "../theme.js";
import ExerciseDemo from "./ExerciseDemo.jsx";
import Suggestion from "./Suggestion.jsx";

/** How a set is logged for an exercise mode. */
export const MODE_INFO = {
  weight: { withWeight: true, col: "Reps", unit: "reps", inputMode: "numeric" },
  reps: { withWeight: false, col: "Reps", unit: "reps", inputMode: "numeric" },
  time_s: { withWeight: false, col: "Seconds", unit: "s", inputMode: "numeric" },
  time_min: { withWeight: false, col: "Minutes", unit: "min", inputMode: "decimal" },
};
export const modeInfo = (mode) => MODE_INFO[mode] || MODE_INFO.weight;

/** A set row counts as logged when everything the mode needs is filled in. */
export const isFilled = (mode, s) => !!s && s.r !== "" && (modeInfo(mode).withWeight ? s.w !== "" : true);

const fmtLast = (mode, sets) => {
  const info = modeInfo(mode);
  if (info.withWeight) return sets.map((s) => `${fmtKg(s.w ?? 0)}kg×${s.r ?? 0}`).join("  ");
  const vals = sets.map((s) => `${s.r ?? 0}${info.unit === "reps" ? "" : info.unit}`).join("  ");
  return info.unit === "reps" ? `${vals} reps` : vals;
};

export default function ExerciseCard({ exercise, planned, rows, ctx, onChange, onBlur, onAddSet, justLogged }) {
  const mode = exercise.mode || "weight";
  const info = modeInfo(mode);
  const last = ctx?.last;
  const lastSets = last ? last.sets.filter((s) => s.w != null || s.r != null) : [];
  const todayMaxW = info.withWeight ? rows.reduce((m, s) => (s.w !== "" && Number(s.w) > m ? Number(s.w) : m), 0) || null : null;
  const formQuery = "how to " + exercise.name.replace(/\s*\(.*?\)/g, "") + " proper form";
  const doneCount = rows.slice(0, planned.sets).filter((s) => isFilled(mode, s)).length;
  const complete = doneCount >= planned.sets;
  const rowStyle = info.withWeight ? S.setRow : { ...S.setRow, gridTemplateColumns: "44px 1fr" };

  const onKey = (e) => {
    if (e.key === "Enter") e.target.blur();
  };

  return (
    <div style={{ ...S.card, borderColor: complete ? C.accentBorder : C.border }}>
      <ExerciseDemo iconKey={exercise.icon} />
      <div style={{ marginTop: 10 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 8 }}>
          <div style={S.exName}>{exercise.name}</div>
          <div style={{ fontSize: 11.5, color: complete ? C.accent : C.dim, fontWeight: 700, whiteSpace: "nowrap" }}>
            {complete ? "✓ done" : `${doneCount}/${planned.sets}`}
          </div>
        </div>
        <div style={S.target}>
          Target {planned.target || "—"}
          {!info.withWeight && (
            <span style={{ color: C.dim }}> · {mode === "reps" ? "bodyweight" : "timed"}</span>
          )}
          {" · "}
          <a
            href={`https://www.youtube.com/results?search_query=${encodeURIComponent(formQuery)}`}
            target="_blank"
            rel="noopener noreferrer"
            style={{ color: C.orange, textDecoration: "none", fontWeight: 600 }}
          >
            ▶ Watch form
          </a>
        </div>
        {lastSets.length > 0 && (
          <div style={S.last}>
            Last ({fmtDate(last.date, { day: "numeric", month: "short" })}): {fmtLast(mode, lastSets)}
          </div>
        )}
        <Suggestion suggestion={ctx?.suggestion} todayMaxW={todayMaxW} />
      </div>

      <div style={{ ...rowStyle, marginTop: 12 }}>
        <div />
        {info.withWeight && <div style={S.setLabel}>Weight (kg)</div>}
        <div style={S.setLabel}>{info.col}</div>
      </div>
      {rows.map((s, i) => (
        <div
          key={i}
          style={rowStyle}
          className={(isFilled(mode, s) ? "logged-row " : "") + (justLogged === i ? "just-logged" : "")}
        >
          <div style={{ ...S.setLabel, fontSize: 12 }}>Set {i + 1}</div>
          {info.withWeight && (
            <input
              style={S.input}
              inputMode="decimal"
              placeholder="—"
              aria-label={`${exercise.name} set ${i + 1} weight`}
              value={s.w}
              onChange={(e) => onChange(i, "w", e.target.value)}
              onBlur={() => onBlur(i)}
              onKeyDown={onKey}
            />
          )}
          <input
            style={S.input}
            inputMode={info.inputMode}
            placeholder={info.unit === "reps" ? "—" : `— ${info.unit}`}
            aria-label={`${exercise.name} set ${i + 1} ${info.col.toLowerCase()}`}
            value={s.r}
            onChange={(e) => onChange(i, "r", e.target.value)}
            onBlur={() => onBlur(i)}
            onKeyDown={onKey}
          />
        </div>
      ))}
      <button style={S.addSet} onClick={onAddSet}>
        + Add set
      </button>
    </div>
  );
}
