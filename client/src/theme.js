export const C = {
  bg: "#101113",
  card: "#1A1C1F",
  border: "#2A2D31",
  borderSoft: "#3A3E43",
  text: "#F2F1EC",
  muted: "#8B8E93",
  dim: "#5F6368",
  // Accent: Tiffany green. The key is still called `orange` from the first version so every
  // existing usage picks the new colour up; `accent` is the alias for new code.
  // These resolve to CSS variables set per profile (see applyAccent in App.jsx); defaults in styles.css.
  orange: "var(--accent)",
  orangeBg: "var(--accent-bg)",
  accent: "var(--accent)",
  accentBg: "var(--accent-bg)",
  accentBorder: "var(--accent-border)",
  accentText: "var(--accent-text)",
  green: "#4CAF7D",
  greenBg: "rgba(76,175,125,0.12)",
  red: "#E2574C",
};

export const MONO = "ui-monospace, SFMono-Regular, Menlo, monospace";

export const S = {
  app: {
    minHeight: "100vh",
    background: C.bg,
    color: C.text,
    padding: "max(20px, env(safe-area-inset-top)) 16px calc(84px + env(safe-area-inset-bottom))",
    maxWidth: 520,
    margin: "0 auto",
  },
  eyebrow: {
    fontSize: 11,
    letterSpacing: "0.18em",
    textTransform: "uppercase",
    color: C.muted,
    fontWeight: 600,
  },
  h1: { fontSize: 28, fontWeight: 800, letterSpacing: "-0.02em", margin: "4px 0 2px", lineHeight: 1.1 },
  h2: { fontSize: 18, fontWeight: 800, letterSpacing: "-0.01em", margin: "22px 0 8px" },
  card: {
    background: C.card,
    border: `1px solid ${C.border}`,
    borderRadius: 14,
    padding: "14px 14px 12px",
    marginBottom: 12,
  },
  exName: { fontWeight: 700, fontSize: 15.5, letterSpacing: "-0.01em" },
  target: { color: C.muted, fontSize: 12.5, marginTop: 2 },
  last: { color: C.accentText, fontSize: 12.5, marginTop: 4, fontFamily: MONO },
  setRow: { display: "grid", gridTemplateColumns: "44px 1fr 1fr", gap: 8, alignItems: "center", marginTop: 8 },
  setLabel: { fontSize: 11, color: C.muted, textTransform: "uppercase", letterSpacing: "0.1em", fontWeight: 600 },
  input: {
    width: "100%",
    background: C.bg,
    border: `1px solid ${C.border}`,
    borderRadius: 8,
    color: C.text,
    padding: "9px 10px",
    fontSize: 16,
    fontFamily: MONO,
  },
  textInput: {
    width: "100%",
    background: C.bg,
    border: `1px solid ${C.border}`,
    borderRadius: 8,
    color: C.text,
    padding: "9px 10px",
    fontSize: 16,
  },
  select: {
    background: C.bg,
    border: `1px solid ${C.border}`,
    borderRadius: 8,
    color: C.text,
    padding: "8px 28px 8px 10px",
    fontSize: 15,
    backgroundImage:
      "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='10' height='6'><path d='M0 0l5 6 5-6z' fill='%238B8E93'/></svg>\")",
    backgroundRepeat: "no-repeat",
    backgroundPosition: "right 10px center",
  },
  addSet: {
    marginTop: 10,
    background: "none",
    border: `1px dashed ${C.borderSoft}`,
    borderRadius: 8,
    color: C.muted,
    padding: "7px 12px",
    fontSize: 12.5,
    width: "100%",
    fontWeight: 600,
  },
  btn: {
    background: C.card,
    border: `1px solid ${C.border}`,
    borderRadius: 10,
    color: C.text,
    padding: "10px 14px",
    fontSize: 14,
    fontWeight: 700,
  },
  btnPrimary: {
    background: C.accent,
    border: `1px solid ${C.accent}`,
    borderRadius: 10,
    color: C.bg,
    padding: "12px 16px",
    fontSize: 15,
    fontWeight: 800,
  },
  btnGhost: {
    background: "none",
    border: `1px solid ${C.border}`,
    borderRadius: 8,
    color: C.muted,
    padding: "6px 10px",
    fontSize: 13,
    fontWeight: 600,
  },
  iconBtn: {
    background: "none",
    border: `1px solid ${C.border}`,
    borderRadius: 8,
    color: C.muted,
    width: 32,
    height: 32,
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: 14,
    padding: 0,
  },
  histRow: {
    display: "flex",
    justifyContent: "space-between",
    padding: "10px 2px",
    borderBottom: `1px solid ${C.border}`,
    fontSize: 13.5,
  },
  badge: {
    display: "inline-block",
    fontSize: 11,
    fontWeight: 700,
    color: C.bg,
    background: C.accent,
    borderRadius: 6,
    padding: "2px 7px",
    marginLeft: 8,
  },
  chip: {
    display: "inline-block",
    fontSize: 10.5,
    fontWeight: 700,
    letterSpacing: "0.04em",
    textTransform: "uppercase",
    color: C.muted,
    background: C.bg,
    border: `1px solid ${C.border}`,
    borderRadius: 6,
    padding: "1px 6px",
    marginLeft: 6,
    verticalAlign: "middle",
  },
  tile: {
    background: C.card,
    border: `1px solid ${C.border}`,
    borderRadius: 14,
    padding: "12px 14px",
  },
  tileNum: { fontSize: 26, fontWeight: 800, fontFamily: MONO, lineHeight: 1.1 },
  overlay: {
    position: "fixed",
    inset: 0,
    background: "rgba(0,0,0,0.7)",
    zIndex: 50,
    display: "flex",
    alignItems: "flex-end",
    justifyContent: "center",
  },
  sheet: {
    background: C.card,
    borderTop: `1px solid ${C.border}`,
    borderRadius: "16px 16px 0 0",
    width: "100%",
    maxWidth: 520,
    maxHeight: "88vh",
    display: "flex",
    flexDirection: "column",
    padding: "14px 16px calc(16px + env(safe-area-inset-bottom))",
  },
  toggle: (on) => ({
    padding: "8px 12px",
    borderRadius: 10,
    border: `1px solid ${on ? C.accent : C.border}`,
    background: on ? C.accentBg : C.bg,
    color: on ? C.accent : C.muted,
    fontWeight: 700,
    fontSize: 13,
  }),
};

