[![make.fun · best-two-player-fighting-game-20261129-1200](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/huahhhas/ember-fists-duel/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/huahhhas/ember-fists-duel/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)

# Ember Fists — Two-Player Fighting Game

An original two-player fighting game that plays offline in a desktop browser from static files. **Raya Ember**, the forge-fire brawler, faces **Soren Gale**, the storm-wind duellist, in a sunset festival arena. Best of three rounds, 60 seconds a round, first to two rounds takes the match.

## How to play

Open `game/index.html` in desktop Chrome (or serve `game/` with any static server). No build step, no network requests, no copied assets — all art is drawn in code and all sound is synthesised with WebAudio.

**Player 1 — Raya Ember**
- `A` / `D` move, `W` jump, `S` crouch / block
- `F` jab (fast, short) · `G` heavy punch (slow, hard) · `H` kick (long reach)
- `T` special: Ember Uppercut — costs 50 meter, launches the opponent

**Player 2 — Soren Gale**
- `←` / `→` move, `↑` jump, `↓` crouch / block
- `K` jab · `L` heavy punch · `M` kick
- `N` special: Gale Uppercut — costs 50 meter, launches the opponent

`Space` / click starts and rematches. `P` pauses. Meter builds when you land hits and when you block; a blocked hit takes only 1 chip damage.

## What is in the game

- Two fighters on one screen with distinct silhouettes, colours and moves
- Health bars with trailing chip-damage, a round timer, round pips and meter bars
- Moves with distinct reach, startup, active and recovery frames; hitstop, knockback, hit sparks, screen shake and a launch on the uppercut
- Blocking and crouching, jumping, best-of-three rounds, KO and time-up decisions, a winner screen and rematch
- Deterministic screenshot states: `?shot=start`, `?shot=play` and `?shot=end` (with `&seed=1`) stage reproducible scenes

## Files

- `game/index.html` — the page
- `game/src/config.js` — tuning numbers and colours
- `game/src/fighters.js` — the two fighters and every move
- `game/src/world.js` — the fight: physics, combat, rounds, particles
- `game/src/input.js` — two-player keyboard input
- `game/src/audio.js` — synthesised sound effects
- `game/src/render.js` — the arena, the fighters and the HUD
- `game/src/shots.js` — the deterministic screenshot scenes
- `game/src/main.js` — boot and the game loop
- `main.ts` — hands the game in (copies `game/` and `screenshots/` to the output dir and writes `dossier.json`)
- `screenshots/` — real renders of the game: title, mid-fight and match-won

## License

MIT — see `LICENSE`.
