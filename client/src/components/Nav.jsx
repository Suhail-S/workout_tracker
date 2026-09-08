import { C } from "../theme.js";

const ITEMS = [
  { id: "workout", label: "Workout", icon: "🏋️" },
  { id: "stats", label: "Stats", icon: "📈" },
  { id: "routine", label: "Routine", icon: "🗓️" },
];

export default function Nav({ screen, onChange }) {
  return (
    <nav
      style={{
        position: "fixed",
        left: 0,
        right: 0,
        bottom: 0,
        background: "rgba(16,17,19,0.94)",
        backdropFilter: "blur(10px)",
        borderTop: `1px solid ${C.border}`,
        paddingBottom: "env(safe-area-inset-bottom)",
        zIndex: 40,
      }}
    >
      <div style={{ maxWidth: 520, margin: "0 auto", display: "grid", gridTemplateColumns: "repeat(3, 1fr)" }}>
        {ITEMS.map((it) => {
          const active = screen === it.id;
          return (
            <button
              key={it.id}
              onClick={() => onChange(it.id)}
              aria-current={active ? "page" : undefined}
              style={{
                background: "none",
                border: "none",
                color: active ? C.orange : C.muted,
                padding: "10px 0 8px",
                fontSize: 11,
                fontWeight: 700,
                letterSpacing: "0.06em",
                textTransform: "uppercase",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: 2,
              }}
            >
              <span style={{ fontSize: 18, filter: active ? "none" : "grayscale(1) opacity(0.7)" }}>{it.icon}</span>
              {it.label}
            </button>
          );
        })}
      </div>
    </nav>
  );
}
