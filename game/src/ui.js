// Canvas UI: HUD, twin panels, markers, lens, buttons and overlays.
import { VIEW, PANELS, RULES, KEYS_HELP, formatClock } from "./config.js";
import { SCENES } from "./scenes.js";
import { drawScene, drawStar, diffSpots } from "./paint.js";
import { currentScene, remaining } from "./state.js";

const FONT = '"Trebuchet MS","Segoe UI",system-ui,sans-serif';
export const BUTTONS = [
  { id: "hint", label: "Hint", x: 24, y: 640, w: 150, h: 48 },
  { id: "lens", label: "Lens", x: 188, y: 640, w: 150, h: 48 },
  { id: "pause", label: "Pause", x: 352, y: 640, w: 150, h: 48 },
  { id: "mute", label: "Mute", x: 516, y: 640, w: 150, h: 48 },
  { id: "restart", label: "Restart", x: 680, y: 640, w: 170, h: 48 },
  { id: "next", label: "Next scene", x: 1020, y: 640, w: 236, h: 48 },
];
export function buttonAt(x, y) {
  return BUTTONS.find((b) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) || null;
}
function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function text(ctx, str, x, y, size, color, align = "left", weight = 700) {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = align; ctx.textBaseline = "middle";
  ctx.fillStyle = color; ctx.fillText(str, x, y);
}

// Offscreen panel renders, refreshed when scene/animation frame changes.
const panelCache = [null, null];
let cacheKey = "";
function panelImage(index, game, time) {
  const scene = currentScene(game);
  const frame = Math.floor(time * 12); // 12 fps bobbing is plenty
  const key = `${scene.id}|${frame}`;
  if (key !== cacheKey || !panelCache[index]) {
    if (key !== cacheKey) { panelCache[0] = panelCache[1] = null; cacheKey = key; }
    const c = document.createElement("canvas");
    c.width = PANELS[0].w; c.height = PANELS[0].h;
    const changed = index === 1 ? new Set(scene.diffs.map((_, i) => i)) : new Set();
    drawScene(c.getContext("2d"), c.width, c.height, scene, changed, time);
    panelCache[index] = c;
  }
  return panelCache[index];
}

