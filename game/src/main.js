// Balloon Terrace — entry point. Wires state, input, audio and rendering,
// and honours deep-link demo queries (?scene=&found=&still=1&hint=1&lens=1)
// so screenshots can stage any moment of play.
import { createGame, loadScene, nextScene, restartScene, spotAt, spots,
  applyFind, applyWrong, useHint, tick } from "./state.js";
import { render } from "./ui.js";
import { attachInput } from "./input.js";
import { sfx } from "./audio.js";
import { PANELS } from "./config.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
document.getElementById("fallback").remove();

const game = createGame();
const params = new URLSearchParams(location.search);
const still = params.get("still") === "1";
let frozenTime = 1.7; // a pleasant bob phase for stills
let startStamp = performance.now() / 1000;
let lastStamp = startStamp;

function nowSeconds() { return still ? frozenTime : performance.now() / 1000 - startStamp; }

function stageFromQuery() {
  const scene = Number(params.get("scene") || 1);
  if (scene >= 1 && scene <= 4) loadScene(game, scene - 1);
  const foundParam = params.get("found");
  if (foundParam !== null) {
    const ids = foundParam.includes(",")
      ? foundParam.split(",").map(Number)
      : spots(game).slice(0, Number(foundParam)).map((s) => s.id);
    for (const id of ids) {
      const spot = spots(game).find((s) => s.id === id);
      if (spot && !game.found.has(id)) applyFind(game, spot, nowSeconds());
    }
    game.elapsed = Number(params.get("clock") || 64);
    game.message = params.get("msg") || game.message;
  }
  if (params.get("hint") === "1") {
    const unfound = spots(game).find((s) => !game.found.has(s.id));
    if (unfound) { game.hintId = unfound.id; game.hintUntil = nowSeconds() + 999; }
  }
  if (params.get("lens") === "1") game.lens = true;
  if (params.get("paused") === "1") game.paused = true;
}
stageFromQuery();

const input = attachInput(canvas, {
  guess(panel, nx, ny) {
    if (game.paused || game.sceneDone) return;
    const spot = spotAt(game, nx, ny);
    if (spot) {
      applyFind(game, spot, nowSeconds());
      sfx.find(game.combo, game.muted);
      if (game.sceneDone) sfx.win(game.muted);
    } else {
      applyWrong(game, panel, nx, ny, nowSeconds());
      sfx.wrong(game.muted);
    }
  },
  button(id) {
    const now = nowSeconds();
    if (id === "hint") { if (useHint(game, now)) sfx.hint(game.muted); }
    else if (id === "lens") { game.lens = !game.lens; sfx.click(game.muted); }
    else if (id === "pause") { game.paused = !game.paused; sfx.click(game.muted); }
    else if (id === "mute") { game.muted = !game.muted; sfx.click(game.muted); }
    else if (id === "restart") { restartScene(game); sfx.click(game.muted); }
    else if (id === "next") {
      if (game.sceneDone && !game.campaignDone) { nextScene(game); sfx.click(game.muted); }
      else if (game.campaignDone) { loadScene(game, 0); game.score = 0; }
      else game.message = "Finish this scene first — the festival waits!";
    }
  },
  sceneTab(i) {
    if (i !== game.sceneIndex) { loadScene(game, i); sfx.click(game.muted); }
  },
});
if (params.get("lens") === "1") {
  // stage the magnifier over the right hut so its window fills the lens
  const p = PANELS[1];
  input.setPointer({ panel: 1, x: p.x + p.w * 0.72, y: p.y + p.h * 0.74, nx: 0.72, ny: 0.74 });
}
if (params.get("reticle") === "1") {
  input.reticle.visible = true;
  input.reticle.panel = 0; input.reticle.nx = 0.56; input.reticle.ny = 0.38;
}

function frame() {
  const stamp = performance.now() / 1000;
  const dt = Math.min(0.1, stamp - lastStamp);
  lastStamp = stamp;
  if (!still) tick(game, dt);
  const t = nowSeconds();
  render(ctx, game, t, t, input.pointer, input.reticle, input.hoverId);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
canvas.focus();
