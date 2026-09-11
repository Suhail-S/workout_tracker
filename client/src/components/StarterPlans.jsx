import { useEffect, useState } from "react";
import { api } from "../api.js";
import { S, C } from "../theme.js";

const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const weekdayNames = (weekdays = []) =>
  [...weekdays].sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7)).map((n) => DAY_NAMES[n]).join("/");

/**
 * Bottom sheet listing the starter plans. Each can replace the whole routine or have its days
 * appended (e.g. adding a mobility day on top of the current plan).
 */
export default function StarterPlans({ onApply, onClose }) {
  const [templates, setTemplates] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    api.get("/api/routine/templates").then(setTemplates).catch((e) => setError(e.message));
  }, []);

  return (
    <div style={S.overlay} onClick={onClose}>
      <div style={S.sheet} onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Starter plans">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
          <div style={{ fontWeight: 800, fontSize: 17 }}>Starter plans</div>
          <button style={S.btnGhost} onClick={onClose}>
            Close
          </button>
        </div>
        <div style={{ fontSize: 12.5, color: C.muted, marginBottom: 10, lineHeight: 1.4 }}>
          <strong style={{ color: C.text }}>Replace</strong> swaps your whole routine for the plan.{" "}
          <strong style={{ color: C.text }}>Add days</strong> keeps what you have and appends the plan's days — handy for
          adding a mobility or CrossFit day. Nothing is saved until you press <strong style={{ color: C.text }}>Save changes</strong>.
        </div>
        {error && <div style={{ color: C.red, fontSize: 13 }}>{error}</div>}
        <div style={{ overflowY: "auto", flex: 1, minHeight: 0 }}>
          {(templates || [])
            .filter((t) => t.dayCount > 0)
            .map((t) => (
              <div key={t.key} style={{ borderTop: `1px solid ${C.border}`, padding: "10px 0" }}>
                <div style={{ display: "flex", justifyContent: "space-between", gap: 8, alignItems: "baseline" }}>
                  <span style={{ fontWeight: 700, fontSize: 14 }}>{t.name}</span>
                  <span style={{ fontSize: 11.5, color: C.muted, whiteSpace: "nowrap" }}>
                    {t.dayCount} day{t.dayCount === 1 ? "" : "s"} · {weekdayNames(t.weekdays)}
                  </span>
                </div>
                <div style={{ fontSize: 12, color: C.muted, marginTop: 3, lineHeight: 1.4 }}>{t.description}</div>
                <div style={{ fontSize: 11.5, color: C.dim, marginTop: 4 }}>{t.days.map((d) => d.label).join(" · ")}</div>
                <div style={{ display: "flex", gap: 6, marginTop: 8 }}>
                  <button style={{ ...S.btn, padding: "7px 12px", fontSize: 13 }} onClick={() => onApply(t, "append")}>
                    + Add days
                  </button>
                  <button
                    style={{ ...S.btnGhost, color: C.red }}
                    onClick={() => window.confirm(`Replace your whole routine with "${t.name}"? Past sessions are kept.`) && onApply(t, "replace")}
                  >
                    Replace routine
                  </button>
                </div>
              </div>
            ))}
          {templates === null && !error && <div style={{ ...S.eyebrow, padding: 20, textAlign: "center" }}>Loading…</div>}
        </div>
      </div>
    </div>
  );
}
