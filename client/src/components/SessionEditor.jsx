import { useEffect, useRef, useState } from "react";
import { api } from "../api.js";
import { S, C, MONO, fmtDate } from "../theme.js";
import { modeInfo } from "./ExerciseCard.jsx";

const emptyRow = () => ({ w: "", r: "" });
const toStr = (v) => (v == null ? "" : String(v));

/**
 * Bottom sheet to fix a past session: every exercise of that day with its sets, editable in place.
 * Saves each set as you type (same route the Workout screen uses); cleared sets are removed.
 */
export default function SessionEditor({ user, summary, routine, libById, onClose, onChanged }) {
  const [session, setSession] = useState(null);
  const [entries, setEntries] = useState({}); // exId -> [{w,r}]
  const [state, setState] = useState("idle");
  const [error, setError] = useState(null);
  const [confirm, setConfirm] = useState(false);
  const timers = useRef(new Map());
  const entriesRef = useRef(entries);
  entriesRef.current = entries;
  const changed = useRef(false);

  useEffect(() => {
    let alive = true;
    api
      .get(`/api/users/${user.id}/sessions/${summary.date}`)
      .then((list) => {
        if (!alive) return;
        const s = list.find((x) => x.id === summary.id);
        if (!s) return setError("This session no longer exists.");
        setSession(s);
        setEntries(Object.fromEntries(Object.entries(s.sets).map(([k, rows]) => [k, rows.map((r) => ({ w: toStr(r.w), r: toStr(r.r) }))])));
      })
      .catch((e) => alive && setError(e.message));
    return () => {
      alive = false;
    };
  }, [user.id, summary.id, summary.date]);

  const day = routine?.days.find((d) => d.id === session?.routineDayId);
  // exercises of the routine day (current order) first, then anything logged that isn't in the day any more
  const planned = day ? day.exercises : [];
  const extra = Object.keys(entries).filter((id) => !planned.some((pe) => pe.exerciseId === id)).map((id) => ({ exerciseId: id, sets: 0 }));
  const list = [...planned, ...extra];

  const rowsFor = (pe, from = entries) => {
    const rows = from[pe.exerciseId] || [];
    const n = Math.max(rows.length, pe.sets || 0);
    return [...rows, ...Array.from({ length: n - rows.length }, emptyRow)];
  };

  const flush = async (exId, idx) => {
    const row = entriesRef.current[exId]?.[idx] || emptyRow();
    try {
      await api.put(`/api/sessions/${session.id}/sets/${exId}/${idx}`, {
        weight: row.w === "" ? null : Number(row.w),
        reps: row.r === "" ? null : Number(row.r),
      });
      changed.current = true;
      if (timers.current.size === 0) {
        setState("saved");
        setTimeout(() => setState((s) => (s === "saved" ? "idle" : s)), 1500);
      }
    } catch (e) {
      setState("error");
      setError(e.message);
    }
  };
  const update = (pe, idx, field, value) => {
    if (value !== "" && !/^\d{0,4}([.,]\d{0,2})?$/.test(value)) return;
    value = value.replace(",", ".");
    setEntries((prev) => {
      const rows = [...rowsFor(pe, prev)]; // always build on the latest state (two updates may land in one tick)
      while (rows.length <= idx) rows.push(emptyRow());
      rows[idx] = { ...rows[idx], [field]: value };
      return { ...prev, [pe.exerciseId]: rows };
    });
    const key = `${pe.exerciseId}:${idx}`;
    clearTimeout(timers.current.get(key));
    setState("saving");
    timers.current.set(
      key,
      setTimeout(() => {
        timers.current.delete(key);
        flush(pe.exerciseId, idx);
      }, 400)
    );
  };
  const addSet = (pe) => setEntries((prev) => ({ ...prev, [pe.exerciseId]: [...rowsFor(pe, prev), emptyRow()] }));
  const clearSet = (pe, idx) => {
    update(pe, idx, "w", "");
    update(pe, idx, "r", "");
  };

  const close = () => {
    // flush anything still pending, then tell the parent to refresh if something changed
    for (const [key, t] of timers.current) {
      clearTimeout(t);
      const [exId, idx] = key.split(":");
      flush(exId, Number(idx));
    }
    timers.current.clear();
    setTimeout(() => changed.current && onChanged?.(), 300);
    onClose();
  };
  const deleteSession = async () => {
    try {
      await api.del(`/api/sessions/${session.id}`);
      changed.current = true;
      close();
    } catch (e) {
      setError(e.message);
    }
  };

  return (
    <div style={S.overlay} onClick={close}>
      <div style={S.sheet} onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Edit session">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
          <div>
            <div style={{ fontWeight: 800, fontSize: 17 }}>Edit session</div>
            <div style={{ fontSize: 12.5, color: C.muted }}>
              {fmtDate(summary.date)} · {summary.dayLabel}
            </div>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <span style={{ fontSize: 11.5, color: state === "error" ? C.red : C.accent, minWidth: 48, textAlign: "right" }}>
              {state === "saving" ? "Saving…" : state === "saved" ? "Saved ✓" : state === "error" ? "Error" : ""}
            </span>
            <button style={S.btnGhost} onClick={close}>
              Done
            </button>
          </div>
        </div>
        {error && <div style={{ color: C.red, fontSize: 12.5, marginBottom: 6 }}>{error}</div>}

        <div style={{ overflowY: "auto", flex: 1, minHeight: 0 }}>
          {!session && !error && <div style={{ color: C.muted, fontSize: 13, padding: "12px 0" }}>Loading…</div>}
          {session && list.length === 0 && <div style={{ color: C.muted, fontSize: 13, padding: "12px 0" }}>Nothing logged in this session.</div>}
          {session &&
            list.map((pe) => {
              const ex = libById[pe.exerciseId] || { name: pe.exerciseId, mode: "weight" };
              const info = modeInfo(ex.mode || "weight");
              const rows = rowsFor(pe);
              const grid = info.withWeight ? "40px 1fr 1fr 30px" : "40px 1fr 30px";
              return (
                <div key={pe.exerciseId} style={{ borderTop: `1px solid ${C.border}`, padding: "10px 0" }}>
                  <div style={{ fontWeight: 700, fontSize: 14 }}>
                    {ex.name}
                    {!planned.some((p) => p.exerciseId === pe.exerciseId) && <span style={S.chip}>not in this day any more</span>}
                  </div>
                  <div style={{ display: "grid", gridTemplateColumns: grid, gap: 6, marginTop: 6 }}>
                    <div />
                    {info.withWeight && <div style={S.setLabel}>kg</div>}
                    <div style={S.setLabel}>{info.col}</div>
                    <div />
                  </div>
                  {rows.map((r, i) => (
                    <div key={i} style={{ display: "grid", gridTemplateColumns: grid, gap: 6, alignItems: "center", marginTop: 6 }}>
                      <div style={{ ...S.setLabel, fontSize: 11 }}>Set {i + 1}</div>
                      {info.withWeight && (
                        <input style={{ ...S.input, padding: "7px 8px", fontSize: 15 }} inputMode="decimal" placeholder="—" aria-label={`${ex.name} set ${i + 1} weight`} value={r.w} onChange={(e) => update(pe, i, "w", e.target.value)} />
                      )}
                      <input style={{ ...S.input, padding: "7px 8px", fontSize: 15 }} inputMode={info.inputMode} placeholder="—" aria-label={`${ex.name} set ${i + 1} ${info.col.toLowerCase()}`} value={r.r} onChange={(e) => update(pe, i, "r", e.target.value)} />
                      <button style={{ ...S.iconBtn, width: 30, height: 30, color: C.red }} onClick={() => clearSet(pe, i)} aria-label={`Clear ${ex.name} set ${i + 1}`} disabled={r.w === "" && r.r === ""}>
                        ✕
                      </button>
                    </div>
                  ))}
                  <button style={{ ...S.addSet, marginTop: 8, padding: "5px 10px" }} onClick={() => addSet(pe)}>
                    + Add set
                  </button>
                </div>
              );
            })}
        </div>

        {session && (
          <div style={{ borderTop: `1px solid ${C.border}`, paddingTop: 10, marginTop: 6 }}>
            {!confirm ? (
              <button style={{ ...S.btnGhost, color: C.red }} onClick={() => setConfirm(true)}>
                Delete this whole session…
              </button>
            ) : (
              <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                <span style={{ fontSize: 12.5 }}>Remove every set from {fmtDate(summary.date)}?</span>
                <button style={{ ...S.btn, background: C.red, borderColor: C.red, color: "#fff", padding: "8px 12px" }} onClick={deleteSession}>
                  Yes, delete
                </button>
                <button style={{ ...S.btn, padding: "8px 12px" }} onClick={() => setConfirm(false)}>
                  Cancel
                </button>
              </div>
            )}
          </div>
        )}
        <div style={{ fontSize: 11, color: C.dim, marginTop: 8, fontFamily: MONO }}>session #{summary.id}</div>
      </div>
    </div>
  );
}
