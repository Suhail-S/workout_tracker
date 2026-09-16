// Exercise diagrams (silhouette figures, accent colour = weight/motion) and muscle maps.
import { C } from "./theme.js";
const ACCENT = C.accent;
// Ported verbatim from the original single-file tracker; keyed by the library's `icon` key.

const B = { fill: "none", stroke: "currentColor", strokeWidth: 5, strokeLinecap: "round", strokeLinejoin: "round" };
const H = (cx, cy) => <circle cx={cx} cy={cy} r="6.5" fill="currentColor" stroke="none" />;
const W_ = { stroke: ACCENT, strokeWidth: 6, strokeLinecap: "round" };
const AR = { stroke: ACCENT, strokeWidth: 3, strokeLinecap: "round", strokeLinejoin: "round", fill: "none" };

export const Icon = ({ children, label, size = 56 }) => (
  <svg
    viewBox="0 0 100 100"
    width={size}
    height={size}
    role="img"
    aria-label={label}
    style={{ color: "#C9CBCE", flexShrink: 0, background: "#101113", border: "1px solid #2A2D31", borderRadius: 10 }}
  >
    {children}
  </svg>
);

export const ICONS = {
  bench: (
    <Icon label="Bench press: lie on bench, press weight straight up">
      <line x1="16" y1="76" x2="84" y2="76" {...B} strokeWidth="4" opacity="0.5" />
      {H(24, 66)}
      <polyline points="32,68 62,68" {...B} />
      <polyline points="62,68 72,78 72,90" {...B} />
      <polyline points="44,68 44,48" {...B} />
      <line x1="32" y1="46" x2="56" y2="46" {...W_} />
      <path d="M74,56 L74,38 M70,43 L74,38 L78,43" {...AR} />
    </Icon>
  ),
  incline: (
    <Icon label="Incline press: lean back on inclined bench, press up and forward">
      <line x1="22" y1="84" x2="58" y2="52" {...B} strokeWidth="4" opacity="0.5" />
      {H(58, 42)}
      <polyline points="54,50 40,66" {...B} />
      <polyline points="40,66 54,72 54,88" {...B} />
      <polyline points="52,54 66,44" {...B} />
      <line x1="64" y1="36" x2="76" y2="46" {...W_} />
      <path d="M80,34 L88,24 M80,25 L88,24 L87,32" {...AR} />
    </Icon>
  ),
  ohp: (
    <Icon label="Shoulder press: seated, press dumbbells overhead">
      {H(50, 24)}
      <polyline points="50,32 50,58" {...B} />
      <polyline points="50,58 64,60 64,84" {...B} />
      <polyline points="50,58 40,60 40,84" {...B} />
      <polyline points="46,36 38,22" {...B} />
      <polyline points="54,36 62,22" {...B} />
      <line x1="32" y1="20" x2="42" y2="18" {...W_} />
      <line x1="58" y1="18" x2="68" y2="20" {...W_} />
      <path d="M82,40 L82,24 M78,29 L82,24 L86,29" {...AR} />
    </Icon>
  ),
  latraise: (
    <Icon label="Lateral raise: stand, raise dumbbells out to the sides">
      {H(50, 18)}
      <polyline points="50,26 50,56" {...B} />
      <polyline points="50,56 42,84" {...B} />
      <polyline points="50,56 58,84" {...B} />
      <polyline points="50,34 28,32" {...B} />
      <polyline points="50,34 72,32" {...B} />
      <line x1="24" y1="26" x2="24" y2="36" {...W_} />
      <line x1="76" y1="26" x2="76" y2="36" {...W_} />
      <path d="M20,50 Q14,42 18,34 M16,40 L18,34 L23,38" {...AR} />
    </Icon>
  ),
  pushdown: (
    <Icon label="Tricep pushdown: elbows pinned, push cable handle down">
      <line x1="70" y1="10" x2="62" y2="44" {...B} strokeWidth="2" opacity="0.6" />
      {H(44, 22)}
      <polyline points="44,30 44,58" {...B} />
      <polyline points="44,58 38,86" {...B} />
      <polyline points="44,58 52,86" {...B} />
      <polyline points="44,36 54,44 60,58" {...B} />
      <line x1="56" y1="60" x2="66" y2="60" {...W_} />
      <path d="M76,52 L76,68 M72,63 L76,68 L80,63" {...AR} />
    </Icon>
  ),
  goblet: (
    <Icon label="Goblet squat: hold dumbbell at chest, squat down">
      {H(50, 18)}
      <polyline points="50,26 50,46" {...B} />
      <polyline points="50,46 34,58 34,82" {...B} />
      <polyline points="50,46 66,58 66,82" {...B} />
      <line x1="50" y1="30" x2="50" y2="40" {...W_} />
      <path d="M82,52 L82,68 M78,63 L82,68 L86,63" {...AR} />
    </Icon>
  ),
  rdl: (
    <Icon label="Romanian deadlift: hinge at hips, weights slide down legs">
      {H(26, 34)}
      <polyline points="33,38 58,50" {...B} />
      <polyline points="58,50 60,84" {...B} />
      <polyline points="40,42 38,64" {...B} />
      <line x1="32" y1="66" x2="44" y2="66" {...W_} />
      <path d="M76,44 L64,38 M70,36 L64,38 L67,44" {...AR} />
    </Icon>
  ),
  legext: (
    <Icon label="Leg extension: seated, straighten knee against pad">
      <line x1="24" y1="88" x2="60" y2="88" {...B} strokeWidth="4" opacity="0.5" />
      {H(38, 26)}
      <polyline points="40,34 44,58" {...B} />
      <polyline points="44,58 64,60" {...B} />
      <polyline points="64,60 84,52" {...B} />
      <circle cx="86" cy="50" r="4" fill={ACCENT} stroke="none" />
      <path d="M80,72 Q90,68 90,58 M85,62 L90,58 L91,65" {...AR} />
    </Icon>
  ),
  legcurl: (
    <Icon label="Leg curl: bend knee, pull pad down and back">
      <line x1="24" y1="88" x2="60" y2="88" {...B} strokeWidth="4" opacity="0.5" />
      {H(38, 26)}
      <polyline points="40,34 44,58" {...B} />
      <polyline points="44,58 66,58" {...B} />
      <polyline points="66,58 72,80" {...B} />
      <circle cx="73" cy="83" r="4" fill={ACCENT} stroke="none" />
      <path d="M88,56 Q92,68 84,76 M90,70 L84,76 L84,68" {...AR} />
    </Icon>
  ),
  calf: (
    <Icon label="Calf raise: rise up onto toes holding dumbbells">
      {H(50, 14)}
      <polyline points="50,22 50,52" {...B} />
      <polyline points="50,52 45,78" {...B} />
      <polyline points="50,52 55,78" {...B} />
      <polyline points="45,78 41,74" {...B} strokeWidth="4" />
      <polyline points="55,78 59,74" {...B} strokeWidth="4" />
      <line x1="36" y1="42" x2="36" y2="52" {...W_} />
      <line x1="64" y1="42" x2="64" y2="52" {...W_} />
      <line x1="30" y1="84" x2="70" y2="84" {...B} strokeWidth="3" opacity="0.5" />
      <path d="M80,72 L80,56 M76,61 L80,56 L84,61" {...AR} />
    </Icon>
  ),
  plank: (
    <Icon label="Plank: hold body straight on forearms">
      {H(22, 52)}
      <polyline points="30,56 72,62" {...B} />
      <polyline points="34,58 32,74 42,74" {...B} />
      <polyline points="72,62 82,76" {...B} />
      <line x1="18" y1="80" x2="88" y2="80" {...B} strokeWidth="3" opacity="0.5" />
      <path d="M46,40 L62,42" {...AR} strokeDasharray="2 5" />
    </Icon>
  ),
  latpull: (
    <Icon label="Lat pulldown: pull bar down to upper chest">
      <line x1="32" y1="14" x2="68" y2="14" {...W_} />
      {H(50, 30)}
      <polyline points="50,38 50,60" {...B} />
      <polyline points="46,40 38,18" {...B} />
      <polyline points="54,40 62,18" {...B} />
      <polyline points="50,60 64,62 64,84" {...B} />
      <polyline points="50,60 38,62 38,84" {...B} />
      <path d="M82,22 L82,40 M78,35 L82,40 L86,35" {...AR} />
    </Icon>
  ),
  row: (
    <Icon label="Seated cable row: pull handle to your torso, back straight">
      {H(36, 32)}
      <polyline points="40,40 42,62" {...B} />
      <polyline points="42,62 70,64" {...B} />
      <polyline points="70,64 76,58" {...B} strokeWidth="4" />
      <polyline points="44,44 62,48" {...B} />
      <line x1="88" y1="48" x2="66" y2="48" {...B} strokeWidth="2" opacity="0.6" />
      <line x1="62" y1="43" x2="62" y2="53" {...W_} />
      <path d="M78,34 L60,32 M66,28 L60,32 L66,37" {...AR} />
    </Icon>
  ),
  dbrow: (
    <Icon label="Single-arm row: hand on bench, row dumbbell to hip">
      <line x1="56" y1="66" x2="88" y2="66" {...B} strokeWidth="4" opacity="0.5" />
      {H(26, 34)}
      <polyline points="33,38 56,42" {...B} />
      <polyline points="52,42 64,64" {...B} />
      <polyline points="56,42 60,84" {...B} />
      <polyline points="40,44 38,60" {...B} />
      <line x1="32" y1="62" x2="44" y2="62" {...W_} />
      <path d="M22,66 L22,50 M18,55 L22,50 L26,55" {...AR} />
    </Icon>
  ),
  curl: (
    <Icon label="Bicep curl: elbow pinned, curl dumbbell up">
      {H(46, 18)}
      <polyline points="46,26 46,56" {...B} />
      <polyline points="46,56 40,84" {...B} />
      <polyline points="46,56 52,84" {...B} />
      <polyline points="46,34 50,48" {...B} />
      <polyline points="50,48 60,38" {...B} />
      <line x1="58" y1="32" x2="68" y2="36" {...W_} />
      <path d="M78,52 Q84,42 76,32 M82,38 L76,32 L76,40" {...AR} />
    </Icon>
  ),
  facepull: (
    <Icon label="Face pull: pull rope toward your face, elbows high">
      <line x1="88" y1="28" x2="66" y2="30" {...B} strokeWidth="2" opacity="0.6" />
      {H(42, 26)}
      <polyline points="42,34 42,60" {...B} />
      <polyline points="42,60 36,86" {...B} />
      <polyline points="42,60 48,86" {...B} />
      <polyline points="44,36 56,32 64,30" {...B} />
      <line x1="64" y1="25" x2="64" y2="35" {...W_} />
      <path d="M76,16 L58,20 M64,15 L58,20 L65,24" {...AR} />
    </Icon>
  ),
  lunge: (
    <Icon label="Lunge: step forward, back knee drops toward floor">
      {H(44, 18)}
      <polyline points="44,26 46,50" {...B} />
      <polyline points="46,50 62,54 62,80" {...B} />
      <polyline points="46,50 36,66 24,72" {...B} />
      <line x1="34" y1="40" x2="34" y2="50" {...W_} />
      <line x1="56" y1="38" x2="56" y2="48" {...W_} />
      <path d="M80,52 L80,68 M76,63 L80,68 L84,63" {...AR} />
    </Icon>
  ),
  sumo: (
    <Icon label="Sumo squat: wide stance, dumbbell hangs between legs">
      {H(50, 16)}
      <polyline points="50,24 50,44" {...B} />
      <polyline points="50,44 28,56 28,82" {...B} />
      <polyline points="50,44 72,56 72,82" {...B} />
      <polyline points="46,32 50,54" {...B} />
      <line x1="50" y1="58" x2="50" y2="68" {...W_} />
      <path d="M86,52 L86,68 M82,63 L86,68 L90,63" {...AR} />
    </Icon>
  ),
  treadmill: (
    <Icon label="Incline walk: brisk walking on raised treadmill">
      <line x1="12" y1="84" x2="88" y2="60" {...B} strokeWidth="4" opacity="0.5" />
      {H(52, 20)}
      <polyline points="52,28 50,50" {...B} />
      <polyline points="50,50 62,58 66,66" {...B} />
      <polyline points="50,50 40,62 34,76" {...B} />
      <polyline points="50,34 60,40" {...B} />
      <polyline points="50,34 42,42" {...B} />
      <path d="M70,34 L84,30 M78,26 L84,30 L78,35" {...AR} />
    </Icon>
  ),
  dips: (
    <Icon label="Dips: press up to straight arms on parallel bars">
      <line x1="26" y1="42" x2="26" y2="60" {...B} strokeWidth="4" opacity="0.5" />
      <line x1="74" y1="42" x2="74" y2="60" {...B} strokeWidth="4" opacity="0.5" />
      {H(50, 22)}
      <polyline points="50,30 50,54" {...B} />
      <polyline points="46,32 28,42" {...B} />
      <polyline points="54,32 72,42" {...B} />
      <polyline points="50,54 44,66 50,76" {...B} />
      <path d="M86,34 L86,18 M82,23 L86,18 L90,23" {...AR} />
    </Icon>
  ),
  vkr: (
    <Icon label="Knee raise: forearms on pads, lift knees up">
      <line x1="66" y1="26" x2="66" y2="80" {...B} strokeWidth="4" opacity="0.5" />
      <line x1="34" y1="34" x2="58" y2="34" {...W_} />
      {H(44, 20)}
      <polyline points="46,28 48,52" {...B} />
      <polyline points="48,52 30,48" {...B} />
      <polyline points="30,48 32,64" {...B} />
      <path d="M18,66 L18,50 M14,55 L18,50 L22,55" {...AR} />
    </Icon>
  ),
  pushup: (
    <Icon label="Push-up: press body up to straight arms">
      <line x1="14" y1="82" x2="90" y2="82" {...B} strokeWidth="3" opacity="0.5" />
      {H(22, 42)}
      <polyline points="30,46 76,70" {...B} />
      <polyline points="34,48 34,80" {...B} />
      <polyline points="76,70 82,80" {...B} />
      <path d="M50,34 L50,20 M46,25 L50,20 L54,25" {...AR} />
    </Icon>
  ),
  cablecrunch: (
    <Icon label="Cable crunch: kneel, crunch ribs toward hips">
      <line x1="72" y1="8" x2="54" y2="28" {...B} strokeWidth="2" opacity="0.6" />
      {H(36, 40)}
      <polyline points="40,46 46,56" {...B} />
      <polyline points="46,56 46,74" {...B} />
      <polyline points="46,74 62,78" {...B} />
      <polyline points="42,46 50,34" {...B} />
      <line x1="46" y1="30" x2="56" y2="32" {...W_} />
      <path d="M76,36 Q82,48 72,56 M78,50 L72,56 L72,48" {...AR} />
    </Icon>
  ),
  russtwist: (
    <Icon label="Russian twist: seated, rotate plate side to side">
      {H(42, 32)}
      <polyline points="46,38 52,58" {...B} />
      <polyline points="52,58 66,48 76,52" {...B} />
      <polyline points="48,44 64,38" {...B} />
      <circle cx="70" cy="36" r="5.5" fill={ACCENT} stroke="none" />
      <path d="M64,18 Q44,8 26,20 M32,14 L26,20 L34,23" {...AR} />
    </Icon>
  ),
  deadbug: (
    <Icon label="Dead bug: opposite arm and leg extend, back flat">
      <line x1="12" y1="80" x2="90" y2="80" {...B} strokeWidth="3" opacity="0.5" />
      {H(20, 72)}
      <polyline points="28,74 56,74" {...B} />
      <polyline points="34,74 24,58" {...B} />
      <polyline points="42,74 42,56" {...B} />
      <polyline points="56,74 74,68" {...B} />
      <polyline points="52,74 56,58 66,60" {...B} />
      <path d="M80,60 L88,56" {...AR} />
    </Icon>
  ),
  sideplank: (
    <Icon label="Side plank: hold body straight on one forearm">
      <line x1="14" y1="82" x2="90" y2="82" {...B} strokeWidth="3" opacity="0.5" />
      {H(26, 46)}
      <polyline points="32,52 78,74" {...B} />
      <polyline points="36,56 36,80" {...B} />
      <polyline points="40,54 46,38" {...B} />
      <path d="M56,44 L68,50" {...AR} strokeDasharray="2 5" />
    </Icon>
  ),
};

