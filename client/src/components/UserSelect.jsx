import { useEffect, useState } from "react";
import { api, todayKey } from "../api.js";
import { S, C, fmtDate, fmtInt, PROFILE_COLORS, PROFILE_EMOJI } from "../theme.js";

const EMOJI = PROFILE_EMOJI;
const COLORS = PROFILE_COLORS;
const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const weekdayNames = (weekdays = []) =>
  [...weekdays].sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7)).map((n) => DAY_NAMES[n]).join("/");

const initial = (name) => (name || "?").trim().slice(0, 1).toUpperCase();

export default function UserSelect({ onOpen, lastUserId }) {
  const [people, setPeople] = useState(null);
  const [error, setError] = useState(null);
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState("");
  const [emoji, setEmoji] = useState(EMOJI[0]);
  const [color, setColor] = useState(COLORS[0]);
  const [templates, setTemplates] = useState([]);
  const [template, setTemplate] = useState("split5");
  const [busy, setBusy] = useState(false);

  const load = async () => {
    try {
      setPeople(await api.get(`/api/stats/family?date=${todayKey()}`));
      setError(null);
    } catch (e) {
      setError(e.message);
    }
  };
  useEffect(() => {
    load();
    api.get("/api/routine/templates").then(setTemplates).catch(() => {});
  }, []);

  const create = async (e) => {
    e.preventDefault();
    if (!name.trim() || busy) return;
    setBusy(true);
    try {
      const u = await api.post("/api/users", { name: name.trim(), emoji, color, today: todayKey(), template });
      setName("");
      setAdding(false);
      await load();
      onOpen(u);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const openById = async (id) => {
    try {
      onOpen(await api.get(`/api/users/${id}`));
    } catch (err) {
      setError(err.message);
    }
  };

  const today = todayKey();

  return (
    <div style={{ ...S.app, paddingBottom: 40 }}>
      <div style={S.eyebrow}>Home Gym Log</div>
      <div style={S.h1}>Who's training?</div>
      <div style={{ color: C.muted, fontSize: 13 }}>
        {new Date().toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long" })}
      </div>

      {error && (
        <div style={{ ...S.card, marginTop: 16, color: C.red, fontSize: 13 }}>
          Can't reach the server: {error}
        </div>
      )}

      {people === null && !error && <div style={{ ...S.eyebrow, marginTop: 60, textAlign: "center" }}>Loading…</div>}

      {people && (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: 12, marginTop: 20 }}>
          {people.map((p) => {
            const isLast = p.id === lastUserId;
            return (
              <button
                key={p.id}
                onClick={() => openById(p.id)}
                style={{
                  ...S.card,
                  marginBottom: 0,
                  textAlign: "left",
                  padding: 14,
                  borderColor: isLast ? p.color : C.border,
                  color: C.text,
                  display: "flex",
                  flexDirection: "column",
                  gap: 8,
                }}
              >
                <div
                  style={{
                    width: 46,
                    height: 46,
                    borderRadius: 14,
                    background: p.color,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: 24,
                  }}
                  aria-hidden
                >
                  {p.emoji || initial(p.name)}
                </div>
                <div style={{ fontWeight: 800, fontSize: 17, letterSpacing: "-0.01em" }}>{p.name}</div>
                <div style={{ fontSize: 12, color: C.muted, lineHeight: 1.45 }}>
                  {p.last ? (
                    <>
                      Last: {p.last.date === today ? "today" : fmtDate(p.last.date)}
                      {p.last.dayLabel ? ` · ${p.last.dayLabel}` : ""}
                    </>
                  ) : (
                    "No sessions yet"
                  )}
                  <br />
                  This week: <span style={{ color: p.weekCount ? p.color : C.muted, fontWeight: 700 }}>{p.weekCount}</span>
                  {" · "}Total: <span style={{ color: p.totalSessions ? p.color : C.muted, fontWeight: 700 }}>{p.totalSessions}</span>
                  {p.activityToday && (
                    <>
                      <br />
                      Steps today:{" "}
                      <span style={{ color: p.activityToday.steps != null && p.activityToday.steps >= p.activityToday.target ? p.color : C.text, fontWeight: 700 }}>
                        {p.activityToday.steps != null ? fmtInt(p.activityToday.steps) : "—"}
                      </span>
                      {" / "}{fmtInt(p.activityToday.target)}
                    </>
                  )}
                </div>
                <div style={{ display: "flex", gap: 4, marginTop: 4 }} aria-label="last 7 days">
                  {p.last7.map((d) => {
                    const letter = "SMTWTFS"[new Date(d.date + "T12:00:00").getDay()];
                    const isToday = d.date === today;
                    const done = d.trained || d.stepsHit; // workout, or step target hit
                    const what = [d.trained && "workout", d.stepsHit && (d.kind === "run" ? "run target hit" : "steps target hit")].filter(Boolean).join(" · ");
                    return (
                      <span
                        key={d.date}
                        title={fmtDate(d.date) + (what ? " · " + what : "")}
                        style={{
                          width: 18,
                          height: 18,
                          borderRadius: 5,
                          display: "inline-flex",
                          alignItems: "center",
                          justifyContent: "center",
                          fontSize: 9.5,
                          fontWeight: 800,
                          background: done ? p.color : C.bg,
                          color: done ? C.bg : isToday ? C.text : C.dim,
                          border: `1px solid ${done ? p.color : C.border}`,
                          boxShadow: isToday ? `0 0 0 2px ${C.bg}, 0 0 0 4px ${C.text}` : "none",
                        }}
                      >
                        {letter}
                      </span>
                    );
                  })}
                </div>
              </button>
            );
          })}

          {!adding && (
            <button
              onClick={() => setAdding(true)}
              style={{
                ...S.card,
                marginBottom: 0,
                borderStyle: "dashed",
                color: C.muted,
                fontWeight: 700,
                fontSize: 14,
                minHeight: 120,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                flexDirection: "column",
                gap: 6,
              }}
            >
              <span style={{ fontSize: 26 }}>+</span>
              Add person
            </button>
          )}
        </div>
      )}

      <div style={{ position: "fixed", bottom: 8, left: 0, right: 0, textAlign: "center", fontSize: 10.5, color: C.dim, pointerEvents: "none" }}>version {__APP_VERSION__}</div>

      {adding && (
        <form onSubmit={create} style={{ ...S.card, marginTop: 12 }}>
          <div style={{ ...S.eyebrow, marginBottom: 8 }}>New profile</div>
          <input autoFocus style={S.textInput} placeholder="Name" value={name} maxLength={40} onChange={(e) => setName(e.target.value)} />
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 12 }}>
            {EMOJI.map((e) => (
              <button
                type="button"
                key={e}
                onClick={() => setEmoji(e)}
                aria-pressed={emoji === e}
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: 10,
                  fontSize: 20,
                  background: emoji === e ? C.accentBg : C.bg,
                  border: `1px solid ${emoji === e ? C.accent : C.border}`,
                }}
              >
                {e}
              </button>
            ))}
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 12 }}>
            {COLORS.map((c) => (
              <button
                type="button"
                key={c}
                onClick={() => setColor(c)}
                aria-label={`colour ${c}`}
                aria-pressed={color === c}
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: 16,
                  background: c,
                  border: `3px solid ${color === c ? C.text : "transparent"}`,
                }}
              />
            ))}
          </div>

          <div style={{ ...S.eyebrow, margin: "18px 0 4px" }}>Starting plan</div>
          <div style={{ fontSize: 12.5, color: C.muted, lineHeight: 1.45, marginBottom: 8 }}>
            Don't know what to set up? Keep the recommended plan — it's a complete, beginner-friendly week and you can
            change any of it later under <strong style={{ color: C.text }}>Routine</strong>.
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            {(templates.length ? templates : [{ key: "split5", name: "Recommended · 5-day split", description: "", weekdays: [1, 2, 3, 4], dayCount: 5 }]).map((t) => {
              const on = template === t.key;
              return (
                <button
                  type="button"
                  key={t.key}
                  onClick={() => setTemplate(t.key)}
                  aria-pressed={on}
                  style={{
                    textAlign: "left",
                    padding: "10px 12px",
                    borderRadius: 10,
                    border: `1px solid ${on ? C.orange : C.border}`,
                    background: on ? C.orangeBg : C.bg,
                    color: C.text,
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", gap: 8, alignItems: "baseline" }}>
                    <span style={{ fontWeight: 700, fontSize: 14, color: on ? C.orange : C.text }}>{t.name}</span>
                    {t.dayCount > 0 && (
                      <span style={{ fontSize: 11.5, color: C.muted, whiteSpace: "nowrap" }}>
                        {t.dayCount} day{t.dayCount === 1 ? "" : "s"} · {weekdayNames(t.weekdays)}
                      </span>
                    )}
                  </div>
                  {t.description && <div style={{ fontSize: 12, color: C.muted, marginTop: 3, lineHeight: 1.4 }}>{t.description}</div>}
                </button>
              );
            })}
          </div>

          <div style={{ display: "flex", gap: 8, marginTop: 14 }}>
            <button type="submit" style={{ ...S.btnPrimary, flex: 1 }} disabled={!name.trim() || busy}>
              Create & start
            </button>
            <button type="button" style={S.btn} onClick={() => setAdding(false)}>
              Cancel
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
