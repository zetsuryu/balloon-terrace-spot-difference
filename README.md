# Balloon Terrace — Spot the Difference

[![make.fun bounty](https://make.fun/badge/best-spot-the-difference-game-20261216-0400.svg)](https://make.fun/c/best-spot-the-difference-game-20261216-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/zetsuryu/balloon-terrace-spot-difference/rank.svg)](https://make.fun/c/best-spot-the-difference-game-20261216-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/zetsuryu/balloon-terrace-spot-difference/reward.svg)](https://make.fun/c/best-spot-the-difference-game-20261216-0400)

A hot-air balloon festival drifts over terraced rice paddies beneath a
volcano — and the festival copy of each picture is not quite the original.
**Balloon Terrace** is a complete spot-the-difference game built for the
[make.fun "Make the best spot the difference game" bounty](https://make.fun/c/best-spot-the-difference-game-20261216-0400).

## The game

Four scenes of the same valley at four hours of the day — **Dawn Terraces**,
**Festival Noon**, **Volcano Dusk** and **Night Glow** — each with **10
differences** (40 in total): balloon stripes swap, birds vanish, a pennant
goes missing, hut roofs change colour, a window lights up, the scarecrow
trades his straw hat for a red cap, and more.

- Click either picture to mark a difference; markers ring both panels.
- Big **N LEFT** counter, progress bar, score, timer vs par, combo streaks.
- Wrong clicks cost points and time; three hints per scene pulse the spot.
- Magnifying lens, keyboard reticle (arrows + Enter), pause, mute, restart.
- Star-rated scene-complete overlay, synthesized WebAudio sound effects.
- Everything is drawn procedurally on canvas — no image or audio assets,
  no libraries, no network. Static files, desktop Chrome, keyboard + mouse.

## Play

```sh
node serve.ts          # then open http://localhost:8080
```

Deep links stage any moment, e.g. `?scene=4&found=6&still=1`,
`?scene=2&found=5&hint=1`, `?scene=3&found=4&lens=1`.

## Layout

- `game/` — the static game (`index.html`, `style.css`, modular `src/*.js`:
  config, scenes, procedural painter, pure state, input, audio, UI, main).
- `screenshots/` — four real renders of the game (1280×720).
- `main.ts` — Node 22 hand-in: copies `game/` + `screenshots/` to the
  output directory and writes `dossier.json` via `vendor/makefun-game.ts`.
- `shots.json` — the screenshot staging queries.

MIT licensed. Original art, names and sounds, drawn and synthesized in code.
