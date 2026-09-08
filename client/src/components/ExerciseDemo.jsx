import { ICONS, FRAME2, REVERSED, MuscleMap, FrameArrow, GENERIC_ICON } from "../exerciseLibrary.jsx";

/** Start → finish frames plus the muscle map for a library exercise; generic icon for custom ones. */
export default function ExerciseDemo({ iconKey }) {
  const main = ICONS[iconKey];
  if (!main) return <div style={{ display: "flex", gap: 8, alignItems: "center" }}>{GENERIC_ICON}</div>;
  const second = FRAME2[iconKey];
  const muscles = <MuscleMap iconKey={iconKey} />;
  if (!second)
    return (
      <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
        {main}
        {muscles}
      </div>
    );
  const frames = REVERSED.has(iconKey) ? [main, second] : [second, main];
  return (
    <div style={{ display: "flex", gap: 5, alignItems: "center" }}>
      {frames[0]}
      <FrameArrow />
      {frames[1]}
      <div style={{ width: 4 }} />
      {muscles}
    </div>
  );
}

/** Single small frame, used in pickers and lists. */
export const ExerciseThumb = ({ iconKey }) => {
  const main = ICONS[iconKey];
  return <div style={{ display: "flex", transform: "scale(0.75)", transformOrigin: "left center", width: 44 }}>{main || GENERIC_ICON}</div>;
};
