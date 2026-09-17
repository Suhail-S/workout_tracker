import { C } from "../theme.js";

/** iOS-style on/off switch (role="switch"). */
export default function Switch({ checked, onChange, label, disabled = false, size = 1 }) {
  const w = 44 * size, h = 26 * size, knob = 20 * size;
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      style={{
        width: w,
        height: h,
        borderRadius: h,
        padding: 0,
        border: `1px solid ${checked ? C.accent : C.borderSoft}`,
        background: checked ? C.accent : C.bg,
        position: "relative",
        flexShrink: 0,
        transition: "background 0.15s, border-color 0.15s",
        opacity: disabled ? 0.5 : 1,
      }}
    >
      <span
        aria-hidden
        style={{
          position: "absolute",
          top: (h - 2 - knob) / 2,
          left: checked ? w - knob - 3 : 2,
          width: knob,
          height: knob,
          borderRadius: knob,
          background: checked ? C.bg : C.muted,
          transition: "left 0.15s",
          boxShadow: "0 1px 3px rgba(0,0,0,0.5)",
        }}
      />
    </button>
  );
}
