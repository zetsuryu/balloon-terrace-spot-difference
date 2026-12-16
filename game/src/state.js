// Pure game state: scenes, found differences, score, combo, hints, clock.
// No DOM here, so the rules can be unit-tested under Node.
import { RULES } from "./config.js";
import { SCENES } from "./scenes.js";
import { diffSpots } from "./paint.js";

export function createGame() {
  return {
    sceneIndex: 0,
    found: new Set(),       // difference ids found in the current scene
    score: 0,
    combo: 0,
    bestCombo: 0,
    mistakes: 0,
    hintsLeft: RULES.hintsPerScene,
    elapsed: 0,             // seconds in the current scene
    totalElapsed: 0,
    paused: false,
    muted: false,
    lens: false,
    message: "Find the 10 differences — click either picture!",
    lastFoundAt: -10,
    hintId: null,
    hintUntil: 0,
    wrongMark: null,        // {panel, x, y, until}
    sceneDone: false,
    campaignDone: false,
    stars: 0,
    completedScenes: 0,
  };
}
export function currentScene(game) { return SCENES[game.sceneIndex]; }
export function spots(game) { return diffSpots(currentScene(game)); }
export function remaining(game) { return currentScene(game).diffs.length - game.found.size; }

// Hit-test a normalized panel point. Returns the spot or null.
export function spotAt(game, nx, ny) {
  for (const spot of spots(game)) {
    if (game.found.has(spot.id)) continue;
    const dx = (nx - spot.x) / (spot.r * RULES.hitSlack);
    const dy = (ny - spot.y) / (spot.r * RULES.hitSlack * 1.35); // panels are wider than tall
    if (dx * dx + dy * dy <= 1) return spot;
  }
  return null;
}
export function applyFind(game, spot, now) {
  game.found.add(spot.id);
  game.combo += 1;
  game.bestCombo = Math.max(game.bestCombo, game.combo);
  const gained = RULES.pointsPerFind + (game.combo - 1) * RULES.comboStep;
  game.score += gained;
  game.lastFoundAt = now;
  if (game.hintId === spot.id) game.hintId = null;
  game.message = `Found: ${spot.label}! +${gained}${game.combo > 1 ? `  ·  combo x${game.combo}` : ""}`;
  if (remaining(game) === 0) finishScene(game);
  return gained;
}
export function applyWrong(game, panel, nx, ny, now) {
  game.mistakes += 1;
  game.combo = 0;
  game.score = Math.max(0, game.score - RULES.wrongPenalty);
  game.elapsed += RULES.wrongTimePenalty;
  game.wrongMark = { panel, x: nx, y: ny, until: now + 0.7 };
  game.message = `Not a difference — −${RULES.wrongPenalty} pts, +${RULES.wrongTimePenalty}s`;
}
export function useHint(game, now) {
  if (game.hintsLeft <= 0 || game.sceneDone) {
    game.message = "No hints left in this scene.";
    return null;
  }
  const unfound = spots(game).filter((s) => !game.found.has(s.id));
  if (!unfound.length) return null;
  const pick = unfound[Math.floor(Math.random() * unfound.length)];
  game.hintsLeft -= 1;
  game.hintId = pick.id;
  game.hintUntil = now + 2.4;
  game.score = Math.max(0, game.score - RULES.hintCost);
  game.message = `Hint: look for the ${pick.label} (−${RULES.hintCost} pts)`;
  return pick;
}
export function starsFor(game) {
  let stars = 1;
  if (game.elapsed <= RULES.parSeconds && game.mistakes <= 4) stars = 2;
  if (game.elapsed <= RULES.parSeconds * 0.65 && game.mistakes <= 1) stars = 3;
  return stars;
}
export function finishScene(game) {
  game.sceneDone = true;
  game.stars = starsFor(game);
  game.completedScenes = Math.max(game.completedScenes, game.sceneIndex + 1);
  const timeBonus = Math.max(0, Math.round((RULES.parSeconds - game.elapsed) * 2));
  game.score += timeBonus;
  game.campaignDone = game.sceneIndex === SCENES.length - 1;
  game.message = game.campaignDone
    ? "Festival complete — every difference found!"
    : `Scene complete! Time bonus +${timeBonus}`;
}
export function nextScene(game) {
  if (game.sceneIndex < SCENES.length - 1) loadScene(game, game.sceneIndex + 1);
}
export function loadScene(game, index) {
  game.sceneIndex = index;
  game.found = new Set();
  game.combo = 0;
  game.mistakes = 0;
  game.hintsLeft = RULES.hintsPerScene;
  game.elapsed = 0;
  game.sceneDone = false;
  game.campaignDone = false;
  game.hintId = null;
  game.wrongMark = null;
  game.message = `${currentScene(game).name} — find the 10 differences!`;
}
export function restartScene(game) {
  loadScene(game, game.sceneIndex);
  game.message = "Scene restarted — fresh eyes!";
}
export function tick(game, dt) {
  if (!game.paused && !game.sceneDone) {
    game.elapsed += dt;
    game.totalElapsed += dt;
  }
}