/** Fallback for custom exercises that have no diagram. */
export const GENERIC_ICON = (
  <Icon label="Custom exercise">
    <line x1="30" y1="50" x2="70" y2="50" {...W_} />
    <rect x="17" y="36" width="10" height="28" rx="3" fill="currentColor" />
    <rect x="73" y="36" width="10" height="28" rx="3" fill="currentColor" />
    <rect x="27" y="41" width="6" height="18" rx="2" fill="currentColor" opacity="0.6" />
    <rect x="67" y="41" width="6" height="18" rx="2" fill="currentColor" opacity="0.6" />
  </Icon>
);

// Second frame for each movement (start position; for latpull/dbrow it's the finish)
export const FRAME2 = {
  bench: (
    <Icon label="Start: bar at chest">
      <line x1="16" y1="76" x2="84" y2="76" {...B} strokeWidth="4" opacity="0.5" />
      {H(24, 66)}
      <polyline points="32,68 62,68" {...B} />
      <polyline points="62,68 72,78 72,90" {...B} />
      <polyline points="44,68 44,58" {...B} />
      <line x1="32" y1="56" x2="56" y2="56" {...W_} />
    </Icon>
  ),
  incline: (
    <Icon label="Start: dumbbell at shoulder">
      <line x1="22" y1="84" x2="58" y2="52" {...B} strokeWidth="4" opacity="0.5" />
      {H(58, 42)}
      <polyline points="54,50 40,66" {...B} />
      <polyline points="40,66 54,72 54,88" {...B} />
      <polyline points="52,54 62,52" {...B} />
      <line x1="62" y1="46" x2="72" y2="52" {...W_} />
    </Icon>
  ),
  ohp: (
    <Icon label="Start: dumbbells at shoulders">
      {H(50, 24)}
      <polyline points="50,32 50,58" {...B} />
      <polyline points="50,58 64,60 64,84" {...B} />
      <polyline points="50,58 40,60 40,84" {...B} />
      <polyline points="46,36 38,32" {...B} />
      <polyline points="54,36 62,32" {...B} />
      <line x1="32" y1="30" x2="42" y2="29" {...W_} />
      <line x1="58" y1="29" x2="68" y2="30" {...W_} />
    </Icon>
  ),
  latraise: (
    <Icon label="Start: dumbbells at sides">
      {H(50, 18)}
      <polyline points="50,26 50,56" {...B} />
      <polyline points="50,56 42,84" {...B} />
      <polyline points="50,56 58,84" {...B} />
      <polyline points="50,34 45,54" {...B} />
      <polyline points="50,34 55,54" {...B} />
      <line x1="44" y1="56" x2="44" y2="66" {...W_} />
      <line x1="56" y1="56" x2="56" y2="66" {...W_} />
    </Icon>
  ),
  pushdown: (
    <Icon label="Start: elbows bent, handle high">
      <line x1="70" y1="10" x2="62" y2="28" {...B} strokeWidth="2" opacity="0.6" />
      {H(44, 22)}
      <polyline points="44,30 44,58" {...B} />
      <polyline points="44,58 38,86" {...B} />
      <polyline points="44,58 52,86" {...B} />
      <polyline points="44,36 54,44 60,32" {...B} />
      <line x1="56" y1="28" x2="66" y2="30" {...W_} />
    </Icon>
  ),
  goblet: (
    <Icon label="Start: standing tall, dumbbell at chest">
      {H(50, 14)}
      <polyline points="50,22 50,50" {...B} />
      <polyline points="50,50 44,82" {...B} />
      <polyline points="50,50 56,82" {...B} />
      <line x1="50" y1="28" x2="50" y2="38" {...W_} />
    </Icon>
  ),
  rdl: (
    <Icon label="Start: standing, weights at thighs">
      {H(50, 14)}
      <polyline points="50,22 50,52" {...B} />
      <polyline points="50,52 46,84" {...B} />
      <polyline points="50,52 54,84" {...B} />
      <polyline points="48,30 46,54" {...B} />
      <line x1="40" y1="58" x2="54" y2="58" {...W_} />
    </Icon>
  ),
  legext: (
    <Icon label="Start: shin down under pad">
      <line x1="24" y1="88" x2="60" y2="88" {...B} strokeWidth="4" opacity="0.5" />
      {H(38, 26)}
      <polyline points="40,34 44,58" {...B} />
      <polyline points="44,58 64,60" {...B} />
      <polyline points="64,60 66,82" {...B} />
      <circle cx="67" cy="85" r="4" fill={ACCENT} stroke="none" />
    </Icon>
  ),
  legcurl: (
    <Icon label="Start: leg extended before curling">
      <line x1="24" y1="88" x2="60" y2="88" {...B} strokeWidth="4" opacity="0.5" />
      {H(38, 26)}
      <polyline points="40,34 44,58" {...B} />
      <polyline points="44,58 66,58" {...B} />
      <polyline points="66,58 84,52" {...B} />
      <circle cx="86" cy="51" r="4" fill={ACCENT} stroke="none" />
    </Icon>
  ),
  calf: (
    <Icon label="Start: feet flat">
      {H(50, 14)}
      <polyline points="50,22 50,52" {...B} />
      <polyline points="50,52 45,82" {...B} />
      <polyline points="50,52 55,82" {...B} />
      <polyline points="41,82 49,82" {...B} strokeWidth="4" />
      <polyline points="51,82 59,82" {...B} strokeWidth="4" />
      <line x1="36" y1="42" x2="36" y2="52" {...W_} />
      <line x1="64" y1="42" x2="64" y2="52" {...W_} />
      <line x1="30" y1="84" x2="70" y2="84" {...B} strokeWidth="3" opacity="0.5" />
    </Icon>
  ),
  latpull: (
    <Icon label="Finish: bar pulled to upper chest">
      <line x1="36" y1="38" x2="64" y2="38" {...W_} />
      {H(50, 22)}
      <polyline points="50,30 50,58" {...B} />
      <polyline points="46,32 40,38" {...B} />
      <polyline points="54,32 60,38" {...B} />
      <polyline points="50,58 64,60 64,84" {...B} />
      <polyline points="50,58 38,60 38,84" {...B} />
    </Icon>
  ),
  row: (
    <Icon label="Start: arms extended forward">
      {H(36, 32)}
      <polyline points="40,40 42,62" {...B} />
      <polyline points="42,62 70,64" {...B} />
      <polyline points="70,64 76,58" {...B} strokeWidth="4" />
      <polyline points="44,44 66,46" {...B} />
      <line x1="88" y1="46" x2="70" y2="46" {...B} strokeWidth="2" opacity="0.6" />
      <line x1="68" y1="41" x2="68" y2="51" {...W_} />
    </Icon>
  ),
  dbrow: (
    <Icon label="Finish: dumbbell rowed to ribs">
      <line x1="56" y1="66" x2="88" y2="66" {...B} strokeWidth="4" opacity="0.5" />
      {H(26, 34)}
      <polyline points="33,38 56,42" {...B} />
      <polyline points="52,42 64,64" {...B} />
      <polyline points="56,42 60,84" {...B} />
      <polyline points="42,44 38,52" {...B} />
      <line x1="32" y1="52" x2="44" y2="52" {...W_} />
    </Icon>
  ),
  curl: (
    <Icon label="Start: arm extended down">
      {H(46, 18)}
      <polyline points="46,26 46,56" {...B} />
      <polyline points="46,56 40,84" {...B} />
      <polyline points="46,56 52,84" {...B} />
      <polyline points="46,34 48,52" {...B} />
      <line x1="42" y1="55" x2="54" y2="55" {...W_} />
    </Icon>
  ),
  facepull: (
    <Icon label="Start: arms extended toward cable">
      <line x1="88" y1="28" x2="72" y2="29" {...B} strokeWidth="2" opacity="0.6" />
      {H(42, 26)}
      <polyline points="42,34 42,60" {...B} />
      <polyline points="42,60 36,86" {...B} />
      <polyline points="42,60 48,86" {...B} />
      <polyline points="44,36 58,32 68,29" {...B} />
      <line x1="68" y1="24" x2="68" y2="34" {...W_} />
    </Icon>
  ),
  lunge: (
    <Icon label="Start: standing with dumbbells">
      {H(44, 16)}
      <polyline points="44,24 44,52" {...B} />
      <polyline points="44,52 40,84" {...B} />
      <polyline points="44,52 48,84" {...B} />
      <line x1="34" y1="46" x2="34" y2="56" {...W_} />
      <line x1="54" y1="46" x2="54" y2="56" {...W_} />
    </Icon>
  ),
  sumo: (
    <Icon label="Start: wide stance, dumbbell hanging">
      {H(50, 14)}
      <polyline points="50,22 50,48" {...B} />
      <polyline points="50,48 36,84" {...B} />
      <polyline points="50,48 64,84" {...B} />
      <polyline points="48,30 50,52" {...B} />
      <line x1="50" y1="56" x2="50" y2="66" {...W_} />
    </Icon>
  ),
  dips: (
    <Icon label="Start: elbows bent, body lowered">
      <line x1="26" y1="42" x2="26" y2="60" {...B} strokeWidth="4" opacity="0.5" />
      <line x1="74" y1="42" x2="74" y2="60" {...B} strokeWidth="4" opacity="0.5" />
      {H(50, 32)}
      <polyline points="50,40 50,62" {...B} />
      <polyline points="48,44 38,38 28,42" {...B} />
      <polyline points="52,44 62,38 72,42" {...B} />
      <polyline points="50,62 44,72 50,82" {...B} />
    </Icon>
  ),
  vkr: (
    <Icon label="Start: legs hanging straight down">
      <line x1="66" y1="26" x2="66" y2="80" {...B} strokeWidth="4" opacity="0.5" />
      <line x1="34" y1="34" x2="58" y2="34" {...W_} />
      {H(44, 20)}
      <polyline points="46,28 48,52" {...B} />
      <polyline points="48,52 46,80" {...B} />
    </Icon>
  ),
  pushup: (
    <Icon label="Start: chest lowered near the floor">
      <line x1="14" y1="82" x2="90" y2="82" {...B} strokeWidth="3" opacity="0.5" />
      {H(22, 60)}
      <polyline points="30,64 76,74" {...B} />
      <polyline points="34,66 26,74 34,80" {...B} />
      <polyline points="76,74 82,80" {...B} />
    </Icon>
  ),
  cablecrunch: (
    <Icon label="Start: kneeling tall, rope behind head">
      <line x1="72" y1="8" x2="58" y2="26" {...B} strokeWidth="2" opacity="0.6" />
      {H(46, 26)}
      <polyline points="46,34 46,54" {...B} />
      <polyline points="46,54 46,74" {...B} />
      <polyline points="46,74 62,78" {...B} />
      <polyline points="46,38 54,30" {...B} />
      <line x1="52" y1="24" x2="62" y2="28" {...W_} />
    </Icon>
  ),
  russtwist: (
    <Icon label="Start: plate held to the other side">
      {H(42, 32)}
      <polyline points="46,38 52,58" {...B} />
      <polyline points="52,58 66,48 76,52" {...B} />
      <polyline points="46,44 32,40" {...B} />
      <circle cx="26" cy="38" r="5.5" fill={ACCENT} stroke="none" />
    </Icon>
  ),
  deadbug: (
    <Icon label="Start: arms up, knees bent over hips">
      <line x1="12" y1="80" x2="90" y2="80" {...B} strokeWidth="3" opacity="0.5" />
      {H(20, 72)}
      <polyline points="28,74 56,74" {...B} />
      <polyline points="36,74 36,56" {...B} />
      <polyline points="44,74 44,56" {...B} />
      <polyline points="56,74 58,58 68,60" {...B} />
    </Icon>
  ),
};

