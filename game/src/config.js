// Balloon Terrace — shared layout constants and scoring rules.
export const VIEW = { w: 1280, h: 720 };
export const PANELS = [
  { x: 24, y: 106, w: 604, h: 448, side: "left" },
  { x: 652, y: 106, w: 604, h: 448, side: "right" },
];
export const RULES = {
  pointsPerFind: 150,
  comboStep: 25,        // extra points per combo level
  wrongPenalty: 40,
  wrongTimePenalty: 3,  // seconds added to the clock
  hintCost: 60,
  hintsPerScene: 3,
  parSeconds: 150,
  hitSlack: 1.35,       // forgiving click radius multiplier
};
export const KEYS_HELP =
  "Click either picture  ·  Arrows + Enter: reticle  ·  H hint  ·  L lens  ·  P pause  ·  M mute  ·  R restart";
export function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
export function formatClock(totalSeconds) {
  const s = Math.max(0, Math.floor(totalSeconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}
// Small deterministic PRNG so every render of a scene is identical.
export function seededRandom(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