/** Profile colour palette shown when creating/editing a profile (accent first, orange kept as an option). */
export const PROFILE_COLORS = ["#0ABAB5", "#F28C28", "#4CAF7D", "#4C8DF5", "#B56CF2", "#E2574C", "#F2C94C", "#F26CA7"];
export const PROFILE_EMOJI = ["💪", "🦊", "🐯", "🦁", "🐻", "🐼", "🦄", "🐉", "🚀", "⚡", "🔥", "🌟", "🏃", "🧘", "🥷", "🐺"];

export const fmtDate = (key, opts = { weekday: "short", day: "numeric", month: "short" }) =>
  new Date(key + "T12:00:00").toLocaleDateString(undefined, opts);

export const fmtKg = (n) => (n == null ? "—" : Number.isInteger(Number(n)) ? String(n) : String(Math.round(n * 100) / 100));

export const fmtInt = (n) => (n == null ? "—" : Number(n).toLocaleString());

export const DEFAULT_ACCENT = "#0ABAB5";

const hexToRgb = (hex) => {
  const h = String(hex || "").replace("#", "");
  if (!/^[0-9a-fA-F]{6}$/.test(h)) return null;
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
};

/** Point the whole app's accent at a profile colour (or back to the default). */
export function applyAccent(hex) {
  const rgb = hexToRgb(hex) || hexToRgb(DEFAULT_ACCENT);
  const [r, g, b] = rgb;
  const light = rgb.map((v) => Math.round(v + (255 - v) * 0.45));
  const root = document.documentElement.style;
  root.setProperty("--accent", `rgb(${r},${g},${b})`);
  root.setProperty("--accent-bg", `rgba(${r},${g},${b},0.14)`);
  root.setProperty("--accent-border", `rgba(${r},${g},${b},0.45)`);
  root.setProperty("--accent-text", `rgb(${light.join(",")})`);
}
