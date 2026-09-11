import { useEffect, useState } from "react";
import { api, isoDate } from "../api.js";
import { S, C, MONO, fmtKg, fmtDate } from "../theme.js";
import { mondayOf } from "../schedule.js";
import { sounds } from "../sounds.js";

/**
 * Weekly weigh-in. Shown at the top of the workout screen when the person has weigh-ins enabled
 * and hasn't logged one this week (Mon–Sun). Collapses to a one-liner once logged.
 */
export default function WeighInCard({ user, today }) {
  const enabled = user.settings.weighIn?.enabled !== false;
  const weekStart = isoDate(mondayOf(new Date(today + "T12:00:00")));
  const skipKey = `gym-log:weighin-skip:${user.id}:${weekStart}`;
  const [list, setList] = useState(null);
  const [value, setValue] = useState("");
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [skipped, setSkipped] = useState(() => {
    try {
      return localStorage.getItem(skipKey) === "1";
    } catch {
      return false;
    }
  });

  useEffect(() => {
    if (!enabled) return;
    let alive = true;
    api
      .get(`/api/users/${user.id}/weight?limit=8`)
      .then((l) => alive && setList(l))
      .catch(() => alive && setList([]));
    return () => {
      alive = false;
    };
  }, [user.id, enabled]);

  if (!enabled || list === null) return null;

  const thisWeek = list.find((w) => w.date >= weekStart && w.date <= today) || null;
  const previous = list.find((w) => w.date < weekStart) || null;
  const goal = user.settings.goalWeightKg;

  const save = async (e) => {
    e?.preventDefault();
    const kg = Number(value.replace(",", "."));
    if (!Number.isFinite(kg) || kg <= 0 || busy) return;
    setBusy(true);
    try {
      const saved = await api.put(`/api/users/${user.id}/weight/${today}`, { weightKg: kg });
      setList((l) => [saved, ...l.filter((w) => w.date !== today)].sort((a, b) => (a.date < b.date ? 1 : -1)));
      setEditing(false);
      setValue("");
      sounds.setLogged();
    } catch {
      /* keep form open */
    } finally {
      setBusy(false);
    }
  };

  const skip = () => {
    setSkipped(true);
    try {
      localStorage.setItem(skipKey, "1");
    } catch {
      /* ignore */
    }
  };

  const delta = thisWeek && previous ? Math.round((thisWeek.kg - previous.kg) * 10) / 10 : null;
  const toGoal = thisWeek && goal ? Math.round((thisWeek.kg - goal) * 10) / 10 : null;

  if (thisWeek && !editing) {
    return (
      <div style={{ ...S.card, padding: "10px 14px", display: "flex", alignItems: "center", gap: 10 }}>
        <span style={{ fontSize: 18 }}>⚖️</span>
        <div style={{ flex: 1, fontSize: 13, lineHeight: 1.4 }}>
          <span style={{ fontFamily: MONO, fontWeight: 700 }}>{fmtKg(thisWeek.kg)} kg</span>
          <span style={{ color: C.muted }}> this week</span>
          {delta !== null && (
            <span style={{ color: delta === 0 ? C.muted : delta < 0 ? C.accent : C.accentText, fontFamily: MONO }}>
              {" "}
              {delta > 0 ? "+" : ""}
              {delta} vs last
            </span>
          )}
          {toGoal !== null && (
            <span style={{ color: C.muted }}>
              {" · "}
              {Math.abs(toGoal) <= 0.2 ? "at goal 🎯" : `${fmtKg(Math.abs(toGoal))} kg to goal`}
            </span>
          )}
        </div>
        <button style={S.btnGhost} onClick={() => { setEditing(true); setValue(String(thisWeek.kg)); }}>
          Edit
        </button>
      </div>
    );
  }

  if (skipped && !editing) {
    return (
      <div style={{ fontSize: 12, color: C.dim, margin: "-4px 0 10px", textAlign: "right" }}>
        Weigh-in skipped this week ·{" "}
        <button onClick={() => setEditing(true)} style={{ background: "none", border: "none", color: C.accentText, fontSize: 12, padding: 0 }}>
          log it anyway
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={save} style={{ ...S.card, borderColor: C.accentBorder }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 8 }}>
        <div style={{ fontWeight: 800, fontSize: 15 }}>⚖️ Weekly weigh-in</div>
        {previous && (
          <div style={{ fontSize: 12, color: C.muted }}>
            Last: <span style={{ fontFamily: MONO }}>{fmtKg(previous.kg)} kg</span> ({fmtDate(previous.date, { day: "numeric", month: "short" })})
          </div>
        )}
      </div>
      <div style={{ fontSize: 12.5, color: C.muted, marginTop: 4 }}>
        New week — what's your weight this morning?{goal ? ` Goal: ${fmtKg(goal)} kg.` : ""}
      </div>
      <div style={{ display: "flex", gap: 8, marginTop: 10, alignItems: "center" }}>
        <input
          style={{ ...S.input, flex: 1, minWidth: 0, padding: "8px 10px" }}
          inputMode="decimal"
          placeholder={previous ? String(previous.kg) : "kg"}
          aria-label="Body weight in kg"
          value={value}
          onChange={(e) => /^\d{0,3}([.,]\d{0,1})?$/.test(e.target.value) && setValue(e.target.value)}
          autoFocus={editing}
        />
        <span style={{ color: C.muted, fontSize: 13 }}>kg</span>
        <button type="submit" style={{ ...S.btnPrimary, padding: "8px 14px", fontSize: 14 }} disabled={!value || busy}>
          Save
        </button>
        {!editing && (
          <button type="button" style={S.btnGhost} onClick={skip}>
            Skip
          </button>
        )}
        {editing && (
          <button type="button" style={S.btnGhost} onClick={() => setEditing(false)}>
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}
