// Tiny synthesized sound effects via the Web Audio API — no audio files.
//
// Designed to coexist with music / podcasts playing on the phone:
//  - iOS: the Audio Session type is set to "ambient" so our beeps mix with other audio instead of
//    stopping it (this also means they respect the ringer/silent switch). We never play an <audio>
//    element — doing so switches iOS to the "playback" category, which pauses everything else.
//  - Android/Chrome: a *running* AudioContext holds audio focus (music pauses). The context is
//    therefore resumed only while a sound plays and suspended again right after.
let ctx = null;
let enabled = true;
let idleTimer = null;

function create() {
  if (ctx) return ctx;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try {
      // Safari 17+ / iOS 17+: mix with other audio. Silently ignored elsewhere.
      if (navigator.audioSession && navigator.audioSession.type !== "ambient") navigator.audioSession.type = "ambient";
    } catch {
      /* not supported */
    }
    ctx = new AC();
  } catch {
    ctx = null;
  }
  return ctx;
}

/** Suspend the context once nothing is playing so the phone gives audio focus back to the music app. */
function releaseSoon(ms = 1500) {
  clearTimeout(idleTimer);
  idleTimer = setTimeout(() => {
    if (ctx && ctx.state === "running") ctx.suspend().catch(() => {});
  }, ms);
}

/**
 * Create + unlock the AudioContext. Call from a user gesture (the profile tap); safe to call often.
 * Plays one silent sample (needed once on iOS) and then suspends straight away.
 */
export function initAudio() {
  const c = create();
  if (!c) return;
  const unlock = () => {
    try {
      const buf = c.createBuffer(1, 1, 22050);
      const src = c.createBufferSource();
      src.buffer = buf;
      src.connect(c.destination);
      src.start(0);
    } catch {
      /* ignore */
    }
    releaseSoon(250);
  };
  if (c.state === "running") unlock();
  else c.resume().then(unlock).catch(() => {});
}

export const setSoundEnabled = (on) => {
  enabled = !!on;
  if (!enabled) releaseSoon(0);
};
export const isSoundEnabled = () => enabled;
/** For diagnostics/tests: "running" | "suspended" | "closed" | "none". */
export const audioState = () => (ctx ? ctx.state : "none");

function tone(freq, start = 0, dur = 0.1, type = "sine", gain = 0.18) {
  if (!ctx) return;
  const t0 = ctx.currentTime + start;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(gain, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

/** Resume, run a sequence of tones, then release the context once the sound (length `secs`) is over. */
function play(seq, secs) {
  if (!enabled) return;
  const c = create();
  if (!c) return;
  clearTimeout(idleTimer);
  const go = () => {
    if (!enabled) return;
    seq();
    releaseSoon(secs * 1000 + 600);
  };
  if (c.state === "running") go();
  else c.resume().then(go).catch(() => {});
}

export const sounds = {
  /** one set logged — short pop */
  setLogged() {
    play(() => {
      tone(660, 0, 0.07, "triangle", 0.16);
      tone(990, 0.05, 0.09, "triangle", 0.12);
    }, 0.15);
  },
  /** every planned set of an exercise logged — two-note chime */
  exerciseDone() {
    play(() => {
      tone(659, 0, 0.14, "sine", 0.2);
      tone(988, 0.13, 0.22, "sine", 0.2);
    }, 0.4);
  },
  /** whole day finished — short fanfare */
  sessionDone() {
    play(() => {
      [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.11, 0.26, "triangle", 0.18));
      tone(1319, 0.48, 0.5, "sine", 0.16);
    }, 1.0);
  },
  /** logged a heavier weight than the suggestion baseline — sparkle */
  newWeight() {
    play(() => {
      tone(1175, 0, 0.08, "sine", 0.15);
      tone(1568, 0.07, 0.1, "sine", 0.15);
      tone(2093, 0.14, 0.24, "sine", 0.14);
    }, 0.4);
  },
};
