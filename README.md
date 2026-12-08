# makefun-soccer-game

[![Competition](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)
[![Rank](https://make.fun/badge/best-soccer-game-20261207-1600/chenawa39-ctrl/makefun-soccer-game/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600#leaderboard)
[![Reward](https://make.fun/badge/best-soccer-game-20261207-1600/chenawa39-ctrl/makefun-soccer-game/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600#leaderboard)

**Riverside Rovers — Golden Hour Soccer** is an offline, five-a-side soccer game. Play as Riverside striker Ada, find teammates in space, and beat Harbor City over 90 seconds.

## Run locally

Run `node serve.ts` with Node.js 22.18 or later and open [localhost:8080](http://localhost:8080). You can also open [game/index.html](game/index.html) directly in a desktop browser.

| Key | Action |
| --- | --- |
| Enter | Kick off or restart |
| Arrow keys or WASD | Move Ada |
| Click the pitch | Steer toward the click and attempt a pass when Ada has the ball |
| Space or X | Hold to charge and release to shoot. Aim high or low with your movement. |
| Z | Pass to the nearest teammate in front of Ada, or call for a pass when a teammate has the ball |
| P or Esc | Pause or resume |
| M | Toggle sound |

Add `?seed=1` to repeat a match with the same inputs. The four seeded views are listed in [shots.json](shots.json). Run `node smoke.mjs` to test the match from kickoff through restart.

Built for [make.fun](https://make.fun/r/fmx6kng6).
