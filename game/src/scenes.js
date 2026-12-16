// Four festival scenes over the same terraced valley at four hours of the day.
// Each scene carries ten differences; `diffs` names what changed so the win
// overlay and hint text can talk about them. Positions live in paint.js,
// next to the drawing code that must agree with them.
export const SCENES = [
  {
    id: "dawn", name: "Scene 1 · Dawn Terraces", seed: 1103,
    sky: ["#2e4a8f", "#7fb2e0", "#ffd9a0"], sun: "#fff3b0", sunKind: "sun",
    hillFar: "#4a6fa5", hillNear: "#3d7a52",
    terrace: ["#57a773", "#7fc46a", "#a8d86e", "#5da85f", "#8fce62"],
    water: "#bfe8ef", hutWall: "#f2e3c6", night: 0,
    shift: { big: 0, small: 0, kite: 0, hut: 0 },
    diffs: ["big balloon stripes", "small balloon star", "two birds missing",
      "sun rays", "kite tail bows", "missing pennant", "tree fruit",
      "hut roof colour", "lit window", "scarecrow hat"],
  },
  {
    id: "noon", name: "Scene 2 · Festival Noon", seed: 2207,
    sky: ["#1f7fd1", "#5ec2ef", "#d8f4ff"], sun: "#fffbe0", sunKind: "sun",
    hillFar: "#3f7f9e", hillNear: "#2f8f57",
    terrace: ["#3fae6a", "#63c74d", "#93dd62", "#46a35e", "#79cc55"],
    water: "#aee9f5", hutWall: "#fdf0d5", night: 0,
    shift: { big: 0.05, small: -0.06, kite: -0.08, hut: 0.03 },
    diffs: ["big balloon stripes", "small balloon star", "two birds missing",
      "sun rays", "kite tail bows", "missing pennant", "tree fruit",
      "hut roof colour", "lit window", "scarecrow hat"],
  },
  {
    id: "dusk", name: "Scene 3 · Volcano Dusk", seed: 3313,
    sky: ["#3b2a6e", "#b84a7a", "#ffb26b"], sun: "#ffd166", sunKind: "sun",
    hillFar: "#5a4470", hillNear: "#2e5d4b",
    terrace: ["#3f8f5f", "#5da854", "#86bd58", "#357a52", "#6cae4e"],
    water: "#f7c8a0", hutWall: "#f5dcc0", night: 0.35,
    shift: { big: -0.04, small: 0.04, kite: 0.07, hut: -0.03 },
    diffs: ["big balloon stripes", "small balloon star", "two birds missing",
      "sun rays", "kite tail bows", "missing pennant", "tree fruit",
      "hut roof colour", "lit window", "scarecrow hat"],
  },
  {
    id: "night", name: "Scene 4 · Night Glow", seed: 4421,
    sky: ["#0b1030", "#1d2a5e", "#3a3f7a"], sun: "#f4f1de", sunKind: "moon",
    hillFar: "#232c52", hillNear: "#173d33",
    terrace: ["#1f6b4a", "#2a7d4e", "#3d9157", "#1c5c40", "#2f8552"],
    water: "#7fb6d9", hutWall: "#e8d9bd", night: 1,
    shift: { big: 0.03, small: -0.03, kite: -0.05, hut: 0.02 },
    diffs: ["big balloon stripes", "small balloon star", "two birds missing",
      "moon crescent", "kite tail bows", "missing pennant", "tree fruit",
      "hut roof colour", "lit window", "scarecrow hat"],
  },
];
export const TOTAL_DIFFS = SCENES.reduce((n, s) => n + s.diffs.length, 0);