// For these, the main icon is the start and FRAME2 is the finish
export const REVERSED = new Set(["latpull", "dbrow"]);

// ---------- Muscle maps (like the stickers on gym machines) ----------
const MUSCLE_SHAPES = {
  chest: (
    <>
      <ellipse cx="44.5" cy="29" rx="4.5" ry="3.5" />
      <ellipse cx="55.5" cy="29" rx="4.5" ry="3.5" />
    </>
  ),
  upperChest: (
    <>
      <ellipse cx="44.5" cy="26.5" rx="4.5" ry="3" />
      <ellipse cx="55.5" cy="26.5" rx="4.5" ry="3" />
    </>
  ),
  delts: (
    <>
      <circle cx="37" cy="24" r="4" />
      <circle cx="63" cy="24" r="4" />
    </>
  ),
  biceps: (
    <>
      <circle cx="33.5" cy="34" r="3.5" />
      <circle cx="66.5" cy="34" r="3.5" />
    </>
  ),
  triceps: (
    <>
      <circle cx="32.5" cy="37" r="3.5" />
      <circle cx="67.5" cy="37" r="3.5" />
    </>
  ),
  abs: <ellipse cx="50" cy="42" rx="5" ry="8" />,
  quads: (
    <>
      <ellipse cx="43" cy="66" rx="4" ry="9" />
      <ellipse cx="57" cy="66" rx="4" ry="9" />
    </>
  ),
  innerThigh: (
    <>
      <ellipse cx="46.5" cy="62" rx="2.5" ry="6" />
      <ellipse cx="53.5" cy="62" rx="2.5" ry="6" />
    </>
  ),
  hamstrings: (
    <>
      <ellipse cx="43" cy="67" rx="4" ry="9" />
      <ellipse cx="57" cy="67" rx="4" ry="9" />
    </>
  ),
  glutes: (
    <>
      <ellipse cx="45" cy="53" rx="4" ry="3.5" />
      <ellipse cx="55" cy="53" rx="4" ry="3.5" />
    </>
  ),
  calves: (
    <>
      <ellipse cx="42.5" cy="79" rx="3" ry="6" />
      <ellipse cx="57.5" cy="79" rx="3" ry="6" />
    </>
  ),
  lats: (
    <>
      <ellipse cx="43" cy="38" rx="3.5" ry="7" />
      <ellipse cx="57" cy="38" rx="3.5" ry="7" />
    </>
  ),
  midBack: <ellipse cx="50" cy="32" rx="6" ry="5" />,
  traps: <ellipse cx="50" cy="23" rx="7" ry="3.5" />,
  obliques: (
    <>
      <ellipse cx="43" cy="44" rx="2.5" ry="5.5" />
      <ellipse cx="57" cy="44" rx="2.5" ry="5.5" />
    </>
  ),
};

