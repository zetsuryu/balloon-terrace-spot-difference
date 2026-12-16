// Procedural painter for the terraced-valley festival. One function draws a
// whole panel; the right panel passes `changed` (a Set of difference ids) and
// each difference flips exactly one visible detail. Anchors are shared with
// diffSpots() so click targets always sit on the thing that changed.
import { seededRandom } from "./config.js";

export function anchors(scene) {
  const s = scene.shift;
  return {
    big:    { x: 0.205 + s.big,   y: 0.255, r: 0.105 },
    small:  { x: 0.805 + s.small, y: 0.215, r: 0.072 },
    birds:  { x: 0.455,           y: 0.125, r: 0.075 },
    sun:    { x: 0.615,           y: 0.135, r: 0.062 },
    kite:   { x: 0.565 + s.kite,  y: 0.375, r: 0.070 },
    banner: { x: 0.500,           y: 0.545, r: 0.065 },
    tree:   { x: 0.105,           y: 0.600, r: 0.080 },
    hut1:   { x: 0.300 + s.hut,   y: 0.715, r: 0.085 },
    hut2:   { x: 0.720 - s.hut,   y: 0.735, r: 0.080 },
    scare:  { x: 0.505,           y: 0.845, r: 0.070 },
  };
}
const ORDER = ["big", "small", "birds", "sun", "kite", "banner", "tree", "hut1", "hut2", "scare"];
export function diffSpots(scene) {
  const a = anchors(scene);
  return ORDER.map((key, i) => ({ id: i, key, ...a[key], label: scene.diffs[i] }));
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function circle(ctx, x, y, r, fill) {
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
}
function poly(ctx, pts, fill) {
  ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
}

function drawSky(ctx, w, h, scene, rnd) {
  const g = ctx.createLinearGradient(0, 0, 0, h * 0.62);
  g.addColorStop(0, scene.sky[0]); g.addColorStop(0.55, scene.sky[1]); g.addColorStop(1, scene.sky[2]);
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  if (scene.night > 0) { // stars fade in with darkness
    for (let i = 0; i < 90; i++) {
      const x = rnd() * w, y = rnd() * h * 0.45, r = 0.8 + rnd() * 1.6;
      ctx.globalAlpha = scene.night * (0.35 + rnd() * 0.65);
      circle(ctx, x, y, r, "#ffffff");
    }
    ctx.globalAlpha = 1;
  }
}
function drawSunMoon(ctx, x, y, r, scene, changed) {
  if (scene.sunKind === "moon") {
    circle(ctx, x, y, r, scene.sun);
    // crescent shadow flips side when changed
    circle(ctx, x + (changed ? -r * 0.55 : r * 0.55), y - r * 0.25, r * 0.86, scene.sky[1]);
    circle(ctx, x - r * 0.3, y + r * 0.35, r * 0.14, "rgba(160,155,130,.55)");
    return;
  }
  const rays = changed ? 8 : 12;
  ctx.strokeStyle = "rgba(255,209,102,.9)"; ctx.lineWidth = r * 0.16; ctx.lineCap = "round";
  for (let i = 0; i < rays; i++) {
    const a = (i / rays) * Math.PI * 2 + 0.2;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * r * 1.25, y + Math.sin(a) * r * 1.25);
    ctx.lineTo(x + Math.cos(a) * r * 1.75, y + Math.sin(a) * r * 1.75);
    ctx.stroke();
  }
  circle(ctx, x, y, r, scene.sun);
  circle(ctx, x, y, r * 0.78, "#ffe89a");
}
function drawCloud(ctx, x, y, s, alpha) {
  ctx.globalAlpha = alpha; ctx.fillStyle = "#ffffff";
  for (const [dx, dy, r] of [[0, 0, 1], [-0.9, 0.18, 0.7], [0.9, 0.15, 0.75], [0.25, -0.35, 0.72]]) {
    ctx.beginPath(); ctx.ellipse(x + dx * s, y + dy * s, r * s, r * s * 0.55, 0, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
}
function drawBirds(ctx, x, y, s, changed, scene) {
  const flock = [[-1.5, 0.25], [-0.7, -0.35], [0.1, 0.1], [0.85, -0.45], [1.55, 0.2]];
  const shown = changed ? flock.slice(0, 3) : flock; // two birds vanish
  ctx.strokeStyle = scene.night > 0.5 ? "#cdd8ff" : "#24344d";
  ctx.lineWidth = Math.max(2, s * 0.09); ctx.lineCap = "round";
  for (const [dx, dy] of shown) {
    const bx = x + dx * s, by = y + dy * s, bw = s * 0.42;
    ctx.beginPath();
    ctx.moveTo(bx - bw, by); ctx.quadraticCurveTo(bx - bw * 0.4, by - bw * 0.55, bx, by);
    ctx.quadraticCurveTo(bx + bw * 0.4, by - bw * 0.55, bx + bw, by);
    ctx.stroke();
  }
}
function drawVolcano(ctx, w, h, scene, rnd) {
  const peakX = w * 0.90, peakY = h * 0.30, baseY = h * 0.60;
  poly(ctx, [[w * 0.62, baseY], [peakX, peakY], [w * 1.08, baseY]], scene.hillFar);
  poly(ctx, [[peakX - w * 0.045, peakY + h * 0.055], [peakX, peakY], [peakX + w * 0.05, peakY + h * 0.06],
             [peakX + w * 0.015, peakY + h * 0.035], [peakX - w * 0.02, peakY + h * 0.045]],
       scene.night > 0.5 ? "#dfe6ff" : "#ffffff");
  ctx.globalAlpha = 0.5; // lazy smoke puffs
  for (let i = 0; i < 4; i++) circle(ctx, peakX + i * w * 0.018, peakY - h * (0.03 + i * 0.035), w * (0.016 + i * 0.008), "#ffffff");
  ctx.globalAlpha = 1;
  // far ridge left
  poly(ctx, [[-w * 0.05, baseY], [w * 0.10, h * 0.36], [w * 0.30, h * 0.47], [w * 0.48, baseY]], scene.hillFar);
  void rnd;
}
function drawTerraces(ctx, w, h, scene, rnd) {
  ctx.fillStyle = scene.hillNear; ctx.fillRect(0, h * 0.55, w, h * 0.45);
  const rows = 5;
  for (let i = 0; i < rows; i++) {
    const y0 = h * (0.575 + i * 0.088), depth = h * 0.085;
    const sway = Math.sin(i * 1.7 + scene.seed) * w * 0.03;
    ctx.beginPath();
    ctx.moveTo(-w * 0.02, y0 + depth * 0.4);
    ctx.bezierCurveTo(w * 0.3, y0 - depth * 0.5 + sway, w * 0.65, y0 + depth * 0.9 - sway, w * 1.02, y0 + depth * 0.25);
    ctx.lineTo(w * 1.02, y0 + depth); ctx.lineTo(-w * 0.02, y0 + depth);
    ctx.closePath();
    ctx.fillStyle = scene.terrace[i % scene.terrace.length]; ctx.fill();
    // flooded paddy shine on alternating rows
    if (i % 2 === 0) {
      ctx.save(); ctx.clip();
      ctx.fillStyle = scene.water; ctx.globalAlpha = 0.35;
      ctx.fillRect(0, y0 + depth * 0.15, w, depth * 0.3);
      ctx.globalAlpha = 0.8; ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 1.4;
      for (let k = 0; k < 14; k++) {
        const sx = rnd() * w, sy = y0 + depth * (0.2 + rnd() * 0.25);
        ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx + 8 + rnd() * 16, sy); ctx.stroke();
      }
      ctx.restore();
    }
    // terrace lip shadow
    ctx.strokeStyle = "rgba(20,60,35,.45)"; ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-w * 0.02, y0 + depth * 0.4);
    ctx.bezierCurveTo(w * 0.3, y0 - depth * 0.5 + sway, w * 0.65, y0 + depth * 0.9 - sway, w * 1.02, y0 + depth * 0.25);
    ctx.stroke();
    // rice tufts
    ctx.strokeStyle = "rgba(24,90,40,.55)"; ctx.lineWidth = 1.6;
    for (let k = 0; k < 26; k++) {
      const tx = rnd() * w, ty = y0 + depth * (0.45 + rnd() * 0.5);
      ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(tx - 2.5, ty - 6);
      ctx.moveTo(tx, ty); ctx.lineTo(tx + 2.5, ty - 6.5); ctx.stroke();
    }
  }
  // winding path
  ctx.strokeStyle = "rgba(223,192,138,.92)"; ctx.lineWidth = w * 0.013; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(w * 0.46, h);
  ctx.bezierCurveTo(w * 0.52, h * 0.88, w * 0.40, h * 0.78, w * 0.47, h * 0.66);
  ctx.stroke();
}
function drawBalloon(ctx, x, y, r, palette, opts) {
  const { stripes = true, star = false, glow = 0, bob = 0 } = opts;
  const cy = y + bob;
  if (glow > 0) {
    const g = ctx.createRadialGradient(x, cy, r * 0.2, x, cy, r * 2.1);
    g.addColorStop(0, "rgba(255,190,90,.55)"); g.addColorStop(1, "rgba(255,190,90,0)");
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, cy, r * 2.1, 0, Math.PI * 2); ctx.fill();
  }
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x, cy + r * 1.28);
  ctx.bezierCurveTo(x - r * 1.05, cy + r * 0.55, x - r * 0.98, cy - r * 0.85, x, cy - r * 1.02);
  ctx.bezierCurveTo(x + r * 0.98, cy - r * 0.85, x + r * 1.05, cy + r * 0.55, x, cy + r * 1.28);
  ctx.closePath(); ctx.clip();
  ctx.fillStyle = palette[0]; ctx.fillRect(x - r * 1.1, cy - r * 1.1, r * 2.2, r * 2.5);
  if (stripes) {
    ctx.fillStyle = palette[1];
    for (const fx of [-0.66, -0.22, 0.22, 0.66]) {
      ctx.beginPath();
      ctx.ellipse(x + fx * r, cy, r * 0.20, r * 1.25, 0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = palette[2];
    ctx.fillRect(x - r * 1.1, cy + r * 0.52, r * 2.2, r * 0.20);
  } else {
    ctx.fillStyle = palette[1];
    ctx.fillRect(x - r * 1.1, cy + r * 0.52, r * 2.2, r * 0.20);
  }
  // sheen
  ctx.fillStyle = "rgba(255,255,255,.35)";
  ctx.beginPath(); ctx.ellipse(x - r * 0.42, cy - r * 0.42, r * 0.20, r * 0.42, -0.5, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  if (star) drawStar(ctx, x, cy - r * 0.12, r * 0.34, "#ffffff");
  // ropes + basket
  ctx.strokeStyle = "rgba(60,40,20,.85)"; ctx.lineWidth = Math.max(1.6, r * 0.035);
  for (const fx of [-0.30, 0.30]) {
    ctx.beginPath(); ctx.moveTo(x + fx * r * 0.5, cy + r * 1.18); ctx.lineTo(x + fx * r, cy + r * 1.52); ctx.stroke();
  }
  ctx.fillStyle = "#8a5a33";
  rr(ctx, x - r * 0.34, cy + r * 1.50, r * 0.68, r * 0.46, r * 0.07); ctx.fill();
  ctx.strokeStyle = "rgba(70,42,18,.8)"; ctx.lineWidth = 1.6;
  for (let i = 1; i < 3; i++) {
    ctx.beginPath(); ctx.moveTo(x - r * 0.34, cy + r * (1.50 + i * 0.15));
    ctx.lineTo(x + r * 0.34, cy + r * (1.50 + i * 0.15)); ctx.stroke();
  }
  if (glow > 0) circle(ctx, x, cy + r * 1.42, r * 0.13, "#ffb347"); // burner flame
}
export function drawStar(ctx, x, y, r, fill) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5, rad = i % 2 ? r * 0.45 : r;
    const px = x + Math.cos(a) * rad, py = y + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
}
function drawMiniBalloons(ctx, w, h, scene, rnd, time) {
  const cols = [["#ef476f", "#ffd166"], ["#06d6a0", "#118ab2"], ["#f78c6b", "#ffe5d9"],
                ["#7b5ea7", "#f2c6de"], ["#118ab2", "#ffd166"]];
  const a = anchors(scene);
  for (let i = 0; i < 5; i++) {
    const x = w * (0.08 + rnd() * 0.86), y = h * (0.10 + rnd() * 0.30), r = w * (0.020 + rnd() * 0.014);
    // keep mini balloons clear of every difference spot so they never
    // masquerade as (or hide) the detail the player is hunting
    let clash = false;
    for (const spot of Object.values(a)) {
      if (Math.abs(x - spot.x * w) < w * (spot.r + 0.045) &&
          Math.abs(y - spot.y * h) < h * (spot.r + 0.06)) clash = true;
    }
    if (clash) continue;
    drawBalloon(ctx, x, y, r, [cols[i][0], cols[i][1], cols[i][0]],
      { glow: scene.night, bob: Math.sin(time * 0.7 + i * 1.9) * 3 });
  }
}
function drawKite(ctx, x, y, s, changed) {
  poly(ctx, [[x, y - s], [x + s * 0.62, y], [x, y + s * 1.15], [x - s * 0.62, y]], "#ef476f");
  poly(ctx, [[x, y - s], [x + s * 0.62, y], [x, y]], "#ffd166");
  poly(ctx, [[x, y], [x, y + s * 1.15], [x - s * 0.62, y]], "#118ab2");
  ctx.strokeStyle = "rgba(255,255,255,.75)"; ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.moveTo(x, y + s * 1.1);
  ctx.quadraticCurveTo(x - s * 0.5, y + s * 1.9, x - s * 0.15, y + s * 2.7); ctx.stroke();
  const bows = changed ? 2 : 4; // tail bows go missing
  for (let i = 0; i < bows; i++) {
    const t = (i + 1) / 5, bx = x - s * 0.45 * Math.sin(t * 2.2), by = y + s * (1.15 + t * 1.5);
    poly(ctx, [[bx, by], [bx - s * 0.20, by - s * 0.11], [bx - s * 0.20, by + s * 0.11]], changed ? "#4cc9f0" : "#ff8fab");
    poly(ctx, [[bx, by], [bx + s * 0.20, by - s * 0.11], [bx + s * 0.20, by + s * 0.11]], changed ? "#4cc9f0" : "#ff8fab");
  }
  // string down to the path
  ctx.strokeStyle = "rgba(30,30,50,.45)";
  ctx.beginPath(); ctx.moveTo(x, y + s * 0.4); ctx.quadraticCurveTo(x - s * 1.6, y + s * 3.4, x - s * 2.6, y + s * 5.2); ctx.stroke();
}
function drawBanner(ctx, w, h, changed) {
  const y = h * 0.505, x0 = w * 0.355, x1 = w * 0.645;
  ctx.fillStyle = "#6b4a2b";
  ctx.fillRect(x0 - 3, y - h * 0.02, 6, h * 0.13);
  ctx.fillRect(x1 - 3, y - h * 0.02, 6, h * 0.13);
  ctx.strokeStyle = "rgba(40,30,20,.8)"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(x0, y);
  ctx.quadraticCurveTo(w * 0.5, y + h * 0.075, x1, y); ctx.stroke();
  const cols = ["#ef476f", "#ffd166", "#06d6a0", "#118ab2", "#f78c6b", "#7b5ea7", "#ef476f"];
  for (let i = 0; i < cols.length; i++) {
    if (changed && i === 3) continue; // the middle pennant is gone
    const t = (i + 0.5) / cols.length;
    const px = x0 + (x1 - x0) * t;
    const py = y + Math.sin(t * Math.PI) * h * 0.037;
    poly(ctx, [[px - w * 0.016, py], [px + w * 0.016, py], [px, py + h * 0.052]], cols[i]);
  }
}
function drawTree(ctx, x, y, s, changed, rnd, scene) {
  ctx.fillStyle = "#6b4a2b";
  ctx.beginPath(); ctx.moveTo(x - s * 0.09, y); ctx.lineTo(x - s * 0.03, y - s * 0.75);
  ctx.lineTo(x + s * 0.05, y - s * 0.75); ctx.lineTo(x + s * 0.11, y); ctx.closePath(); ctx.fill();
  const greens = scene.night > 0.5 ? ["#14532d", "#1b6b3a", "#227a44"] : ["#1e7a46", "#2a9d5c", "#3cb56b"];
  for (const [dx, dy, r, c] of [[0, -1.05, 0.62, 0], [-0.5, -0.8, 0.45, 1], [0.5, -0.82, 0.47, 2], [0, -0.68, 0.5, 1]]) {
    circle(ctx, x + dx * s, y + dy * s, r * s, greens[c]);
  }
  // fruit: red apples become purple blossom dots
  for (let i = 0; i < 14; i++) {
    const a = rnd() * Math.PI * 2, d = rnd() * s * 0.72;
    const fx = x + Math.cos(a) * d, fy = y - s * 0.92 + Math.sin(a) * d * 0.72;
    circle(ctx, fx, fy, s * (changed ? 0.055 : 0.075), changed ? "#c77dff" : "#e63946");
    if (!changed) circle(ctx, fx - s * 0.02, fy - s * 0.02, s * 0.025, "rgba(255,255,255,.7)");
  }
}
function drawHut(ctx, x, y, s, scene, roof, litWindow, rnd) {
  // walls
  ctx.fillStyle = scene.hutWall;
  rr(ctx, x - s * 0.62, y - s * 0.55, s * 1.24, s * 0.72, 4); ctx.fill();
  ctx.strokeStyle = "rgba(120,85,45,.5)"; ctx.lineWidth = 1.6;
  for (let i = 1; i < 4; i++) {
    ctx.beginPath(); ctx.moveTo(x - s * 0.62, y - s * 0.55 + i * s * 0.18);
    ctx.lineTo(x + s * 0.62, y - s * 0.55 + i * s * 0.18); ctx.stroke();
  }
  // thatched roof
  poly(ctx, [[x - s * 0.85, y - s * 0.48], [x, y - s * 1.18], [x + s * 0.85, y - s * 0.48]], roof);
  ctx.strokeStyle = "rgba(0,0,0,.22)"; ctx.lineWidth = 2;
  for (let i = -3; i <= 3; i++) {
    ctx.beginPath(); ctx.moveTo(x + i * s * 0.10, y - s * (1.18 - Math.abs(i) * 0.085));
    ctx.lineTo(x + i * s * 0.24, y - s * 0.50); ctx.stroke();
  }
  // door + windows
  ctx.fillStyle = "#7a4a26"; rr(ctx, x - s * 0.14, y - s * 0.34, s * 0.28, s * 0.51, 3); ctx.fill();
  circle(ctx, x + s * 0.08, y - s * 0.08, s * 0.028, "#ffd166");
  for (const fx of [-0.42, 0.42]) {
    const lit = litWindow && fx > 0;
    ctx.fillStyle = lit ? "#ffd166" : (scene.night > 0.5 ? "#33415e" : "#9fd8e8");
    rr(ctx, x + fx * s - s * 0.13, y - s * 0.40, s * 0.26, s * 0.26, 3); ctx.fill();
    ctx.strokeStyle = "#7a4a26"; ctx.lineWidth = 2.4;
    rr(ctx, x + fx * s - s * 0.13, y - s * 0.40, s * 0.26, s * 0.26, 3); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x + fx * s, y - s * 0.40); ctx.lineTo(x + fx * s, y - s * 0.14);
    ctx.moveTo(x + fx * s - s * 0.13, y - s * 0.27); ctx.lineTo(x + fx * s + s * 0.13, y - s * 0.27);
    ctx.stroke();
    if (lit) drawStar(ctx, x + fx * s, y - s * 0.27, s * 0.085, "#fff3b0");
  }
  // chimney smoke
  ctx.globalAlpha = 0.55;
  for (let i = 0; i < 3; i++) circle(ctx, x + s * (0.38 + i * 0.07), y - s * (1.02 + i * 0.16), s * (0.07 + i * 0.03), "#ffffff");
  ctx.globalAlpha = 1;
  void rnd;
}
function drawScarecrow(ctx, x, y, s, changed) {
  ctx.strokeStyle = "#6b4a2b"; ctx.lineWidth = s * 0.09; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - s * 1.15); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x - s * 0.62, y - s * 0.82); ctx.lineTo(x + s * 0.62, y - s * 0.82); ctx.stroke();
  // shirt + straw hands
  poly(ctx, [[x - s * 0.34, y - s * 0.98], [x + s * 0.34, y - s * 0.98],
             [x + s * 0.26, y - s * 0.30], [x - s * 0.26, y - s * 0.30]], "#118ab2");
  ctx.strokeStyle = "#e9c46a"; ctx.lineWidth = s * 0.05;
  for (const fx of [-0.62, 0.62]) for (let i = -1; i <= 1; i++) {
    ctx.beginPath(); ctx.moveTo(x + fx * s, y - s * 0.82);
    ctx.lineTo(x + (fx + Math.sign(fx) * 0.16) * s, y - s * (0.82 + i * 0.09)); ctx.stroke();
  }
  circle(ctx, x, y - s * 1.22, s * 0.24, "#f2d5a0"); // head
  circle(ctx, x - s * 0.08, y - s * 1.26, s * 0.032, "#333333");
  circle(ctx, x + s * 0.08, y - s * 1.26, s * 0.032, "#333333");
  ctx.strokeStyle = "#333333"; ctx.lineWidth = s * 0.03;
  ctx.beginPath(); ctx.arc(x, y - s * 1.18, s * 0.10, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
  if (changed) { // red cap instead of the straw hat
    ctx.fillStyle = "#e63946";
    ctx.beginPath(); ctx.arc(x, y - s * 1.34, s * 0.25, Math.PI, 0); ctx.closePath(); ctx.fill();
    ctx.fillRect(x - s * 0.05, y - s * 1.38, s * 0.48, s * 0.07);
  } else {
    ctx.fillStyle = "#e9c46a";
    ctx.beginPath(); ctx.ellipse(x, y - s * 1.40, s * 0.44, s * 0.10, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(x, y - s * 1.40, s * 0.24, Math.PI, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#bc6c25"; ctx.fillRect(x - s * 0.24, y - s * 1.46, s * 0.48, s * 0.07);
  }
}
function drawForeground(ctx, w, h, scene, rnd) {
  // fence along the bottom terrace
  ctx.fillStyle = "#7a5a38";
  for (let i = 0; i < 12; i++) ctx.fillRect(w * (0.03 + i * 0.082), h * 0.925, 5, h * 0.05);
  ctx.fillRect(0, h * 0.94, w, 4);
  // flower drifts + grass
  const cols = ["#ff8fab", "#ffd166", "#ffffff", "#c77dff"];
  for (let i = 0; i < 46; i++) {
    const x = rnd() * w, y = h * (0.80 + rnd() * 0.19);
    circle(ctx, x, y, 2.6 + rnd() * 2.2, cols[i % cols.length]);
  }
  // festival crowd along the path edges, clear of the scarecrow
  for (let i = 0; i < 7; i++) {
    const side = i % 2 ? 1 : -1;
    const x = w * (0.5 + side * (0.075 + rnd() * 0.07)), y = h * (0.87 + rnd() * 0.09), s = h * 0.034;
    circle(ctx, x, y - s, s * 0.42, "#f2c9a0");
    ctx.fillStyle = ["#ef476f", "#118ab2", "#ffd166", "#06d6a0"][i % 4];
    rr(ctx, x - s * 0.44, y - s * 0.60, s * 0.88, s * 1.08, s * 0.32); ctx.fill();
    ctx.strokeStyle = "rgba(0,0,0,.25)"; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(x - s * 0.44, y - s * 0.05); ctx.lineTo(x + s * 0.44, y - s * 0.05); ctx.stroke();
  }
  // ducks on a paddy
  for (const [fx, fy] of [[0.16, 0.815], [0.21, 0.835], [0.86, 0.80]]) {
    const x = w * fx, y = h * fy;
    ctx.fillStyle = "#ffffff";
    ctx.beginPath(); ctx.ellipse(x, y, 11, 6.5, 0, 0, Math.PI * 2); ctx.fill();
    circle(ctx, x + 9, y - 6, 4.6, "#ffffff");
    poly(ctx, [[x + 13, y - 7], [x + 19, y - 5], [x + 13, y - 3.4]], "#f4a261");
    circle(ctx, x + 10, y - 7, 1.1, "#333333");
    ctx.strokeStyle = "rgba(120,130,140,.7)"; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.arc(x - 1, y - 1, 5.5, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
  }
}

// Draw one panel. `changed` is a Set of difference ids (empty for the left
// picture, all ten for the right). `time` drives gentle bobbing; pass a
// fixed time for still screenshots.
export function drawScene(ctx, w, h, scene, changed, time) {
  const rnd = seededRandom(scene.seed);
  const a = anchors(scene);
  ctx.save();
  ctx.beginPath(); ctx.rect(0, 0, w, h); ctx.clip();
  drawSky(ctx, w, h, scene, rnd);
  drawSunMoon(ctx, a.sun.x * w, a.sun.y * h, a.sun.r * w * 0.72, scene, changed.has(3));
  drawCloud(ctx, w * 0.30, h * 0.10, w * 0.045, scene.night > 0.5 ? 0.25 : 0.9);
  drawCloud(ctx, w * 0.72, h * 0.30, w * 0.038, scene.night > 0.5 ? 0.2 : 0.85);
  drawCloud(ctx, w * 0.08, h * 0.34, w * 0.034, scene.night > 0.5 ? 0.2 : 0.8);
  drawBirds(ctx, a.birds.x * w, a.birds.y * h, w * 0.052, changed.has(2), scene);
  drawVolcano(ctx, w, h, scene, rnd);
  drawTerraces(ctx, w, h, scene, rnd);
  drawMiniBalloons(ctx, w, h, scene, rnd, time);
  drawBalloon(ctx, a.big.x * w, a.big.y * h, a.big.r * w,
    changed.has(0) ? ["#d6336c", "#ff9f1c", "#7b2d8b"] : ["#0e9594", "#fdf0d5", "#ef476f"],
    { glow: scene.night, bob: Math.sin(time * 0.8) * 4 });
  drawBalloon(ctx, a.small.x * w, a.small.y * h, a.small.r * w,
    changed.has(1) ? ["#ffb703", "#fb8500", "#ffb703"] : ["#4361ee", "#ffd166", "#ef476f"],
    { stripes: !changed.has(1), star: changed.has(1), glow: scene.night, bob: Math.cos(time * 0.65) * 4 });
  drawKite(ctx, a.kite.x * w, a.kite.y * h, w * 0.036, changed.has(4));
  drawBanner(ctx, w, h, changed.has(5));
  drawTree(ctx, a.tree.x * w, h * 0.735, w * 0.115, changed.has(6), rnd, scene);
  drawTree(ctx, w * 0.905, h * 0.72, w * 0.085, false, rnd, scene);
  drawHut(ctx, a.hut1.x * w, h * 0.80, w * 0.105, scene, changed.has(7) ? "#3a4a9e" : "#c1443c", false, rnd);
  drawHut(ctx, a.hut2.x * w, h * 0.82, w * 0.098, scene, "#a85732", changed.has(8), rnd);
  drawScarecrow(ctx, a.scare.x * w, h * 0.975, w * 0.076, changed.has(9));
  drawForeground(ctx, w, h, scene, rnd);
  if (scene.night > 0) { // vignette for dusk/night depth
    const g = ctx.createRadialGradient(w / 2, h / 2, h * 0.35, w / 2, h / 2, h * 0.95);
    g.addColorStop(0, "rgba(5,8,30,0)"); g.addColorStop(1, `rgba(5,8,30,${0.38 * scene.night})`);
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  }
  ctx.restore();
}
