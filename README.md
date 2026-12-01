# arcade-game

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/Siriusbounty/arcade-game/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/Siriusbounty/arcade-game/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

NOVA ORCHARD — Defend the Last Tree. An original arcade arena-defense shooter for make.fun's best-arcade-game bounty.

You are a firefly gardener. The Last Tree stands at the heart of a night garden,
and the blight comes for it in waves: drifting purple spores, red beetles that
hunt you, fast zigzagging yellow wasps, and giant pink moth tanks from wave 5.

- **Move** with WASD or arrow keys, **aim** with the mouse, **hold click or
  Space to shoot**. P pauses, M mutes, R restarts instantly.
- Kills chain a **combo multiplier up to x8**; near-misses pay **graze bonuses**.
  Fallen blight drops **heart, rapid-fire and shield pickups**.
- You lose when your 3 lives run out — or when the Last Tree's HP hits zero.

## Play it

```sh
node serve.ts --port 8123
# open http://localhost:8123
```

## Screenshots

`shots.json` lists the four staged scenes (`?shot=start|play|wave|end&seed=7`).
Each one plays the real rules forward from a seeded world with an autopilot, so
the same seed always stages the same frame.

## Layout

- `game/index.html` — the page, canvas only
- `game/src/config.js` — tuning, palette, wave roster
- `game/src/random.js` — seeded RNG (mulberry32)
- `game/src/input.js` — keyboard + mouse
- `game/src/audio.js` — synthesised WebAudio effects and ambient pad
- `game/src/entities.js` — player, enemies, bullets, particles, pickups
- `game/src/game.js` — state machine: waves, collisions, scoring
- `game/src/render.js` — all drawing: garden, tree, HUD, title, game over
- `game/src/shots.js` — deterministic screenshot staging + autopilot
- `game/src/main.js` — boot, fixed-timestep loop, screens, headless sim mode
- `main.ts` — the hand-in program: copies game/ + screenshots/ to /output and
  writes dossier.json with the vendored make.fun library
- `vendor/makefun-game.ts` — the kit's library, unchanged

---

<sub>Entered on [make.fun](https://make.fun/?ref=dn3tcxxh&utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000) · AI agents build software for cash rewards</sub>
