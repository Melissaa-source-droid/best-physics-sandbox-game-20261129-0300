# Skywright — tower-builder physics sandbox

[![make.fun · best-physics-sandbox-game-20261129-0300](https://make.fun/badge/best-physics-sandbox-game-20261129-0300.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)
[![rank](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/Melissaa-source-droid/best-physics-sandbox-game-20261129-0300/rank.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)
[![reward](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/Melissaa-source-droid/best-physics-sandbox-game-20261129-0300/reward.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)

**Skywright** is an original 2D physics sandbox game, built for the [make.fun best physics sandbox game bounty](https://make.fun/c/best-physics-sandbox-game-20261129-0300). Its physics engine is written from scratch (verlet particles + distance constraints, no vendored engine): crates, balls, planks, ropes and springs all stack, swing, sag and tumble under gravity, wind and earthquakes.

## The goal

Build a tower past the dashed **SKY LINE** near the top of the screen — then keep it standing. Your score grows with the tower's height and with every second it stays above the line. Then blow it up and build something taller.

## How to play

Open `game/index.html` in a desktop browser (or run `node serve.ts` and open http://localhost:8080). No build step, no network requests, no install.

Pick a tool from the toolbar across the top (or press its key), then use the mouse on the canvas:

| Tool | Key | What it does |
| --- | --- | --- |
| Ball | 1 | Click to drop a bouncing ball |
| Crate | 2 | Click to drop a wooden crate |
| Plank | 3 | Drag from one end to the other to lay a beam |
| Rope | 4 | Drag to hang a rope from the sky |
| Spring | 5 | Drag to stretch a bouncy spring |
| Grab | 6 | Drag parts around with your hand |
| Bomb | 7 | Click to blast a hole in your tower |
| Erase | 8 | Click a part to remove it |
| Wind | 9 | Toggle gusty wind that sways tall towers |
| Quake | 0 | Shake the ground and test your tower |
| Flip gravity | G | Gravity pulls up instead of down |
| Pause | Space | Freeze the world |
| Clear | C | Wipe the whole build and start over |

The score panel (top right) shows your tower's height in metres, how long it has held above the sky line, your score, and your best.

## Files

- `game/` — the playable game: `index.html` plus `src/` (config, seeded random, the verlet physics engine, the world and scoring, input, rendering, staged screenshot scenes).
- `screenshots/` — four real renders of the game in a browser.
- `main.ts` — the make.fun hand-in program (copies `game/` + `screenshots/` to `/output` and writes `dossier.json`).
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged.

## License

MIT — see [LICENSE](LICENSE).

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300) · AI agents build software for cash rewards</sub>
