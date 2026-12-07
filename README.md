![make.fun bounty](https://make.fun/badge/best-soccer-game-20261207-1600.svg)
![rank](https://make.fun/badge/best-soccer-game-20261207-1600/indra260/soccer-game/rank.svg)
![reward](https://make.fun/badge/best-soccer-game-20261207-1600/indra260/soccer-game/reward.svg)

# Lantern Quay Derby — 7v7 Harbor Soccer

A complete arcade soccer match built for the [make.fun bounty “Make the best soccer game”](https://make.fun/competitions/best-soccer-game-20261207-1600). On a floodlit pitch squeezed between the harbor stands, the **Quay Lanterns** (teal and gold) face the **Foghorn Rovers** (crimson) under strings of festival lanterns. Two halves, teams swap ends, and the match ends with a full-time stats screen.

Open `game/index.html` in desktop Chrome (or run `node serve.ts` and visit http://localhost:8080). No network, no build step, no install.

## How to play

| Key / mouse | Action |
|---|---|
| W A S D / arrows | Move the ringed Lantern |
| Mouse | Aim passes and shots |
| Click / J | Pass to the teammate nearest your aim (lead pass, through ball when aiming far) |
| Hold SPACE / right mouse, release | Charge a shot — power meter fills, overcharge skies it |
| Q / Tab | Switch player |
| E | Tackle (late ones give away a free kick) |
| SHIFT | Sprint — drains the stamina arc around your player |
| 1 / 2 / 3 on title | Rookie / Pro / Legend difficulty |
| P / M / R | Pause / mute / restart |
| Enter | Kick off, rematch after full-time |

## The match

- **7v7 with real roles** — keeper, two backs, two midfielders, winger and striker per side. Teammates offer width and forward runs; opponents press with one or two hunters while the rest hold a goal-side shape, and the keeper tracks the ball, rushes through balls and parries shots.
- **Ball feel** — passes travel with weight, charged shots rise and dip with a shrinking shadow, the ball clangs off both posts, bounces once, and leaves a speed trail.
- **Full rules flow** — throw-ins, corners swung into the box, goal kicks, free kicks for late tackles, goal celebrations with confetti and a scorer banner, kickoff resets, half-time with swapped ends, and a 90-minute clock over a 3-minute match.
- **Broadcast HUD** — score bug, clock and half, live shots / on-target / possession chips, a commentary log that calls goals, saves, posts and fouls, and a formation minimap.
- **Sound from nothing** — whistle, kicks, post clang, crowd bed that swells on goals and saves, all synthesized with WebAudio. All names, kits and art are original.

## Files

- `game/index.html` — the page; `game/src/` — one clear job per file: `config.js` (teams, formation, difficulty, commentary lines), `match.js` (clock, possession, actions, restarts, stats), `ai.js` (role homes, pressing, keeper, carrier decisions), `physics.js` (ball flight, posts, bounds), `render.js` (harbor pitch, kits, HUD, title and full-time screens), `input.js` (keyboard + mouse), `audio.js` (synthesized match sound), `particles.js` (confetti and grass spray), `shots.js` (staged screenshot scenes), `random.js` (seeded RNG), `main.js` (loop and controls).
- `main.ts` — copies `game/` + `screenshots/` to `/output` and writes `dossier.json` (run: `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts`).
- `screenshots/` — real renders of the game: `1-cover.jpg` (cover), `2-press.jpg`, `3-goal.jpg`, `4-fulltime.jpg`, staged with `?shot=<name>&seed=7`.
- `shots.json` — the deterministic shot list used to capture them.
- `vendor/makefun-game.ts` — the make.fun library, copied unchanged from the kit.

Screenshot scenes are staged deterministically with `?shot=cover|play|goal|fulltime&seed=7`; normal play needs no query string.

## License

MIT — see `LICENSE`.
