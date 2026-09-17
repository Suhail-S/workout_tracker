import { useEffect, useMemo, useState } from "react";
import { api, todayKey } from "../api.js";
import { S, C, MONO, fmtDate, fmtKg, fmtInt } from "../theme.js";
import SessionEditor from "./SessionEditor.jsx";
import ActivityEditor from "./ActivityEditor.jsx";

const daysAgoKey = (n) => {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

export default function Stats({ user, routine, libById = {} }) {
  const [data, setData] = useState(null);
  const [activityDays, setActivityDays] = useState([]);
  const [error, setError] = useState(null);
  const [exId, setExId] = useState("");
  const [reload, setReload] = useState(0);
  const [editSession, setEditSession] = useState(null); // recent-session summary
  const [editDate, setEditDate] = useState(null); // activity date
  const [pickDate, setPickDate] = useState("");

  useEffect(() => {
    let alive = true;
    api
      .get(`/api/users/${user.id}/stats?date=${todayKey()}`)
      .then((d) => {
        if (!alive) return;
        setData(d);
        setExId((cur) => cur || d.exercises[0]?.id || "");
      })
      .catch((e) => alive && setError(e.message));
    api
      .get(`/api/users/${user.id}/activity?from=${daysAgoKey(30)}&to=${todayKey()}`)
      .then((list) => alive && setActivityDays([...list].reverse()))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [user.id, reload]);
  const refresh = () => setReload((n) => n + 1);

  const ex = useMemo(() => data?.exercises.find((e) => e.id === exId), [data, exId]);

  if (error) return <div style={S.app}><div style={{ ...S.card, color: C.red }}>{error}</div></div>;
  if (!data) return <div style={S.app}><div style={{ ...S.eyebrow, marginTop: 80, textAlign: "center" }}>Loading stats…</div></div>;

  const weekTarget = Math.max(1, (user.settings.schedule?.weekdays || []).length);
  const maxWeek = Math.max(weekTarget, ...data.weeks.map((w) => w.count));
  const thisWeek = data.weeks[data.weeks.length - 1]?.count || 0;
  const wt = data.weight || {};
  const act = data.activity || {};
  // one timeline: gym sessions + activity days, newest first (a day with both shows two rows)
  const recentRows = [
    ...data.recent.map((h) => ({ ...h, kind: "session" })),
    ...(act.enabled ? activityDays.map((a) => ({ ...a, kind: a.kind === "run" ? "run" : "walk" })) : []),
  ]
    .sort((a, b) => (a.date === b.date ? (a.kind === "session" ? -1 : 1) : a.date < b.date ? 1 : -1))
    .slice(0, 16);
  const pace = (k) => (k && k.km > 0 && k.minutes > 0 ? `${Math.floor(k.minutes / k.km)}:${String(Math.round(((k.minutes / k.km) % 1) * 60)).padStart(2, "0")} min/km` : null);

  return (
    <div style={S.app}>
      <div style={S.eyebrow}>Stats</div>
      <div style={S.h1}>
        {user.emoji} {user.name}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginTop: 18 }}>
        <Tile label="Sessions this week" value={`${thisWeek}/${weekTarget}`} accent={thisWeek >= weekTarget} />
        <Tile label="Week streak" value={data.streakWeeks} accent={data.streakWeeks > 0} suffix={data.streakWeeks === 1 ? " wk" : " wks"} />
        <Tile label="Sets logged" value={data.totalSets} />
        <Tile label="Session streak" value={data.sessionStreak?.current ?? 0} accent={(data.sessionStreak?.current ?? 0) > 0} suffix={` · best ${data.sessionStreak?.best ?? 0}`} />
      </div>

      <div style={S.h2}>Last 12 weeks</div>
      <div style={{ ...S.card }}>
        <WeekBars weeks={data.weeks} max={maxWeek} target={weekTarget} color={user.color} />
        <div style={{ fontSize: 11.5, color: C.dim, marginTop: 6 }}>
          Sessions per week · dotted line = your {weekTarget} scheduled day{weekTarget === 1 ? "" : "s"}
        </div>
      </div>

      {/* ---- Steps & cardio ---- */}
      <div style={S.h2}>Steps & cardio</div>
      {!act.enabled ? (
        <div style={{ ...S.card, color: C.muted, fontSize: 13.5, lineHeight: 1.5 }}>
          Steps tracking is off for {user.name}. Turn it on under <strong style={{ color: C.text }}>Routine → Daily steps & cardio</strong>, pick a
          target and which days, and your steps, walks and runs show up here.
        </div>
      ) : (
        <>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
            <Tile label="Steps this week" value={fmtInt(act.week.steps)} />
            <Tile label="Target days hit · week" value={`${act.week.hit}/${act.week.targetDays}`} accent={act.week.hit > 0 && act.week.hit === act.week.targetDays} />
            <Tile label="Avg steps / day · 30d" value={act.avgSteps30 != null ? fmtInt(act.avgSteps30) : "—"} accent={act.avgSteps30 >= act.target} />
            <Tile label="Target days hit · 30d" value={`${act.month.hit}/${act.month.targetDays}`} />
          </div>
          <div style={{ ...S.card, marginTop: 10 }}>
            <DayBars days={act.days14} target={act.target} color={user.color} />
            <div style={{ fontSize: 11.5, color: C.dim, marginTop: 6 }}>
              Steps per day, last 14 days · dotted line = your {fmtInt(act.target)} target · hollow bars = free days
              {act.bestSteps ? ` · best ${fmtInt(act.bestSteps.steps)} on ${fmtDate(act.bestSteps.date, { day: "numeric", month: "short" })}` : ""}
            </div>
          </div>
          <div style={S.card}>
            <WeekStepBars weeks={act.weeks8} color={user.color} />
            <div style={{ fontSize: 11.5, color: C.dim, marginTop: 6 }}>Steps per week, last 8 weeks</div>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
            <KindCard title="🚶 Walking · 30 days" k={act.walk30} pace={pace(act.walk30)} />
            <KindCard title="🏃 Running · 30 days" k={act.run30} pace={pace(act.run30)} longest={act.longestRun} />
          </div>
        </>
      )}

      {/* ---- Body weight ---- */}
      {(wt.count > 0 || wt.goal) && (
        <>
          <div style={S.h2}>Body weight</div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
            <Tile label="Latest" value={wt.latest ? fmtKg(wt.latest.kg) : "—"} suffix=" kg" />
            <Tile
              label="Since first weigh-in"
              value={wt.latest && wt.first && wt.latest.date !== wt.first.date ? signed(wt.latest.kg - wt.first.kg) : "—"}
              suffix=" kg"
              accent={wt.latest && wt.first && wt.latest.kg !== wt.first.kg}
            />
            <Tile label="Goal" value={wt.goal ? fmtKg(wt.goal) : "—"} suffix=" kg" />
            <Tile label="To goal" value={wt.goal && wt.latest ? fmtKg(Math.abs(Math.round((wt.latest.kg - wt.goal) * 10) / 10)) : "—"} suffix=" kg" />
          </div>
          {wt.series.length > 1 && (
            <div style={{ ...S.card, marginTop: 10 }}>
              <ValueLine points={wt.series.map((p) => ({ date: p.date, value: p.kg }))} color={user.color} unit="kg" goal={wt.goal} label="body weight (kg)" />
              <div style={{ fontSize: 11.5, color: C.dim, marginTop: 6 }}>
                {wt.count} weigh-in{wt.count === 1 ? "" : "s"} since {fmtDate(wt.first.date)}
                {wt.goal ? " · dotted line = goal" : ""}
              </div>
            </div>
          )}
        </>
      )}

      <div style={S.h2}>Progress by exercise</div>
      {data.exercises.length === 0 ? (
        <div style={{ ...S.card, color: C.muted }}>Log a few sessions and your weight progression shows up here.</div>
      ) : (
        <div style={S.card}>
          <select value={exId} onChange={(e) => setExId(e.target.value)} style={{ ...S.select, width: "100%" }} aria-label="Exercise">
            {data.exercises.map((e) => (
              <option key={e.id} value={e.id}>
                {e.name} ({e.sessions})
              </option>
            ))}
          </select>
          {ex && (
            <>
              <LineChart series={ex.series} color={user.color} mode={ex.mode} />
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12.5, color: C.muted, marginTop: 6 }}>
                <span>
                  Best: <span style={{ color: C.accentText, fontFamily: MONO }}>{fmtBest(ex)}</span>
                </span>
                <span>{fmtDate(ex.best.date)}</span>
              </div>
            </>
          )}
        </div>
      )}

      <div style={S.h2}>Personal bests</div>
      <div style={S.card}>
        {data.exercises.slice(0, 12).map((e) => (
          <div key={e.id} style={{ ...S.histRow, padding: "8px 0" }}>
            <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", paddingRight: 8 }}>{e.name}</span>
            <span style={{ fontFamily: MONO, color: C.accentText, whiteSpace: "nowrap" }}>{fmtBest(e)}</span>
          </div>
        ))}
        {data.exercises.length === 0 && <div style={{ color: C.muted, fontSize: 13 }}>Nothing yet.</div>}
      </div>

      {(data.recent.length > 0 || act.enabled) && (
        <>
          <div style={S.h2}>Recent days</div>
          <div style={{ fontSize: 12, color: C.dim, marginBottom: 6 }}>
            Gym sessions and steps / runs together, newest first. Typed something wrong? Edit opens that entry so you can fix or clear it.
          </div>
          {recentRows.map((row) =>
            row.kind === "session" ? (
              <div key={`s${row.id}`} style={{ ...S.histRow, alignItems: "center" }}>
                <span>
                  🏋️ {fmtDate(row.date)}
                  <span style={{ color: C.muted }}> · {row.dayLabel}</span>
                </span>
                <span style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <span style={{ fontFamily: MONO, color: C.accentText }}>{row.setCount} sets</span>
                  <button style={{ ...S.btnGhost, padding: "4px 10px" }} onClick={() => setEditSession(row)} aria-label={`Edit session ${row.date} ${row.dayLabel}`}>
                    Edit
                  </button>
                </span>
              </div>
            ) : (
              <div key={`a${row.date}`} style={{ ...S.histRow, alignItems: "center" }}>
                <span>
                  {row.kind === "run" ? "🏃" : "🚶"} {fmtDate(row.date)}
                  <span style={{ color: C.muted }}>
                    {row.steps != null ? ` · ${fmtInt(row.steps)} steps` : ""}
                    {row.distanceKm != null ? ` · ${row.distanceKm} km` : ""}
                    {row.minutes != null ? ` · ${fmtInt(row.minutes)} min` : ""}
                  </span>
                </span>
                <button style={{ ...S.btnGhost, padding: "4px 10px" }} onClick={() => setEditDate(row.date)} aria-label={`Edit activity ${row.date}`}>
                  Edit
                </button>
              </div>
            )
          )}
          {recentRows.length === 0 && <div style={{ color: C.muted, fontSize: 13, padding: "6px 0" }}>Nothing logged yet.</div>}
          {act.enabled && (
            <div style={{ display: "flex", gap: 8, alignItems: "center", marginTop: 10 }}>
              <input type="date" max={todayKey()} value={pickDate} onChange={(e) => setPickDate(e.target.value)} aria-label="Pick a date" style={{ ...S.textInput, width: "auto", flex: 1, fontSize: 14, padding: "8px 10px" }} />
              <button style={S.btn} disabled={!pickDate} onClick={() => setEditDate(pickDate)}>
                Add / edit steps
              </button>
            </div>
          )}
        </>
      )}

      {editSession && (
        <SessionEditor user={user} summary={editSession} routine={routine} libById={libById} onClose={() => setEditSession(null)} onChanged={refresh} />
      )}
      {editDate && <ActivityEditor user={user} date={editDate} onClose={() => setEditDate(null)} onChanged={refresh} />}
    </div>
  );
}

