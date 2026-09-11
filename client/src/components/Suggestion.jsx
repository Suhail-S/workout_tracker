import { C, fmtKg } from "../theme.js";

/**
 * Progression banner for one exercise.
 * suggestion: null | { kind: "increase" | "push-reps", fromKg, toKg, message }
 * todayMaxW: heaviest weight logged today for this exercise (number or null)
 */
export default function Suggestion({ suggestion, todayMaxW }) {
  if (!suggestion) return null;
  const beat = suggestion.fromKg > 0 && todayMaxW != null && todayMaxW > suggestion.fromKg;

  if (beat) {
    return (
      <div
        style={{
          marginTop: 10,
          padding: "8px 10px",
          borderRadius: 9,
          background: C.accentBg,
          border: `1px solid ${C.accentBorder}`,
          color: C.accent,
          fontSize: 12.5,
          fontWeight: 700,
          display: "flex",
          gap: 8,
          alignItems: "center",
        }}
      >
        <span style={{ fontSize: 15 }}>✓</span>
        <span>
          New weight — {fmtKg(todayMaxW)} kg (was {fmtKg(suggestion.fromKg)} kg). Nice.
        </span>
      </div>
    );
  }

  const increase = suggestion.kind === "increase";
  return (
    <div
      style={{
        marginTop: 10,
        padding: "8px 10px",
        borderRadius: 9,
        background: C.orangeBg,
        border: `1px solid ${C.accentBorder}`,
        color: C.orange,
        fontSize: 12.5,
        display: "flex",
        gap: 8,
        alignItems: "flex-start",
        lineHeight: 1.35,
      }}
    >
      <span style={{ fontSize: 15, lineHeight: 1.1 }}>{increase ? "↑" : "→"}</span>
      <span>
        <strong>{increase ? `Try ${fmtKg(suggestion.toKg)} kg` : "Push the reps"}</strong>
        <span style={{ color: C.accentText }}> · {suggestion.message}</span>
      </span>
    </div>
  );
}
