// Tiny WebAudio synth: no audio files, everything is oscillators.
let ctx = null;
function ensure() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === "suspended") ctx.resume();
  return ctx;
}
function tone(freq, at, dur, type, gain) {
  const ac = ensure(); if (!ac) return;
  const osc = ac.createOscillator(), g = ac.createGain();
  const t = ac.currentTime + at;
  osc.type = type; osc.frequency.setValueAtTime(freq, t);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(gain, t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(ac.destination);
  osc.start(t); osc.stop(t + dur + 0.05);
}
export const sfx = {
  find(combo, muted) {
    if (muted) return;
    const base = 660 + Math.min(combo, 8) * 45;
    tone(base, 0, 0.16, "sine", 0.16);
    tone(base * 1.5, 0.07, 0.22, "sine", 0.14);
  },
  wrong(muted) { if (!muted) tone(165, 0, 0.22, "square", 0.05); },
  hint(muted) { if (!muted) { tone(880, 0, 0.12, "triangle", 0.10); tone(1174, 0.09, 0.16, "triangle", 0.10); } },
  click(muted) { if (!muted) tone(520, 0, 0.06, "triangle", 0.07); },
  win(muted) {
    if (muted) return;
    [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, i * 0.11, 0.34, "triangle", 0.14));
  },
};