export const MUSCLE_MAP = {
  bench: { view: "FRONT", parts: ["chest", "triceps"] },
  incline: { view: "FRONT", parts: ["upperChest", "delts"] },
  ohp: { view: "FRONT", parts: ["delts", "triceps"] },
  latraise: { view: "FRONT", parts: ["delts"] },
  pushdown: { view: "BACK", parts: ["triceps"] },
  dips: { view: "FRONT", parts: ["chest", "triceps"] },
  goblet: { view: "FRONT", parts: ["quads", "glutes"] },
  rdl: { view: "BACK", parts: ["hamstrings", "glutes"] },
  legext: { view: "FRONT", parts: ["quads"] },
  legcurl: { view: "BACK", parts: ["hamstrings"] },
  calf: { view: "BACK", parts: ["calves"] },
  plank: { view: "FRONT", parts: ["abs"] },
  vkr: { view: "FRONT", parts: ["abs"] },
  latpull: { view: "BACK", parts: ["lats", "biceps"] },
  row: { view: "BACK", parts: ["midBack", "lats"] },
  dbrow: { view: "BACK", parts: ["lats"] },
  curl: { view: "FRONT", parts: ["biceps"] },
  facepull: { view: "BACK", parts: ["delts", "traps"] },
  lunge: { view: "FRONT", parts: ["quads", "glutes"] },
  sumo: { view: "FRONT", parts: ["quads", "innerThigh"] },
  treadmill: { view: "BACK", parts: ["calves", "glutes"] },
  cablecrunch: { view: "FRONT", parts: ["abs"] },
  russtwist: { view: "FRONT", parts: ["obliques", "abs"] },
  deadbug: { view: "FRONT", parts: ["abs"] },
  sideplank: { view: "FRONT", parts: ["obliques"] },
  pushup: { view: "FRONT", parts: ["chest", "triceps"] },
};

export const MuscleMap = ({ iconKey }) => {
  const m = MUSCLE_MAP[iconKey];
  if (!m) return null;
  return (
    <Icon label={`Muscles worked: ${m.parts.join(", ")}`}>
      <g fill="#3A3E43" stroke="none">
        <circle cx="50" cy="11" r="6" />
        <path d="M39,21 Q50,17 61,21 L59,52 Q50,56 41,52 Z" />
      </g>
      <line x1="37" y1="24" x2="30" y2="47" stroke="#3A3E43" strokeWidth="7" strokeLinecap="round" />
      <line x1="63" y1="24" x2="70" y2="47" stroke="#3A3E43" strokeWidth="7" strokeLinecap="round" />
      <line x1="44" y1="55" x2="42" y2="88" stroke="#3A3E43" strokeWidth="8" strokeLinecap="round" />
      <line x1="56" y1="55" x2="58" y2="88" stroke="#3A3E43" strokeWidth="8" strokeLinecap="round" />
      <g fill={ACCENT} stroke="none" opacity="0.95">
        {m.parts.map((p) => (
          <g key={p}>{MUSCLE_SHAPES[p]}</g>
        ))}
      </g>
      <text x="50" y="99" fontSize="9" fill="#8B8E93" textAnchor="middle" fontFamily="inherit">
        {m.view}
      </text>
    </Icon>
  );
};