function drawMarker(ctx, cx, cy, r, now, fresh) {
  const pulse = 1 + Math.sin(now * 5) * 0.05;
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,.45)"; ctx.shadowBlur = 6;
  ctx.lineWidth = 5; ctx.strokeStyle = "#ffffff";
  ctx.beginPath(); ctx.arc(cx, cy, r * pulse, 0, Math.PI * 2); ctx.stroke();
  ctx.lineWidth = 3.4; ctx.strokeStyle = "#06d6a0";
  ctx.beginPath(); ctx.arc(cx, cy, r * pulse, 0, Math.PI * 2); ctx.stroke();
  ctx.restore();
  // check badge at the ring's shoulder
  const bx = cx + r * 0.78, by = cy - r * 0.78;
  ctx.beginPath(); ctx.arc(bx, by, 13, 0, Math.PI * 2);
  ctx.fillStyle = "#06d6a0"; ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = "#ffffff"; ctx.stroke();
  ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 3.4; ctx.lineCap = "round"; ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(bx - 6, by + 0.5); ctx.lineTo(bx - 1.8, by + 4.6); ctx.lineTo(bx + 6.4, by - 4.8);
  ctx.stroke();
  if (fresh && cy - r > 34) drawStar(ctx, cx, cy - r - 14, 11, "#ffd166");
}
function drawHintRing(ctx, cx, cy, r, now) {
  const t = (now % 1.2) / 1.2;
  ctx.save();
  ctx.globalAlpha = 1 - t * 0.7;
  ctx.lineWidth = 4; ctx.strokeStyle = "#ffd166";
  ctx.setLineDash([10, 7]); ctx.lineDashOffset = -now * 40;
  ctx.beginPath(); ctx.arc(cx, cy, r * (1 + t * 0.35), 0, Math.PI * 2); ctx.stroke();
  ctx.restore();
}
function drawPanel(ctx, index, game, now, time, pointer) {
  const p = PANELS[index];
  ctx.save();
  rr(ctx, p.x - 4, p.y - 4, p.w + 8, p.h + 8, 16);
  ctx.fillStyle = "#f7f3e8"; ctx.fill();
  ctx.shadowColor = "rgba(0,0,0,.5)"; ctx.shadowBlur = 18; ctx.shadowOffsetY = 6;
  rr(ctx, p.x, p.y, p.w, p.h, 12); ctx.fillStyle = "#000"; ctx.fill();
  ctx.restore();
  ctx.save();
  rr(ctx, p.x, p.y, p.w, p.h, 12); ctx.clip();
  ctx.drawImage(panelImage(index, game, time), p.x, p.y);
  const scene = currentScene(game);
  for (const spot of diffSpots(scene)) {
    const cx = p.x + spot.x * p.w, cy = p.y + spot.y * p.h, r = spot.r * p.w * 0.92;
    if (game.found.has(spot.id)) drawMarker(ctx, cx, cy, r, now, now - game.lastFoundAt < 1.2);
    else if (game.hintId === spot.id && now < game.hintUntil) drawHintRing(ctx, cx, cy, r, now);
  }
  if (game.wrongMark && game.wrongMark.panel === index && now < game.wrongMark.until) {
    const cx = p.x + game.wrongMark.x * p.w, cy = p.y + game.wrongMark.y * p.h;
    ctx.strokeStyle = "#ef476f"; ctx.lineWidth = 6; ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(cx - 15, cy - 15); ctx.lineTo(cx + 15, cy + 15);
    ctx.moveTo(cx + 15, cy - 15); ctx.lineTo(cx - 15, cy + 15);
    ctx.stroke();
  }
  if (game.lens && pointer && pointer.panel === index) drawLens(ctx, index, game, time, pointer);
  ctx.restore();
  text(ctx, index === 0 ? "ORIGINAL" : "FESTIVAL COPY", p.x + 14, p.y + 20, 15,
    "rgba(255,255,255,.95)", "left", 800);
}
function drawLens(ctx, index, game, time, pointer) {
  const p = PANELS[index], R = 92, zoom = 2.1;
  const img = panelImage(index, game, time);
  const sx = pointer.nx * p.w, sy = pointer.ny * p.h;
  ctx.save();
  ctx.beginPath(); ctx.arc(pointer.x, pointer.y, R, 0, Math.PI * 2); ctx.clip();
  ctx.drawImage(img, sx - R / zoom, sy - R / zoom, (2 * R) / zoom, (2 * R) / zoom,
    pointer.x - R, pointer.y - R, 2 * R, 2 * R);
  ctx.restore();
  ctx.lineWidth = 5; ctx.strokeStyle = "#ffd166";
  ctx.beginPath(); ctx.arc(pointer.x, pointer.y, R, 0, Math.PI * 2); ctx.stroke();
  ctx.lineWidth = 2; ctx.strokeStyle = "rgba(255,255,255,.9)";
  ctx.beginPath();
  ctx.moveTo(pointer.x - 12, pointer.y); ctx.lineTo(pointer.x + 12, pointer.y);
  ctx.moveTo(pointer.x, pointer.y - 12); ctx.lineTo(pointer.x, pointer.y + 12);
  ctx.stroke();
  // handle
  ctx.strokeStyle = "#8a5a33"; ctx.lineWidth = 13; ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(pointer.x + R * 0.72, pointer.y + R * 0.72);
  ctx.lineTo(pointer.x + R * 1.18, pointer.y + R * 1.18);
  ctx.stroke();
}
function drawHud(ctx, game) {
  const scene = currentScene(game);
  text(ctx, "🎈 BALLOON TERRACE", 24, 34, 34, "#ffffff", "left", 900);
  text(ctx, scene.name, 26, 72, 19, "#ffd166", "left", 700);
  // big remaining counter, dead centre
  const left = remaining(game);
  rr(ctx, VIEW.w / 2 - 128, 12, 256, 76, 18);
  ctx.fillStyle = left === 0 ? "#06d6a0" : "#ffd166"; ctx.fill();
  text(ctx, left === 0 ? "ALL FOUND!" : `${left} LEFT`, VIEW.w / 2, 51, 44, "#17233f", "center", 900);
  // score block right
  text(ctx, `SCORE ${game.score}`, VIEW.w - 24, 30, 27, "#ffffff", "right", 900);
  const par = formatClock(RULES.parSeconds);
  text(ctx, `⏱ ${formatClock(game.elapsed)} / par ${par}   ·   combo x${Math.max(1, game.combo)}   ·   hints ${game.hintsLeft}`,
    VIEW.w - 24, 68, 18, "#c7d2f2", "right", 700);
  // scene tabs
  SCENES.forEach((s, i) => {
    const x = 24 + i * 52, y = 566;
    rr(ctx, x, y, 44, 34, 9);
    ctx.fillStyle = i === game.sceneIndex ? "#ffd166" : "rgba(255,255,255,.14)"; ctx.fill();
    text(ctx, String(i + 1), x + 22, y + 18, 19, i === game.sceneIndex ? "#17233f" : "#dbe4ff", "center", 900);
  });
  // progress bar + pips
  const total = scene.diffs.length, done = game.found.size;
  const bx = 248, bw = 784;
  rr(ctx, bx, 574, bw, 18, 9); ctx.fillStyle = "rgba(255,255,255,.16)"; ctx.fill();
  if (done > 0) {
    rr(ctx, bx, 574, Math.max(18, (bw * done) / total), 18, 9);
    ctx.fillStyle = "#06d6a0"; ctx.fill();
  }
  text(ctx, `${done}/${total} found`, bx + bw + 18, 584, 18, "#dbe4ff", "left", 800);
  text(ctx, game.message, VIEW.w / 2, 620, 21, "#ffffff", "center", 700);
}
function drawButtons(ctx, game, hoverId) {
  for (const b of BUTTONS) {
    const active = (b.id === "lens" && game.lens) || (b.id === "pause" && game.paused) ||
      (b.id === "mute" && game.muted) || (b.id === "next" && game.sceneDone);
    const dim = b.id === "next" && !game.sceneDone;
    rr(ctx, b.x, b.y, b.w, b.h, 13);
    ctx.fillStyle = active ? "#ffd166" : hoverId === b.id ? "rgba(255,255,255,.30)" : "rgba(255,255,255,.15)";
    ctx.fill();
    ctx.lineWidth = 1.6; ctx.strokeStyle = "rgba(255,255,255,.35)"; ctx.stroke();
    let label = b.label;
    if (b.id === "hint") label = `💡 Hint (${game.hintsLeft})`;
    if (b.id === "lens") label = game.lens ? "🔍 Lens on" : "🔍 Lens";
    if (b.id === "pause") label = game.paused ? "▶ Resume" : "⏸ Pause";
    if (b.id === "mute") label = game.muted ? "🔇 Muted" : "🔊 Sound";
    if (b.id === "restart") label = "↺ Restart";
    if (b.id === "next") label = game.campaignDone ? "★ Festival done" : "Next scene →";
    text(ctx, label, b.x + b.w / 2, b.y + b.h / 2 + 1, 20,
      active ? "#17233f" : dim ? "rgba(219,228,255,.45)" : "#ffffff", "center", 800);
  }
  text(ctx, KEYS_HELP, VIEW.w / 2, 706, 15, "rgba(199,210,242,.85)", "center", 600);
}
function drawOverlay(ctx, game, now) {
  if (game.paused && !game.sceneDone) {
    ctx.fillStyle = "rgba(10,14,34,.72)"; ctx.fillRect(0, 96, VIEW.w, 470);
    text(ctx, "⏸ PAUSED", VIEW.w / 2, 300, 56, "#ffffff", "center", 900);
    text(ctx, "Press P or Resume to keep hunting.", VIEW.w / 2, 352, 22, "#c7d2f2", "center", 700);
    return;
  }
  if (!game.sceneDone) return;
  ctx.fillStyle = "rgba(10,14,34,.55)"; ctx.fillRect(0, 96, VIEW.w, 470);
  const cx = VIEW.w / 2, cy = 330;
  rr(ctx, cx - 330, cy - 150, 660, 300, 26);
  ctx.fillStyle = "rgba(247,243,232,.97)"; ctx.fill();
  ctx.lineWidth = 4; ctx.strokeStyle = "#ffd166"; ctx.stroke();
  text(ctx, game.campaignDone ? "🏆 FESTIVAL COMPLETE!" : "🎉 SCENE COMPLETE!", cx, cy - 102, 40, "#17233f", "center", 900);
  for (let i = 0; i < 3; i++) {
    const sx = cx + (i - 1) * 92, sy = cy - 34 + Math.sin(now * 3 + i) * 3;
    drawStar(ctx, sx, sy, 34, i < game.stars ? "#ffb703" : "#d8d2c4");
  }
  text(ctx, `Time ${formatClock(game.elapsed)}  ·  mistakes ${game.mistakes}  ·  best combo x${Math.max(1, game.bestCombo)}`,
    cx, cy + 34, 22, "#3c4a6b", "center", 700);
  text(ctx, `Score ${game.score}`, cx, cy + 74, 32, "#17233f", "center", 900);
  text(ctx, game.campaignDone ? "All 40 differences across the valley — bravo!"
    : "Press Next scene (or N) for the next hour of the festival.",
    cx, cy + 118, 19, "#3c4a6b", "center", 700);
}
export function drawReticle(ctx, reticle, now) {
  if (!reticle.visible) return;
  const p = PANELS[reticle.panel];
  const cx = p.x + reticle.nx * p.w, cy = p.y + reticle.ny * p.h;
  ctx.save();
  ctx.lineWidth = 3.4; ctx.strokeStyle = "#ffd166";
  ctx.setLineDash([8, 6]); ctx.lineDashOffset = -now * 30;
  ctx.beginPath(); ctx.arc(cx, cy, 30, 0, Math.PI * 2); ctx.stroke();
  ctx.setLineDash([]);
  ctx.beginPath();
  ctx.moveTo(cx - 40, cy); ctx.lineTo(cx - 18, cy);
  ctx.moveTo(cx + 18, cy); ctx.lineTo(cx + 40, cy);
  ctx.moveTo(cx, cy - 40); ctx.lineTo(cx, cy - 18);
  ctx.moveTo(cx, cy + 18); ctx.lineTo(cx, cy + 40);
  ctx.stroke();
  ctx.restore();
}
export function render(ctx, game, now, time, pointer, reticle, hoverId) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW.h);
  g.addColorStop(0, "#1b2650"); g.addColorStop(1, "#10182e");
  ctx.fillStyle = g; ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  drawHud(ctx, game);
  drawPanel(ctx, 0, game, now, time, pointer);
  drawPanel(ctx, 1, game, now, time, pointer);
  drawReticle(ctx, reticle, now);
  drawButtons(ctx, game, hoverId);
  drawOverlay(ctx, game, now);
}
