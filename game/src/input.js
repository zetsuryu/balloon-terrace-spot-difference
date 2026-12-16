// Pointer + keyboard input. Translates raw events into game actions via a
// handler object supplied by main.js; owns the keyboard reticle position.
import { PANELS, clamp } from "./config.js";
import { buttonAt } from "./ui.js";

export function panelPoint(x, y) {
  for (let i = 0; i < PANELS.length; i++) {
    const p = PANELS[i];
    if (x >= p.x && x <= p.x + p.w && y >= p.y && y <= p.y + p.h) {
      return { panel: i, x, y, nx: (x - p.x) / p.w, ny: (y - p.y) / p.h };
    }
  }
  return null;
}
export function attachInput(canvas, handlers) {
  const reticle = { panel: 1, nx: 0.5, ny: 0.45, visible: false };
  let pointer = null, hoverId = null;
  function toGame(ev) {
    const r = canvas.getBoundingClientRect();
    return {
      x: ((ev.clientX - r.left) / r.width) * canvas.width,
      y: ((ev.clientY - r.top) / r.height) * canvas.height,
    };
  }
  canvas.addEventListener("pointermove", (ev) => {
    const { x, y } = toGame(ev);
    pointer = panelPoint(x, y);
    const b = buttonAt(x, y);
    hoverId = b ? b.id : null;
    canvas.style.cursor = b ? "pointer" : pointer ? "crosshair" : "default";
  });
  canvas.addEventListener("pointerleave", () => { pointer = null; hoverId = null; });
  canvas.addEventListener("pointerdown", (ev) => {
    canvas.focus();
    const { x, y } = toGame(ev);
    const b = buttonAt(x, y);
    if (b) { handlers.button(b.id); return; }
    // scene tabs
    for (let i = 0; i < 4; i++) {
      const tx = 24 + i * 52;
      if (x >= tx && x <= tx + 44 && y >= 566 && y <= 600) { handlers.sceneTab(i); return; }
    }
    const hit = panelPoint(x, y);
    if (hit) handlers.guess(hit.panel, hit.nx, hit.ny);
  });
  canvas.addEventListener("keydown", (ev) => {
    const step = ev.shiftKey ? 0.012 : 0.045;
    const k = ev.key.toLowerCase();
    if (k.startsWith("arrow")) {
      ev.preventDefault();
      reticle.visible = true;
      if (k === "arrowleft") reticle.nx -= step;
      if (k === "arrowright") reticle.nx += step;
      if (k === "arrowup") reticle.ny -= step;
      if (k === "arrowdown") reticle.ny += step;
      if (reticle.nx < 0 && reticle.panel === 1) { reticle.panel = 0; reticle.nx = 1; }
      if (reticle.nx > 1 && reticle.panel === 0) { reticle.panel = 1; reticle.nx = 0; }
      reticle.nx = clamp(reticle.nx, 0, 1);
      reticle.ny = clamp(reticle.ny, 0, 1);
    } else if (k === "enter" || k === " ") {
      ev.preventDefault();
      reticle.visible = true;
      handlers.guess(reticle.panel, reticle.nx, reticle.ny);
    } else if (k === "h") handlers.button("hint");
    else if (k === "l") handlers.button("lens");
    else if (k === "p") handlers.button("pause");
    else if (k === "m") handlers.button("mute");
    else if (k === "r") handlers.button("restart");
    else if (k === "n") handlers.button("next");
    else if (k >= "1" && k <= "4") handlers.sceneTab(Number(k) - 1);
  });
  return {
    get pointer() { return pointer; },
    get hoverId() { return hoverId; },
    reticle,
    setPointer(p) { pointer = p; },
  };
}