export const FrameArrow = () => (
  <svg viewBox="0 0 24 24" width="18" height="18" style={{ flexShrink: 0, alignSelf: "center" }}>
    <path d="M5,12 L17,12 M12,7 L17,12 L12,17" fill="none" stroke={ACCENT} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

// ---------- v2 additions: CrossFit / strength / mobility diagrams ----------
Object.assign(ICONS, {
  kbswing: (
    <Icon label="Kettlebell swing: hinge at hips, swing bell to chest height">
      {H(40, 18)}
      <polyline points="42,26 46,50" {...B} />
      <polyline points="46,50 36,66 38,86" {...B} />
      <polyline points="46,50 56,66 58,86" {...B} />
      <polyline points="44,34 70,36" {...B} />
      <circle cx="76" cy="36" r="6" fill={ACCENT} stroke="none" />
      <path d="M62,58 Q84,50 80,30 M74,32 L80,30 L82,37" {...AR} />
    </Icon>
  ),
  burpee: (
    <Icon label="Burpee: drop to a push-up, then jump up with arms overhead">
      {H(50, 16)}
      <polyline points="50,24 50,50" {...B} />
      <polyline points="50,50 42,72" {...B} />
      <polyline points="50,50 58,72" {...B} />
      <polyline points="46,30 36,14" {...B} />
      <polyline points="54,30 64,14" {...B} />
      <line x1="30" y1="86" x2="70" y2="86" {...B} strokeWidth="3" opacity="0.5" />
      <path d="M82,40 L82,22 M78,27 L82,22 L86,27" {...AR} />
    </Icon>
  ),
  boxjump: (
    <Icon label="Box jump: jump and land softly on top of the box">
      <rect x="44" y="56" width="42" height="30" rx="2" fill="none" stroke="currentColor" strokeWidth="4" opacity="0.5" />
      {H(62, 14)}
      <polyline points="62,22 62,40" {...B} />
      <polyline points="62,40 54,50 56,56" {...B} />
      <polyline points="62,40 70,50 70,56" {...B} />
      <polyline points="58,28 50,36" {...B} />
      <polyline points="66,28 74,36" {...B} />
      <path d="M20,80 Q22,50 40,40 M32,40 L40,40 L38,48" {...AR} />
    </Icon>
  ),
  wallball: (
    <Icon label="Wall ball: squat, then drive up and throw the ball to the wall target">
      <line x1="86" y1="10" x2="86" y2="90" {...B} strokeWidth="4" opacity="0.5" />
      {H(44, 18)}
      <polyline points="44,26 44,52" {...B} />
      <polyline points="44,52 38,82" {...B} />
      <polyline points="44,52 50,82" {...B} />
      <polyline points="44,32 60,24" {...B} />
      <circle cx="70" cy="18" r="7" fill={ACCENT} stroke="none" />
      <path d="M62,40 Q76,36 80,22 M74,24 L80,22 L80,30" {...AR} />
    </Icon>
  ),
  thruster: (
    <Icon label="Thruster: front squat, then press the weight overhead in one move">
      {H(50, 22)}
      <polyline points="50,30 50,56" {...B} />
      <polyline points="50,56 42,84" {...B} />
      <polyline points="50,56 58,84" {...B} />
      <polyline points="46,34 40,18" {...B} />
      <polyline points="54,34 60,18" {...B} />
      <line x1="34" y1="16" x2="44" y2="14" {...W_} />
      <line x1="56" y1="14" x2="66" y2="16" {...W_} />
      <path d="M80,44 L80,24 M76,29 L80,24 L84,29" {...AR} />
    </Icon>
  ),
  rowing: (
    <Icon label="Rowing machine: drive with the legs, then pull the handle to the ribs">
      <line x1="14" y1="76" x2="90" y2="76" {...B} strokeWidth="4" opacity="0.5" />
      {H(36, 34)}
      <polyline points="40,42 44,64" {...B} />
      <polyline points="44,64 66,66" {...B} />
      <polyline points="66,66 74,60" {...B} strokeWidth="4" />
      <polyline points="42,46 54,52" {...B} />
      <line x1="54" y1="47" x2="54" y2="57" {...W_} />
      <line x1="56" y1="52" x2="88" y2="52" {...B} strokeWidth="2" opacity="0.6" />
      <path d="M74,40 L58,38 M64,34 L58,38 L64,43" {...AR} />
    </Icon>
  ),
  jumprope: (
    <Icon label="Jump rope: small quick hops, wrists turn the rope">
      <path d="M26,40 Q50,96 74,40" fill="none" stroke={ACCENT} strokeWidth="3" strokeLinecap="round" />
      {H(50, 16)}
      <polyline points="50,24 50,50" {...B} />
      <polyline points="50,50 44,68 46,78" {...B} />
      <polyline points="50,50 56,68 54,78" {...B} />
      <polyline points="46,30 30,40" {...B} />
      <polyline points="54,30 70,40" {...B} />
      <line x1="30" y1="86" x2="70" y2="86" {...B} strokeWidth="3" opacity="0.5" />
    </Icon>
  ),
  deadlift: (
    <Icon label="Deadlift: stand tall with the bar, hips and knees locked out">
      {H(50, 14)}
      <polyline points="50,22 50,52" {...B} />
      <polyline points="50,52 46,84" {...B} />
      <polyline points="50,52 54,84" {...B} />
      <polyline points="48,30 46,58" {...B} />
      <line x1="30" y1="60" x2="70" y2="60" {...W_} />
      <rect x="24" y="52" width="6" height="16" rx="2" fill={ACCENT} stroke="none" />
      <rect x="70" y="52" width="6" height="16" rx="2" fill={ACCENT} stroke="none" />
      <path d="M84,50 L84,32 M80,37 L84,32 L88,37" {...AR} />
    </Icon>
  ),
  pullup: (
    <Icon label="Pull-up: pull until the chin clears the bar">
      <line x1="24" y1="18" x2="76" y2="18" {...W_} />
      {H(50, 24)}
      <polyline points="50,32 50,58" {...B} />
      <polyline points="46,34 38,20" {...B} />
      <polyline points="54,34 62,20" {...B} />
      <polyline points="50,58 44,80" {...B} />
      <polyline points="50,58 56,80" {...B} />
      <path d="M84,46 L84,28 M80,33 L84,28 L88,33" {...AR} />
    </Icon>
  ),
  stretch: (
    <Icon label="Stretch: ease into the position and hold, breathing slowly">
      <line x1="12" y1="84" x2="90" y2="84" {...B} strokeWidth="3" opacity="0.5" />
      {H(44, 30)}
      <polyline points="46,38 54,58" {...B} />
      <polyline points="54,58 40,70 40,84" {...B} />
      <polyline points="54,58 72,68 84,84" {...B} />
      <polyline points="48,42 34,50" {...B} />
      <path d="M22,60 L30,64" {...AR} strokeDasharray="2 5" />
    </Icon>
  ),
});

Object.assign(FRAME2, {
  kbswing: (
    <Icon label="Start: hinge, bell swings back between the legs">
      {H(30, 30)}
      <polyline points="36,36 56,48" {...B} />
      <polyline points="56,48 46,66 44,86" {...B} />
      <polyline points="56,48 66,66 68,86" {...B} />
      <polyline points="42,40 56,60" {...B} />
      <circle cx="60" cy="66" r="6" fill={ACCENT} stroke="none" />
    </Icon>
  ),
  burpee: (
    <Icon label="Start: chest to the floor in a push-up position">
      <line x1="14" y1="82" x2="90" y2="82" {...B} strokeWidth="3" opacity="0.5" />
      {H(22, 60)}
      <polyline points="30,64 76,74" {...B} />
      <polyline points="34,66 26,74 34,80" {...B} />
      <polyline points="76,74 82,80" {...B} />
    </Icon>
  ),
  boxjump: (
    <Icon label="Start: standing in front of the box, knees loaded">
      <rect x="54" y="56" width="32" height="30" rx="2" fill="none" stroke="currentColor" strokeWidth="4" opacity="0.5" />
      {H(30, 30)}
      <polyline points="30,38 32,58" {...B} />
      <polyline points="32,58 24,72 26,86" {...B} />
      <polyline points="32,58 40,72 40,86" {...B} />
      <polyline points="30,44 20,56" {...B} />
    </Icon>
  ),
  wallball: (
    <Icon label="Start: squat holding the ball at the chest">
      <line x1="86" y1="10" x2="86" y2="90" {...B} strokeWidth="4" opacity="0.5" />
      {H(44, 24)}
      <polyline points="44,32 44,50" {...B} />
      <polyline points="44,50 30,62 30,84" {...B} />
      <polyline points="44,50 58,62 58,84" {...B} />
      <circle cx="46" cy="42" r="7" fill={ACCENT} stroke="none" />
    </Icon>
  ),
  thruster: (
    <Icon label="Start: front squat, weight at the shoulders">
      {H(50, 22)}
      <polyline points="50,30 50,48" {...B} />
      <polyline points="50,48 36,60 36,84" {...B} />
      <polyline points="50,48 64,60 64,84" {...B} />
      <polyline points="46,34 40,32" {...B} />
      <polyline points="54,34 60,32" {...B} />
      <line x1="32" y1="30" x2="42" y2="29" {...W_} />
      <line x1="58" y1="29" x2="68" y2="30" {...W_} />
    </Icon>
  ),
  rowing: (
    <Icon label="Start: knees bent, arms reaching forward">
      <line x1="14" y1="76" x2="90" y2="76" {...B} strokeWidth="4" opacity="0.5" />
      {H(46, 36)}
      <polyline points="48,44 50,64" {...B} />
      <polyline points="50,64 62,54 70,70" {...B} />
      <polyline points="50,48 70,50" {...B} />
      <line x1="72" y1="45" x2="72" y2="55" {...W_} />
      <line x1="74" y1="50" x2="88" y2="50" {...B} strokeWidth="2" opacity="0.6" />
    </Icon>
  ),
  deadlift: (
    <Icon label="Start: hinge down, bar at the shins, back flat">
      {H(28, 36)}
      <polyline points="35,40 58,52" {...B} />
      <polyline points="58,52 56,68 60,86" {...B} />
      <polyline points="40,44 42,72" {...B} />
      <line x1="28" y1="74" x2="60" y2="74" {...W_} />
      <rect x="22" y="66" width="6" height="16" rx="2" fill={ACCENT} stroke="none" />
      <rect x="60" y="66" width="6" height="16" rx="2" fill={ACCENT} stroke="none" />
    </Icon>
  ),
  pullup: (
    <Icon label="Start: hanging with straight arms">
      <line x1="24" y1="14" x2="76" y2="14" {...W_} />
      {H(50, 34)}
      <polyline points="50,42 50,66" {...B} />
      <polyline points="46,44 40,16" {...B} />
      <polyline points="54,44 60,16" {...B} />
      <polyline points="50,66 46,86" {...B} />
      <polyline points="50,66 54,86" {...B} />
    </Icon>
  ),
});

Object.assign(MUSCLE_MAP, {
  kbswing: { view: "BACK", parts: ["hamstrings", "glutes"] },
  burpee: { view: "FRONT", parts: ["chest", "quads"] },
  boxjump: { view: "FRONT", parts: ["quads", "calves"] },
  wallball: { view: "FRONT", parts: ["quads", "delts"] },
  thruster: { view: "FRONT", parts: ["quads", "delts"] },
  rowing: { view: "BACK", parts: ["lats", "midBack"] },
  jumprope: { view: "BACK", parts: ["calves"] },
  deadlift: { view: "BACK", parts: ["hamstrings", "glutes"] },
  pullup: { view: "BACK", parts: ["lats", "biceps"] },
  stretch: { view: "BACK", parts: ["hamstrings", "glutes"] },
});

// ---------- v3: one diagram per exercise (no more shared keys) ----------
const FLOOR = <line x1="10" y1="84" x2="90" y2="84" {...B} strokeWidth="3" opacity="0.5" />;
const PLATE = (x, y, h = 16) => <rect x={x} y={y} width="6" height={h} rx="2" fill={ACCENT} stroke="none" />;
const HOLD = (x1, y1, x2, y2) => <path d={`M${x1},${y1} L${x2},${y2}`} {...AR} strokeDasharray="2 5" />;

Object.assign(ICONS, {
  arnold: (
    <Icon label="Arnold press: palms start facing you, rotate out while pressing overhead">
      {H(50, 24)}
      <polyline points="50,32 50,58" {...B} />
      <polyline points="50,58 64,60 64,84" {...B} />
      <polyline points="50,58 40,60 40,84" {...B} />
      <polyline points="46,36 38,20" {...B} />
      <polyline points="54,36 62,20" {...B} />
      <line x1="32" y1="18" x2="42" y2="16" {...W_} />
      <line x1="58" y1="16" x2="68" y2="18" {...W_} />
      <path d="M78,40 Q90,30 82,14 M80,22 L82,14 L88,20" {...AR} />
      <path d="M22,40 Q10,30 18,14 M20,22 L18,14 L12,20" {...AR} />
    </Icon>
  ),
  legraise: (
    <Icon label="Lying leg raise: legs straight, lift them to vertical, lower slowly">
      {FLOOR}
      {H(18, 74)}
      <polyline points="26,76 56,76" {...B} />
      <polyline points="30,76 46,76" {...B} strokeWidth="3" />
      <polyline points="56,76 58,50 60,32" {...B} />
      <polyline points="58,76 62,50 64,32" {...B} strokeWidth="4" opacity="0.6" />
      <path d="M80,72 L80,44 M76,49 L80,44 L84,49" {...AR} />
    </Icon>
  ),
  bbrow: (
    <Icon label="Barbell row: hinge forward, pull the bar to your waist">
      {H(24, 34)}
      <polyline points="31,38 56,48" {...B} />
      <polyline points="56,48 58,84" {...B} />
      <polyline points="56,48 50,84" {...B} strokeWidth="4" opacity="0.6" />
      <polyline points="40,42 40,60" {...B} />
      <line x1="28" y1="60" x2="52" y2="60" {...W_} />
      {PLATE(22, 52)}
      {PLATE(52, 52)}
      <path d="M74,66 L74,48 M70,53 L74,48 L78,53" {...AR} />
    </Icon>
  ),
  hammer: (
    <Icon label="Hammer curl: thumbs up, curl the dumbbell without turning the wrist">
      {H(46, 18)}
      <polyline points="46,26 46,56" {...B} />
      <polyline points="46,56 40,84" {...B} />
      <polyline points="46,56 52,84" {...B} />
      <polyline points="46,34 50,48" {...B} />
      <polyline points="50,48 60,38" {...B} />
      <line x1="62" y1="30" x2="62" y2="42" {...W_} />
      <path d="M78,52 Q84,42 76,32 M82,38 L76,32 L76,40" {...AR} />
    </Icon>
  ),
  stepup: (
    <Icon label="Step-up: drive through the front foot to stand on the box">
      <rect x="52" y="52" width="36" height="32" rx="2" fill="none" stroke="currentColor" strokeWidth="4" opacity="0.5" />
      {H(44, 14)}
      <polyline points="44,22 46,46" {...B} />
      <polyline points="46,46 60,52 66,52" {...B} />
      <polyline points="46,46 36,64 34,84" {...B} />
      <line x1="32" y1="38" x2="32" y2="48" {...W_} />
      <line x1="58" y1="36" x2="58" y2="46" {...W_} />
      <path d="M76,44 L76,26 M72,31 L76,26 L80,31" {...AR} />
    </Icon>
  ),
  running: (
    <Icon label="Running: relaxed upright stride, land under your hips">
      {FLOOR}
      {H(54, 16)}
      <polyline points="54,24 50,48" {...B} />
      <polyline points="50,48 62,60 70,76" {...B} />
      <polyline points="50,48 38,58 28,72" {...B} />
      <polyline points="52,32 64,40" {...B} />
      <polyline points="52,32 40,38" {...B} />
      <path d="M72,28 L88,28 M83,23 L88,28 L83,33" {...AR} />
    </Icon>
  ),
  cleanpress: (
    <Icon label="Clean and press: pull the bar to your shoulders, then press it overhead">
      {H(50, 24)}
      <polyline points="50,32 50,58" {...B} />
      <polyline points="50,58 44,84" {...B} />
      <polyline points="50,58 56,84" {...B} />
      <polyline points="46,34 42,14" {...B} />
      <polyline points="54,34 58,14" {...B} />
      <line x1="28" y1="12" x2="72" y2="12" {...W_} />
      {PLATE(22, 6, 12)}
      {PLATE(72, 6, 12)}
      <path d="M86,42 L86,22 M82,27 L86,22 L90,27" {...AR} />
    </Icon>
  ),
  chestfly: (
    <Icon label="Chest fly: arms slightly bent, bring the weights together over your chest">
      <line x1="16" y1="76" x2="84" y2="76" {...B} strokeWidth="4" opacity="0.5" />
      {H(24, 66)}
      <polyline points="32,68 62,68" {...B} />
      <polyline points="62,68 72,78 72,90" {...B} />
      <polyline points="42,68 44,48" {...B} />
      <polyline points="46,68 52,48" {...B} />
      <line x1="42" y1="40" x2="42" y2="50" {...W_} />
      <line x1="54" y1="40" x2="54" y2="50" {...W_} />
      <path d="M22,44 Q26,34 36,36 M30,33 L36,36 L31,40" {...AR} />
      <path d="M76,44 Q72,34 62,36 M68,33 L62,36 L67,40" {...AR} />
    </Icon>
  ),
  ohtri: (
    <Icon label="Overhead tricep extension: elbows by your ears, straighten the arms">
      {H(50, 22)}
      <polyline points="50,30 50,58" {...B} />
      <polyline points="50,58 64,60 64,84" {...B} />
      <polyline points="50,58 40,60 40,84" {...B} />
      <polyline points="46,34 46,14" {...B} />
      <polyline points="54,34 54,14" {...B} />
      <line x1="42" y1="10" x2="58" y2="10" {...W_} />
      <path d="M78,34 L78,14 M74,19 L78,14 L82,19" {...AR} />
    </Icon>
  ),
  reardelt: (
    <Icon label="Rear delt fly: hinge forward, raise the dumbbells out wide">
      {H(50, 30)}
      <polyline points="50,38 50,56" {...B} />
      <polyline points="50,56 44,84" {...B} />
      <polyline points="50,56 56,84" {...B} />
      <polyline points="50,42 26,40" {...B} />
      <polyline points="50,42 74,40" {...B} />
      <line x1="20" y1="34" x2="20" y2="46" {...W_} />
      <line x1="80" y1="34" x2="80" y2="46" {...W_} />
      <path d="M22,62 Q12,54 16,42 M14,49 L16,42 L22,46" {...AR} />
      <path d="M78,62 Q88,54 84,42 M86,49 L84,42 L78,46" {...AR} />
    </Icon>
  ),
  shrug: (
    <Icon label="Shrug: lift the shoulders straight up toward your ears">
      {H(50, 14)}
      <line x1="38" y1="24" x2="62" y2="24" {...B} />
      <polyline points="50,24 50,54" {...B} />
      <polyline points="50,54 44,84" {...B} />
      <polyline points="50,54 56,84" {...B} />
      <polyline points="40,26 38,56" {...B} />
      <polyline points="60,26 62,56" {...B} />
      <line x1="38" y1="56" x2="38" y2="68" {...W_} />
      <line x1="62" y1="56" x2="62" y2="68" {...W_} />
      <path d="M26,36 L26,22 M22,27 L26,22 L30,27" {...AR} />
      <path d="M74,36 L74,22 M70,27 L74,22 L78,27" {...AR} />
    </Icon>
  ),
  hipthrust: (
    <Icon label="Hip thrust: shoulders on the bench, drive the hips up until the body is straight">
      <line x1="8" y1="52" x2="32" y2="52" {...B} strokeWidth="4" opacity="0.5" />
      <line x1="12" y1="52" x2="12" y2="84" {...B} strokeWidth="3" opacity="0.5" />
      {FLOOR}
      {H(16, 40)}
      <polyline points="24,44 56,46" {...B} />
      <polyline points="56,46 72,58 74,84" {...B} />
      <circle cx="54" cy="36" r="6" fill={ACCENT} stroke="none" />
      <path d="M44,72 L44,56 M40,61 L44,56 L48,61" {...AR} />
    </Icon>
  ),
  legpress: (
    <Icon label="Leg press: push the sled away until the legs are nearly straight">
      <line x1="12" y1="74" x2="30" y2="40" {...B} strokeWidth="4" opacity="0.5" />
      {FLOOR}
      {H(32, 36)}
      <polyline points="38,42 52,62" {...B} />
      <polyline points="52,62 72,46 86,38" {...B} />
      <polyline points="52,62 70,50 84,42" {...B} strokeWidth="4" opacity="0.6" />
      <line x1="84" y1="28" x2="92" y2="44" {...W_} />
      <path d="M62,26 L80,18 M74,15 L80,18 L77,24" {...AR} />
    </Icon>
  ),
  airsquat: (
    <Icon label="Air squat: arms forward for balance, sit down until thighs are parallel">
      {H(44, 18)}
      <polyline points="44,26 46,48" {...B} />
      <polyline points="46,48 32,60 32,84" {...B} />
      <polyline points="46,48 62,60 62,84" {...B} />
      <polyline points="44,32 72,30" {...B} />
      <path d="M84,50 L84,68 M80,63 L84,68 L88,63" {...AR} />
    </Icon>
  ),
  situp: (
    <Icon label="Sit-up: knees bent, curl all the way up to sitting">
      {FLOOR}
      {H(34, 38)}
      <polyline points="38,46 52,74" {...B} />
      <polyline points="52,74 66,58 78,82" {...B} />
      <polyline points="40,50 54,54" {...B} />
      <path d="M16,72 Q14,52 26,44 M18,46 L26,44 L24,52" {...AR} />
    </Icon>
  ),
  expsitup: (
    <Icon label="Explosive sit-up: throw the arms forward and sit up fast, reaching past the knees">
      {FLOOR}
      {H(40, 30)}
      <polyline points="46,36 52,72" {...B} />
      <polyline points="52,72 66,58 78,82" {...B} />
      <polyline points="44,42 74,42" {...B} />
      <path d="M12,44 L22,44 M10,52 L20,52 M12,60 L22,60" stroke={ACCENT} strokeWidth="2.5" strokeLinecap="round" />
      <path d="M22,76 Q16,50 34,36 M26,38 L34,36 L32,44" {...AR} />
    </Icon>
  ),
  assaultbike: (
    <Icon label="Assault bike: push and pull the handles while pedalling hard">
      <circle cx="26" cy="60" r="13" fill="none" stroke="currentColor" strokeWidth="3" opacity="0.5" />
      <path d="M26,47 L26,73 M13,60 L39,60 M17,51 L35,69 M35,51 L17,69" stroke="currentColor" strokeWidth="2" opacity="0.4" />
      {FLOOR}
      {H(62, 22)}
      <polyline points="62,30 60,54" {...B} />
      <polyline points="60,54 50,66 54,80" {...B} />
      <polyline points="60,54 70,68 64,84" {...B} />
      <polyline points="60,36 44,30" {...B} />
      <line x1="40" y1="26" x2="44" y2="34" {...W_} />
      <path d="M78,42 L88,36 M86,30 L88,36 L82,38" {...AR} />
    </Icon>
  ),
  cycle: (
    <Icon label="Cycling: steady pedalling, light grip on the bars">
      <circle cx="24" cy="74" r="10" fill="none" stroke="currentColor" strokeWidth="3" opacity="0.5" />
      <circle cx="76" cy="74" r="10" fill="none" stroke="currentColor" strokeWidth="3" opacity="0.5" />
      <polyline points="24,74 46,52 70,50 76,74" fill="none" stroke="currentColor" strokeWidth="2.5" opacity="0.5" />
      <polyline points="46,52 50,72" fill="none" stroke="currentColor" strokeWidth="2.5" opacity="0.5" />
      {H(58, 22)}
      <polyline points="58,30 50,52" {...B} />
      <polyline points="50,52 46,64 56,70" {...B} />
      <polyline points="56,38 72,46" {...B} />
      <line x1="70" y1="42" x2="78" y2="46" {...W_} />
      <path d="M82,26 L92,26 M88,22 L92,26 L88,30" {...AR} />
    </Icon>
  ),
  stairs: (
    <Icon label="Stair climber: keep a tall posture, don't lean on the rails">
      <polyline points="10,84 30,84 30,70 50,70 50,56 70,56 70,42 92,42" fill="none" stroke="currentColor" strokeWidth="3" opacity="0.5" />
      {H(52, 18)}
      <polyline points="52,26 52,46" {...B} />
      <polyline points="52,46 64,52 64,56" {...B} />
      <polyline points="52,46 40,60 38,70" {...B} />
      <polyline points="52,32 40,30" {...B} />
      <path d="M78,30 L88,20 M82,20 L88,20 L88,26" {...AR} />
    </Icon>
  ),
  hipflex: (
    <Icon label="Hip flexor stretch: back knee down, push the hips gently forward">
      {FLOOR}
      {H(48, 20)}
      <polyline points="48,28 46,52" {...B} />
      <polyline points="46,52 64,54 64,84" {...B} />
      <polyline points="46,52 34,70 30,82" {...B} />
      <polyline points="30,82 12,82" {...B} />
      <path d="M52,66 L66,66 M62,62 L66,66 L62,70" {...AR} />
      {HOLD(20, 44, 32, 44)}
    </Icon>
  ),
  hamstr: (
    <Icon label="Hamstring stretch: legs straight, fold forward from the hips toward the toes">
      {FLOOR}
      <polyline points="28,80 84,80" {...B} />
      <polyline points="28,78 50,50" {...B} />
      {H(54, 44)}
      <polyline points="44,58 74,74" {...B} />
      <path d="M64,30 Q80,38 82,58 M76,52 L82,58 L84,50" {...AR} />
    </Icon>
  ),
  couch: (
    <Icon label="Couch stretch: back shin up the wall, front foot forward, stay tall">
      <line x1="88" y1="18" x2="88" y2="84" {...B} strokeWidth="4" opacity="0.5" />
      {FLOOR}
      {H(58, 22)}
      <polyline points="58,30 58,56" {...B} />
      <polyline points="58,56 40,60 34,84" {...B} />
      <polyline points="58,56 72,82 84,54" {...B} />
      <path d="M40,44 L28,44 M32,40 L28,44 L32,48" {...AR} />
      {HOLD(66, 40, 76, 40)}
    </Icon>
  ),
  pigeon: (
    <Icon label="Pigeon pose: front leg folded under, back leg straight behind, hips square">
      {FLOOR}
      {H(48, 30)}
      <polyline points="48,38 46,68" {...B} />
      <polyline points="46,68 70,74 90,82" {...B} />
      <polyline points="46,68 38,80 20,80" {...B} />
      <polyline points="46,48 34,72" {...B} />
      <path d="M60,36 Q70,44 66,56 M70,50 L66,56 L60,52" {...AR} />
    </Icon>
  ),
  child: (
    <Icon label="Child's pose: sit back on the heels, arms long, forehead toward the floor">
      {FLOOR}
      <polyline points="62,66 42,66 28,74" {...B} />
      <polyline points="62,66 66,84 82,84" {...B} />
      {H(22, 74)}
      <polyline points="30,76 8,80" {...B} />
      {HOLD(40, 54, 60, 54)}
    </Icon>
  ),
  catcow: (
    <Icon label="Cat-cow: on all fours, round the back up (cat), then sag it down (cow)">
      {FLOOR}
      <polyline points="24,84 28,56" {...B} />
      <polyline points="72,84 68,56" {...B} />
      <path d="M28,56 Q50,34 68,56" {...B} />
      {H(20, 62)}
      <path d="M50,28 L50,18 M46,22 L50,18 L54,22" {...AR} />
    </Icon>
  ),
  thoracic: (
    <Icon label="Thoracic rotation: lie on your side, sweep the top arm open toward the floor behind you">
      {FLOOR}
      {H(14, 72)}
      <polyline points="22,74 52,74" {...B} />
      <polyline points="52,74 66,60 70,80" {...B} />
      <polyline points="30,74 30,44" {...B} />
      <path d="M36,40 Q62,28 74,48 M70,40 L74,48 L66,48" {...AR} />
    </Icon>
  ),
  dislocate: (
    <Icon label="Band shoulder dislocates: arms straight, take the band from the front to behind you">
      {H(50, 16)}
      <polyline points="50,24 50,54" {...B} />
      <polyline points="50,54 44,84" {...B} />
      <polyline points="50,54 56,84" {...B} />
      <polyline points="46,30 36,12" {...B} />
      <polyline points="54,30 64,12" {...B} />
      <path d="M36,12 Q50,4 64,12" fill="none" stroke={ACCENT} strokeWidth="3" strokeLinecap="round" />
      <path d="M76,32 Q88,22 78,8 M78,16 L78,8 L86,12" {...AR} />
    </Icon>
  ),
});

Object.assign(FRAME2, {
  arnold: (
    <Icon label="Start: dumbbells in front of the face, palms toward you">
      {H(50, 24)}
      <polyline points="50,32 50,58" {...B} />
      <polyline points="50,58 64,60 64,84" {...B} />
      <polyline points="50,58 40,60 40,84" {...B} />
      <polyline points="46,36 42,28" {...B} />
      <polyline points="54,36 58,28" {...B} />
      <line x1="40" y1="20" x2="40" y2="30" {...W_} />
      <line x1="60" y1="20" x2="60" y2="30" {...W_} />
    </Icon>
  ),
  legraise: (
    <Icon label="Start: lying flat, legs straight just above the floor">
      {FLOOR}
      {H(18, 74)}
      <polyline points="26,76 56,76" {...B} />
      <polyline points="30,76 46,76" {...B} strokeWidth="3" />
      <polyline points="56,76 86,72" {...B} />
    </Icon>
  ),
  bbrow: (
    <Icon label="Start: hinged, arms hanging straight, bar below the chest">
      {H(24, 34)}
      <polyline points="31,38 56,48" {...B} />
      <polyline points="56,48 58,84" {...B} />
      <polyline points="56,48 50,84" {...B} strokeWidth="4" opacity="0.6" />
      <polyline points="40,42 40,74" {...B} />
      <line x1="28" y1="74" x2="52" y2="74" {...W_} />
      {PLATE(22, 66)}
      {PLATE(52, 66)}
    </Icon>
  ),
  hammer: (
    <Icon label="Start: arm straight down, dumbbell vertical">
      {H(46, 18)}
      <polyline points="46,26 46,56" {...B} />
      <polyline points="46,56 40,84" {...B} />
      <polyline points="46,56 52,84" {...B} />
      <polyline points="46,34 48,52" {...B} />
      <line x1="48" y1="54" x2="48" y2="66" {...W_} />
    </Icon>
  ),
  stepup: (
    <Icon label="Start: standing in front of the box, one foot up on it">
      <rect x="52" y="52" width="36" height="32" rx="2" fill="none" stroke="currentColor" strokeWidth="4" opacity="0.5" />
      {H(34, 22)}
      <polyline points="34,30 36,54" {...B} />
      <polyline points="36,54 56,52 62,52" {...B} />
      <polyline points="36,54 32,84" {...B} />
      <line x1="24" y1="44" x2="24" y2="54" {...W_} />
      <line x1="46" y1="44" x2="46" y2="54" {...W_} />
    </Icon>
  ),
  running: (
    <Icon label="Other stride">
      {FLOOR}
      {H(52, 16)}
      <polyline points="52,24 50,48" {...B} />
      <polyline points="50,48 38,62 30,80" {...B} />
      <polyline points="50,48 62,56 74,64" {...B} />
      <polyline points="50,32 38,40" {...B} />
      <polyline points="50,32 62,38" {...B} />
    </Icon>
  ),
  cleanpress: (
    <Icon label="Start: bar caught on the front of the shoulders, elbows high">
      {H(50, 24)}
      <polyline points="50,32 50,58" {...B} />
      <polyline points="50,58 44,84" {...B} />
      <polyline points="50,58 56,84" {...B} />
      <polyline points="46,36 60,36 58,30" {...B} />
      <line x1="34" y1="32" x2="66" y2="32" {...W_} />
      {PLATE(28, 26, 12)}
      {PLATE(66, 26, 12)}
    </Icon>
  ),
  chestfly: (
    <Icon label="Start: arms open wide, weights level with the chest">
      <line x1="16" y1="76" x2="84" y2="76" {...B} strokeWidth="4" opacity="0.5" />
      {H(24, 66)}
      <polyline points="32,68 62,68" {...B} />
      <polyline points="62,68 72,78 72,90" {...B} />
      <polyline points="44,68 26,56" {...B} />
      <polyline points="46,68 64,54" {...B} />
      <line x1="22" y1="50" x2="22" y2="60" {...W_} />
      <line x1="68" y1="48" x2="68" y2="58" {...W_} />
    </Icon>
  ),
  ohtri: (
    <Icon label="Start: elbows up, the weight lowered behind the head">
      {H(50, 22)}
      <polyline points="50,30 50,58" {...B} />
      <polyline points="50,58 64,60 64,84" {...B} />
      <polyline points="50,58 40,60 40,84" {...B} />
      <polyline points="46,34 46,16 58,24" {...B} />
      <polyline points="54,34 54,16" {...B} />
      <line x1="58" y1="20" x2="68" y2="26" {...W_} />
    </Icon>
  ),
  reardelt: (
    <Icon label="Start: hinged forward, dumbbells hanging under the chest">
      {H(50, 30)}
      <polyline points="50,38 50,56" {...B} />
      <polyline points="50,56 44,84" {...B} />
      <polyline points="50,56 56,84" {...B} />
      <polyline points="50,42 42,62" {...B} />
      <polyline points="50,42 58,62" {...B} />
      <line x1="40" y1="62" x2="40" y2="72" {...W_} />
      <line x1="60" y1="62" x2="60" y2="72" {...W_} />
    </Icon>
  ),
  shrug: (
    <Icon label="Start: shoulders relaxed and down">
      {H(50, 14)}
      <line x1="38" y1="30" x2="62" y2="30" {...B} />
      <polyline points="50,30 50,56" {...B} />
      <polyline points="50,56 44,84" {...B} />
      <polyline points="50,56 56,84" {...B} />
      <polyline points="40,32 38,62" {...B} />
      <polyline points="60,32 62,62" {...B} />
      <line x1="38" y1="62" x2="38" y2="74" {...W_} />
      <line x1="62" y1="62" x2="62" y2="74" {...W_} />
    </Icon>
  ),
  hipthrust: (
    <Icon label="Start: hips low, just above the floor">
      <line x1="8" y1="52" x2="32" y2="52" {...B} strokeWidth="4" opacity="0.5" />
      <line x1="12" y1="52" x2="12" y2="84" {...B} strokeWidth="3" opacity="0.5" />
      {FLOOR}
      {H(16, 40)}
      <polyline points="24,44 50,68" {...B} />
      <polyline points="50,68 70,60 74,84" {...B} />
      <circle cx="48" cy="58" r="6" fill={ACCENT} stroke="none" />
    </Icon>
  ),
  legpress: (
    <Icon label="Start: knees bent, feet flat on the plate">
      <line x1="12" y1="74" x2="30" y2="40" {...B} strokeWidth="4" opacity="0.5" />
      {FLOOR}
      {H(32, 36)}
      <polyline points="38,42 52,62" {...B} />
      <polyline points="52,62 62,48 68,38" {...B} />
      <polyline points="52,62 60,46 66,36" {...B} strokeWidth="4" opacity="0.6" />
      <line x1="66" y1="26" x2="74" y2="42" {...W_} />
    </Icon>
  ),
  airsquat: (
    <Icon label="Start: standing tall, feet shoulder-width">
      {H(50, 14)}
      <polyline points="50,22 50,52" {...B} />
      <polyline points="50,52 44,84" {...B} />
      <polyline points="50,52 56,84" {...B} />
      <polyline points="48,30 44,54" {...B} />
      <polyline points="52,30 56,54" {...B} />
    </Icon>
  ),
  situp: (
    <Icon label="Start: lying down, knees bent, feet flat">
      {FLOOR}
      {H(16, 72)}
      <polyline points="24,74 50,74" {...B} />
      <polyline points="50,74 66,58 78,82" {...B} />
      <polyline points="30,74 46,68" {...B} />
    </Icon>
  ),
  expsitup: (
    <Icon label="Start: lying down with the arms stretched overhead on the floor">
      {FLOOR}
      {H(26, 72)}
      <polyline points="34,74 58,74" {...B} />
      <polyline points="58,74 72,58 82,82" {...B} />
      <polyline points="34,74 10,72" {...B} />
    </Icon>
  ),
  assaultbike: (
    <Icon label="Other half of the stroke: handles pulled back">
      <circle cx="26" cy="60" r="13" fill="none" stroke="currentColor" strokeWidth="3" opacity="0.5" />
      <path d="M26,47 L26,73 M13,60 L39,60 M17,51 L35,69 M35,51 L17,69" stroke="currentColor" strokeWidth="2" opacity="0.4" />
      {FLOOR}
      {H(62, 22)}
      <polyline points="62,30 60,54" {...B} />
      <polyline points="60,54 70,68 64,84" {...B} />
      <polyline points="60,54 50,66 54,80" {...B} />
      <polyline points="60,36 50,46" {...B} />
      <line x1="46" y1="42" x2="52" y2="48" {...W_} />
    </Icon>
  ),
  cycle: (
    <Icon label="Other pedal position">
      <circle cx="24" cy="74" r="10" fill="none" stroke="currentColor" strokeWidth="3" opacity="0.5" />
      <circle cx="76" cy="74" r="10" fill="none" stroke="currentColor" strokeWidth="3" opacity="0.5" />
      <polyline points="24,74 46,52 70,50 76,74" fill="none" stroke="currentColor" strokeWidth="2.5" opacity="0.5" />
      <polyline points="46,52 50,72" fill="none" stroke="currentColor" strokeWidth="2.5" opacity="0.5" />
      {H(58, 22)}
      <polyline points="58,30 50,52" {...B} />
      <polyline points="50,52 58,66 48,76" {...B} />
      <polyline points="56,38 72,46" {...B} />
      <line x1="70" y1="42" x2="78" y2="46" {...W_} />
    </Icon>
  ),
  stairs: (
    <Icon label="Other step">
      <polyline points="10,84 30,84 30,70 50,70 50,56 70,56 70,42 92,42" fill="none" stroke="currentColor" strokeWidth="3" opacity="0.5" />
      {H(46, 26)}
      <polyline points="46,34 48,54" {...B} />
      <polyline points="48,54 62,58 62,70" {...B} />
      <polyline points="48,54 38,70 38,84" {...B} />
      <polyline points="46,40 36,40" {...B} />
    </Icon>
  ),
  hipflex: (
    <Icon label="Start: kneeling upright before easing the hips forward">
      {FLOOR}
      {H(40, 20)}
      <polyline points="40,28 38,54" {...B} />
      <polyline points="38,54 58,58 60,84" {...B} />
      <polyline points="38,54 30,82" {...B} />
      <polyline points="30,82 12,82" {...B} />
    </Icon>
  ),
  hamstr: (
    <Icon label="Start: sitting tall, legs straight out">
      {FLOOR}
      <polyline points="28,80 84,80" {...B} />
      <polyline points="28,78 30,44" {...B} />
      {H(30, 36)}
      <polyline points="30,52 52,68" {...B} />
    </Icon>
  ),
  couch: (
    <Icon label="Start: back knee at the wall, hips back">
      <line x1="88" y1="18" x2="88" y2="84" {...B} strokeWidth="4" opacity="0.5" />
      {FLOOR}
      {H(66, 30)}
      <polyline points="66,38 68,60" {...B} />
      <polyline points="68,60 46,62 36,84" {...B} />
      <polyline points="68,60 74,82 84,54" {...B} />
    </Icon>
  ),
  pigeon: (
    <Icon label="Start: front shin across, sitting up tall">
      {FLOOR}
      {H(48, 28)}
      <polyline points="48,36 46,68" {...B} />
      <polyline points="46,68 70,74 90,82" {...B} />
      <polyline points="46,68 38,80 20,80" {...B} />
      <polyline points="47,48 60,64" {...B} />
    </Icon>
  ),
  child: (
    <Icon label="Start: kneeling upright, sitting on the heels">
      {FLOOR}
      <polyline points="62,66 62,36" {...B} />
      <polyline points="62,66 66,84 82,84" {...B} />
      {H(62, 28)}
      <polyline points="62,46 50,62" {...B} />
    </Icon>
  ),
  catcow: (
    <Icon label="Cow: belly drops, chest and head lift">
      {FLOOR}
      <polyline points="24,84 28,56" {...B} />
      <polyline points="72,84 68,56" {...B} />
      <path d="M28,56 Q50,74 68,56" {...B} />
      {H(18, 48)}
    </Icon>
  ),
  thoracic: (
    <Icon label="Start: on your side, both arms stacked out in front">
      {FLOOR}
      {H(14, 72)}
      <polyline points="22,74 52,74" {...B} />
      <polyline points="52,74 66,60 70,80" {...B} />
      <polyline points="30,72 58,64" {...B} />
    </Icon>
  ),
  dislocate: (
    <Icon label="Start: band held wide in front of the hips">
      {H(50, 16)}
      <polyline points="50,24 50,54" {...B} />
      <polyline points="50,54 44,84" {...B} />
      <polyline points="50,54 56,84" {...B} />
      <polyline points="46,30 30,50" {...B} />
      <polyline points="54,30 70,50" {...B} />
      <path d="M30,50 Q50,58 70,50" fill="none" stroke={ACCENT} strokeWidth="3" strokeLinecap="round" />
    </Icon>
  ),
});

Object.assign(MUSCLE_SHAPES, {
  hipFlexors: (
    <>
      <ellipse cx="45.5" cy="56" rx="2.5" ry="4" />
      <ellipse cx="54.5" cy="56" rx="2.5" ry="4" />
    </>
  ),
  forearms: (
    <>
      <ellipse cx="30.5" cy="43" rx="2.5" ry="5" />
      <ellipse cx="69.5" cy="43" rx="2.5" ry="5" />
    </>
  ),
  lowerBack: <ellipse cx="50" cy="47" rx="5" ry="4" />,
});

Object.assign(MUSCLE_MAP, {
  arnold: { view: "FRONT", parts: ["delts", "triceps"] },
  legraise: { view: "FRONT", parts: ["abs", "hipFlexors"] },
  bbrow: { view: "BACK", parts: ["lats", "midBack"] },
  hammer: { view: "FRONT", parts: ["biceps", "forearms"] },
  stepup: { view: "FRONT", parts: ["quads", "glutes"] },
  running: { view: "BACK", parts: ["quads", "calves"] },
  cleanpress: { view: "FRONT", parts: ["quads", "delts"] },
  chestfly: { view: "FRONT", parts: ["chest"] },
  ohtri: { view: "BACK", parts: ["triceps"] },
  reardelt: { view: "BACK", parts: ["delts", "midBack"] },
  shrug: { view: "BACK", parts: ["traps"] },
  hipthrust: { view: "BACK", parts: ["glutes", "hamstrings"] },
  legpress: { view: "FRONT", parts: ["quads", "glutes"] },
  airsquat: { view: "FRONT", parts: ["quads", "glutes"] },
  situp: { view: "FRONT", parts: ["abs", "hipFlexors"] },
  expsitup: { view: "FRONT", parts: ["abs", "hipFlexors"] },
  assaultbike: { view: "FRONT", parts: ["quads", "delts"] },
  cycle: { view: "FRONT", parts: ["quads", "calves"] },
  stairs: { view: "BACK", parts: ["glutes", "quads", "calves"] },
  hipflex: { view: "FRONT", parts: ["hipFlexors", "quads"] },
  hamstr: { view: "BACK", parts: ["hamstrings"] },
  couch: { view: "FRONT", parts: ["quads", "hipFlexors"] },
  pigeon: { view: "BACK", parts: ["glutes"] },
  child: { view: "BACK", parts: ["lowerBack", "lats"] },
  catcow: { view: "BACK", parts: ["lowerBack", "abs"] },
  thoracic: { view: "BACK", parts: ["midBack", "obliques"] },
  dislocate: { view: "FRONT", parts: ["delts", "chest"] },
});
