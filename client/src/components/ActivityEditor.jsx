import { useEffect, useState } from "react";
import { api } from "../api.js";
import { S, C, fmtDate, fmtInt } from "../theme.js";

const FIELDS = [
  { key: "steps", label: "Steps", inputMode: "numeric", re: /^\d{0,6}$/ },
  { key: "minutes", label: "Minutes", inputMode: "numeric", re: /^\d{0,4}$/ },
  { key: "distanceKm", label: "km", inputMode: "decimal", re: /^\d{0,3}([.,]\d{0,2})?$/ },
  { key: "speedKmh", label: "km/h", inputMode: "decimal", re: /^\d{0,2}([.,]\d{0,1})?$/ },
  { key: "calories", label: "kcal", inputMode: "numeric", re: /^\d{0,5}$/ },
];
const toStr = (v) => (v == null ? "" : String(v));
const empty = { steps: "", minutes: "", distanceKm: "", speedKmh: "", calories: "", kind: "walk" };

/** Bottom sheet to fix (or add) one day's steps / walk / run. Explicit Save; server validation shown inline. */
export default function ActivityEditor({ user, date, onClose, onChanged }) {
  const [form, setForm] = useState(null);
  const [existed, setExisted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    let alive = true;
    api
      .get(`/api/users/${user.id}/activity?from=${date}&to=${date}`)
      .then((list) => {
        if (!alive) return;
        const a = list[0];
        setExisted(!!a);
        setForm(a ? { steps: toStr(a.steps), minutes: toStr(a.minutes), distanceKm: toStr(a.distanceKm), speedKmh: toStr(a.speedKmh), calories: toStr(a.calories), kind: a.kind || "walk" } : { ...empty });
      })
      .catch((e) => alive && setError(e.message));
    return () => {
      alive = false;
    };
  }, [user.id, date]);

  const update = (key, value) => {
    const f = FIELDS.find((x) => x.key === key);
    if (value !== "" && !f.re.test(value)) return;
    setForm((p) => ({ ...p, [key]: value }));
  };
  const body = (f) => ({
    steps: f.steps === "" ? null : Number(f.steps),
    minutes: f.minutes === "" ? null : Number(f.minutes),
    distanceKm: f.distanceKm === "" ? null : Number(f.distanceKm.replace(",", ".")),
    speedKmh: f.speedKmh === "" ? null : Number(f.speedKmh.replace(",", ".")),
    calories: f.calories === "" ? null : Number(f.calories),
    kind: f.kind,
  });
  const save = async (clear = false) => {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      await api.put(`/api/users/${user.id}/activity/${date}`, clear ? { steps: null, minutes: null, distanceKm: null, speedKmh: null, calories: null } : body(form));
      onChanged?.();
      onClose();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };
  const steps = Number(form?.steps) || 0;

  return (
    <div style={S.overlay} onClick={onClose}>
      <div style={S.sheet} onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Edit activity">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
          <div>
            <div style={{ fontWeight: 800, fontSize: 17 }}>{existed ? "Edit" : "Add"} steps / run</div>
            <div style={{ fontSize: 12.5, color: C.muted }}>{fmtDate(date, { weekday: "long", day: "numeric", month: "short" })}</div>
          </div>
          <button style={S.btnGhost} onClick={onClose}>
            Cancel
          </button>
        </div>
        {!form && !error && <div style={{ color: C.muted, fontSize: 13 }}>Loading…</div>}
        {form && (
          <>
            <div style={{ display: "flex", gap: 4, marginBottom: 10 }}>
              {["walk", "run"].map((k) => (
                <button key={k} onClick={() => setForm({ ...form, kind: k })} aria-pressed={form.kind === k} style={{ ...S.toggle(form.kind === k), padding: "6px 12px", fontSize: 12.5 }}>
                  {k === "walk" ? "🚶 Walk" : "🏃 Run"}
                </button>
              ))}
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 6 }}>
              {FIELDS.map((f) => (
                <label key={f.key} style={{ display: "block" }}>
                  <div style={{ ...S.setLabel, marginBottom: 3 }}>{f.label}</div>
                  <input style={{ ...S.input, padding: "8px 8px", fontSize: 15 }} inputMode={f.inputMode} placeholder="—" aria-label={`${f.label} for ${date}`} value={form[f.key]} onChange={(e) => update(f.key, e.target.value)} />
                </label>
              ))}
            </div>
            {steps > 40000 && (
              <div role="alert" style={{ fontSize: 12.5, color: C.red, marginTop: 8, fontWeight: 700 }}>
                ⚠ {fmtInt(steps)} steps — over 40,000. Check for an extra digit.
              </div>
            )}
            {error && <div style={{ color: C.red, fontSize: 12.5, marginTop: 8 }}>{error}</div>}
            <div style={{ display: "flex", gap: 8, marginTop: 14 }}>
              <button style={{ ...S.btnPrimary, flex: 1 }} onClick={() => save(false)} disabled={busy}>
                {busy ? "Saving…" : "Save"}
              </button>
              {existed && (
                <button style={{ ...S.btn, color: C.red }} onClick={() => save(true)} disabled={busy}>
                  Clear day
                </button>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