/** "9.8k" style label that never rounds up (9,854 must not read as 10k). */
const kLabel = (v) => (v >= 1000 ? `${Math.floor(v / 100) / 10}k` : String(v));

const signed = (n) => {
  const v = Math.round(n * 10) / 10;
  return v > 0 ? `+${v}` : String(v);
};

const UNIT = { weight: "kg", reps: "reps", time_s: "s", time_min: "min" };
const fmtBest = (e) => {
  const mode = e.mode || "weight";
  if (mode === "weight" && e.best.w > 0) return `${fmtKg(e.best.w)}kg × ${e.best.r}`;
  const u = UNIT[mode] === "kg" ? "reps" : UNIT[mode];
  return u === "reps" ? `${e.best.r} reps` : `${e.best.r}${u}`;
};

function Tile({ label, value, suffix = "", accent }) {
  return (
    <div style={S.tile}>
      <div style={{ ...S.tileNum, color: accent ? C.accent : C.text }}>
        {value}
        <span style={{ fontSize: 13, color: C.muted, fontWeight: 600 }}>{suffix}</span>
      </div>
      <div style={{ ...S.eyebrow, fontSize: 10, marginTop: 4 }}>{label}</div>
    </div>
  );
}

function WeekBars({ weeks, max, target, color }) {
  const W = 320, H = 110, pad = 4, gap = 6;
  const bw = (W - pad * 2 - gap * (weeks.length - 1)) / weeks.length;
  const y = (v) => H - 18 - (v / max) * (H - 30);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label="Sessions per week for the last 12 weeks">
      <line x1={pad} x2={W - pad} y1={y(target)} y2={y(target)} stroke={C.borderSoft} strokeDasharray="3 4" />
      {weeks.map((w, i) => {
        const x = pad + i * (bw + gap);
        const h = Math.max(w.count ? 3 : 1.5, y(0) - y(w.count));
        const last = i === weeks.length - 1;
        return (
          <g key={w.start}>
            <rect x={x} y={y(0) - h} width={bw} height={h} rx={3} fill={w.count ? color : C.border} opacity={last ? 1 : 0.85} />
            {w.count > 0 && (
              <text x={x + bw / 2} y={y(0) - h / 2 + 3.5} fontSize="10" fontWeight="700" fill="#fff" textAnchor="middle" fontFamily={MONO}>
                {w.count}
              </text>
            )}
            {(i === 0 || last || i % 4 === 0) && (
              <text x={x + bw / 2} y={H - 4} fontSize="8.5" fill={C.dim} textAnchor="middle">
                {last ? "now" : fmtDate(w.start, { day: "numeric", month: "short" })}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}

function KindCard({ title, k, pace, longest }) {
  const empty = !k || !k.days;
  return (
    <div style={{ ...S.tile, marginBottom: 12 }}>
      <div style={{ fontWeight: 800, fontSize: 13.5, marginBottom: 6 }}>{title}</div>
      {empty ? (
        <div style={{ fontSize: 12.5, color: C.muted }}>Nothing logged yet.</div>
      ) : (
        <div style={{ fontSize: 12.5, color: C.muted, lineHeight: 1.6 }}>
          <div><span style={{ color: C.text, fontFamily: MONO, fontWeight: 700 }}>{k.days}</span> day{k.days === 1 ? "" : "s"}</div>
          <div><span style={{ color: C.text, fontFamily: MONO, fontWeight: 700 }}>{k.km}</span> km · <span style={{ color: C.text, fontFamily: MONO, fontWeight: 700 }}>{fmtInt(k.minutes)}</span> min</div>
          <div><span style={{ color: C.text, fontFamily: MONO, fontWeight: 700 }}>{fmtInt(k.steps)}</span> steps</div>
          {k.calories > 0 && <div><span style={{ color: C.text, fontFamily: MONO, fontWeight: 700 }}>{fmtInt(k.calories)}</span> kcal</div>}
          {k.avgSpeedKmh != null && (
            <div>
              speed <span style={{ color: C.accentText, fontFamily: MONO, fontWeight: 700 }}>{k.avgSpeedKmh} km/h</span>
              {k.fastestKmh != null && k.fastestKmh !== k.avgSpeedKmh ? ` · fastest ${k.fastestKmh}` : ""}
            </div>
          )}
          {pace && <div>pace <span style={{ color: C.accentText, fontFamily: MONO, fontWeight: 700 }}>{pace}</span></div>}
          {longest && <div>longest <span style={{ color: C.accentText, fontFamily: MONO, fontWeight: 700 }}>{longest.distanceKm} km</span></div>}
        </div>
      )}
    </div>
  );
}

/** Steps per week for the last 8 weeks. */
function WeekStepBars({ weeks, color }) {
  const W = 320, H = 100, pad = 4, gap = 8;
  const bw = (W - pad * 2 - gap * (weeks.length - 1)) / weeks.length;
  const max = Math.max(1, ...weeks.map((w) => w.steps));
  const y = (v) => H - 18 - (v / max) * (H - 32);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label="Steps per week for the last 8 weeks">
      {weeks.map((w, i) => {
        const x = pad + i * (bw + gap);
        const h = Math.max(w.steps ? 3 : 1.5, y(0) - y(w.steps));
        const last = i === weeks.length - 1;
        return (
          <g key={w.start}>
            <rect x={x} y={y(0) - h} width={bw} height={h} rx={3} fill={w.steps ? color : C.border} opacity={last ? 1 : 0.85} />
            {w.steps > 0 && (
              <text x={x + bw / 2} y={y(0) - h / 2 + 3.5} fontSize="9.5" fontWeight="700" fill="#fff" textAnchor="middle" fontFamily={MONO}>
                {kLabel(w.steps)}
              </text>
            )}
            <text x={x + bw / 2} y={H - 4} fontSize="8.5" fill={C.dim} textAnchor="middle">
              {last ? "now" : fmtDate(w.start, { day: "numeric", month: "short" })}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

/** Steps per day for the last 14 days. Free (non-target) days are drawn hollow. */
function DayBars({ days, target, color }) {
  const W = 320, H = 120, pad = 4, gap = 4;
  const bw = (W - pad * 2 - gap * (days.length - 1)) / days.length;
  const max = Math.max(target, ...days.map((d) => d.steps || 0)) * 1.08;
  const y = (v) => H - 18 - (v / max) * (H - 30);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label="Steps per day for the last 14 days">
      <line x1={pad} x2={W - pad} y1={y(target)} y2={y(target)} stroke={C.borderSoft} strokeDasharray="3 4" />
      {days.map((d, i) => {
        const x = pad + i * (bw + gap);
        const v = d.steps || 0;
        const h = Math.max(v ? 3 : 1.5, y(0) - y(v));
        const hit = v >= target;
        const last = i === days.length - 1;
        const wd = new Date(d.date + "T12:00:00").getDay();
        return (
          <g key={d.date}>
            <rect
              x={x}
              y={y(0) - h}
              width={bw}
              height={h}
              rx={3}
              fill={v ? (d.targetDay ? (hit ? color : C.borderSoft) : "none") : C.border}
              stroke={v && !d.targetDay ? color : "none"}
              strokeWidth={1.5}
              opacity={last ? 1 : 0.9}
            />
            {v > 0 &&
              (h >= 14 ? (
                // small horizontal label, squeezed to the bar width so "10.9k" never spills over
                <text
                  x={x + bw / 2}
                  y={y(0) - h / 2 + 2.5}
                  fontSize="6.5"
                  fontWeight="700"
                  fill="#fff"
                  textAnchor="middle"
                  fontFamily={MONO}
                  textLength={kLabel(v).length >= 4 ? bw - 2 : undefined}
                  lengthAdjust="spacingAndGlyphs"
                >
                  {kLabel(v)}
                </text>
              ) : (
                <text x={x + bw / 2} y={y(0) - h - 3} fontSize="6.5" fontWeight="700" fill={C.muted} textAnchor="middle" fontFamily={MONO}>
                  {kLabel(v)}
                </text>
              ))}
            {d.kind === "run" && v > 0 && (
              <text x={x + bw / 2} y={y(v) - (h >= 14 ? 4 : 12)} fontSize="8" textAnchor="middle">
                🏃
              </text>
            )}
            <text x={x + bw / 2} y={H - 4} fontSize="8" fill={last ? C.muted : C.dim} textAnchor="middle">
              {last ? "now" : "SMTWTFS"[wd]}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

/** Generic date/value line (body weight). */
function ValueLine({ points, color, unit, goal, label }) {
  const pts = points.slice(-26);
  const W = 320, H = 130, l = 34, r = 10, t = 12, b = 22;
  const vals = pts.map((p) => p.value);
  const allVals = goal ? [...vals, goal] : vals;
  const min = Math.min(...allVals), max = Math.max(...allVals);
  const span = max - min || 1;
  const x = (i) => (pts.length === 1 ? (W + l - r) / 2 : l + (i / (pts.length - 1)) * (W - l - r));
  const y = (v) => t + (1 - (v - min) / span) * (H - t - b);
  const d = pts.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(p.value).toFixed(1)}`).join(" ");
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" style={{ marginTop: 4 }} role="img" aria-label={`${label} over time`}>
      {[min, max].map((v, i) => (
        <g key={i}>
          <line x1={l} x2={W - r} y1={y(v)} y2={y(v)} stroke={C.border} strokeDasharray="2 4" />
          <text x={l - 5} y={y(v) + 3} fontSize="9" fill={C.muted} textAnchor="end" fontFamily={MONO}>
            {fmtKg(v)}
          </text>
        </g>
      ))}
      {goal && (
        <g>
          <line x1={l} x2={W - r} y1={y(goal)} y2={y(goal)} stroke={C.accent} strokeDasharray="4 4" opacity="0.8" />
          <text x={W - r} y={y(goal) - 3} fontSize="8.5" fill={C.accent} textAnchor="end">
            goal {fmtKg(goal)} {unit}
          </text>
        </g>
      )}
      <path d={d} fill="none" stroke={color} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
      {pts.map((p, i) => (
        <g key={p.date}>
          <circle cx={x(i)} cy={y(p.value)} r="3" fill={C.bg} stroke={color} strokeWidth="2" />
          {(i === 0 || i === pts.length - 1) && (
            <text x={x(i)} y={H - 6} fontSize="8.5" fill={C.dim} textAnchor={i === 0 ? "start" : "end"}>
              {fmtDate(p.date, { day: "numeric", month: "short" })}
            </text>
          )}
        </g>
      ))}
      <text x={W - r} y={t - 2} fontSize="9" fill={C.dim} textAnchor="end">
        {label}
      </text>
    </svg>
  );
}

/**
 * Progress for one exercise as two stacked panels that share the dates:
 *   top    → max kg per session (weight mode) or total reps/seconds (bodyweight & timed)
 *   bottom → reps done at that weight, or the best single set
 * Every point is labelled with its value, so no axes have to be read.
 */
function LineChart({ series, color, mode = "weight" }) {
  const pts = series.slice(-12);
  const ys = pts.map((p) => p.maxW);
  const bodyweight = mode !== "weight" || ys.every((v) => v === 0);
  const unitWord = mode === "time_s" ? "seconds" : mode === "time_min" ? "minutes" : "reps";
  const panels = [
    {
      key: "primary",
      title: bodyweight ? `Total ${unitWord} per session` : "Max weight (kg)",
      vals: bodyweight ? pts.map((p) => p.totalReps) : ys,
      fmt: bodyweight ? (v) => String(Math.round(v)) : (v) => `${fmtKg(v)}`,
      color,
      H: 96,
    },
    {
      key: "secondary",
      title: bodyweight ? `Best set (${unitWord})` : "Reps at that weight",
      vals: bodyweight ? pts.map((p) => p.maxR ?? p.reps ?? 0) : pts.map((p) => p.reps ?? 0),
      fmt: (v) => String(Math.round(v)),
      color: "#9EA2A8",
      H: 82,
    },
  ];
  const W = 320, l = 14, r = 14;
  const x = (i) => (pts.length === 1 ? W / 2 : l + (i / (pts.length - 1)) * (W - l - r));
  return (
    <div style={{ marginTop: 8 }}>
      {panels.map((p, pi) => {
        const t = 22, b = pi === panels.length - 1 ? 20 : 8;
        const min = Math.min(...p.vals), max = Math.max(...p.vals);
        const span = max - min || 1;
        const y = (v) => t + (1 - (v - min) / span) * (p.H - t - b);
        const d = pts.map((q, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(p.vals[i]).toFixed(1)}`).join(" ");
        const flat = max === min;
        return (
          <svg key={p.key} viewBox={`0 0 ${W} ${p.H}`} width="100%" role="img" aria-label={`${p.title} over time`} style={{ display: "block" }}>
            <text x={l} y={11} fontSize="9.5" fontWeight="700" fill={p.color} letterSpacing="0.06em">
              {p.title.toUpperCase()}
              {flat && pts.length > 1 ? "  · unchanged" : ""}
            </text>
            <line x1={l} x2={W - r} y1={y(min)} y2={y(min)} stroke={C.border} strokeDasharray="2 4" />
            <path d={d} fill="none" stroke={p.color} strokeWidth={pi === 0 ? 2.5 : 2} strokeLinejoin="round" strokeLinecap="round" data-series={p.key} />
            {pts.map((q, i) => {
              const up = i > 0 && p.vals[i] > p.vals[i - 1];
              const down = i > 0 && p.vals[i] < p.vals[i - 1];
              return (
                <g key={q.date}>
                  <circle cx={x(i)} cy={y(p.vals[i])} r="3.5" fill={C.bg} stroke={p.color} strokeWidth="2" />
                  <text
                    x={x(i)}
                    y={y(p.vals[i]) - 7}
                    fontSize="9"
                    fontWeight="700"
                    fill={up ? C.accent : down ? C.red : C.text}
                    textAnchor={i === 0 ? "start" : i === pts.length - 1 ? "end" : "middle"}
                    fontFamily={MONO}
                  >
                    {p.fmt(p.vals[i])}
                  </text>
                  {pi === panels.length - 1 && (i === 0 || i === pts.length - 1 || (pts.length <= 6 && i % 2 === 0)) && (
                    <text x={x(i)} y={p.H - 5} fontSize="8.5" fill={C.dim} textAnchor={i === 0 ? "start" : i === pts.length - 1 ? "end" : "middle"}>
                      {fmtDate(q.date, { day: "numeric", month: "short" })}
                    </text>
                  )}
                </g>
              );
            })}
          </svg>
        );
      })}
      <div style={{ fontSize: 11.5, color: C.dim, marginTop: 2 }}>
        Same dates top and bottom · green number = up on the last session, red = down.
      </div>
    </div>
  );
}
