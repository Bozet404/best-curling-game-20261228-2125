# Aurora Sheet — Curling

[![make.fun competition](https://make.fun/badge/best-curling-game-20261228-2125.svg)](https://make.fun/c/best-curling-game-20261228-2125)
[![rank](https://make.fun/badge/best-curling-game-20261228-2125/Bozet404/best-curling-game-20261228-2125/rank.svg)](https://make.fun/c/best-curling-game-20261228-2125)
[![reward](https://make.fun/badge/best-curling-game-20261228-2125/Bozet404/best-curling-game-20261228-2125/reward.svg)](https://make.fun/c/best-curling-game-20261228-2125)

An original curling game built for the make.fun
[best curling game bounty](https://make.fun/c/best-curling-game-20261228-2125).
Skip the red stones against the Aurora Curling Club over 4 ends,
four stones each per end, hammer and last-stone advantage included.

## Play

Open `game/index.html` in a desktop browser — no network, no build step.

- **Aim** with the mouse or ←/→; the dotted line predicts the curl.
- **Turn** with Q (in-turn) / E (out-turn).
- **Weight:** hold SPACE or the mouse to charge, release to throw,
  or set the slider and press Throw.
- **Sweep** while your stone slides — mash SPACE / S or wiggle the
  mouse. The brushes carry the stone farther and bend its line,
  leaving a visible brush trail on the ice.
- Draws, guards, freezes and take-outs all work: stones collide,
  hog-line and back-line rules apply, closest stone scores.
- Three opposing skips (Club / Provincial / World) read the house
  and call their own shots. An Exhibition end drops you straight
  into a late-end tactical position.

## Layout

- `game/physics.js` — sliding, curl, sweeping, collisions, scoring
- `game/ai.js` — the opposing skip's shot selection
- `game/render.js` — ice, house, stones, brush trails, brooms
- `game/sound.js` — synthesized rink sounds
- `game/main.js` — match flow: ends, hammer, turns, controls
- `main.ts` — hand-in program that writes the dossier

MIT licensed.
