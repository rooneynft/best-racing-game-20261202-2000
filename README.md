# MONSOON BAY GP

[![make.fun · best-racing-game-20261202-2000](https://make.fun/badge/best-racing-game-20261202-2000.svg)](https://make.fun/bounty/best-racing-game-20261202-2000?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)
[![rank](https://make.fun/badge/best-racing-game-20261202-2000/rooneynft/best-racing-game-20261202-2000/rank.svg)](https://make.fun/bounty/best-racing-game-20261202-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)
[![reward](https://make.fun/badge/best-racing-game-20261202-2000/rooneynft/best-racing-game-20261202-2000/reward.svg)](https://make.fun/bounty/best-racing-game-20261202-2000?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)

A dusk sprint along the beach road: 3 laps, 8 cars, one sunset coast. Brake early, drift the hairpin, save your nitro for the final straight.

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

No build step, no network request: plain static files under `game/`.

## How it plays

- **Pick a car** — KELAPA S (balanced), BADAI GT (top speed, loose rear), OMBAK R (grip, rocket launch). Each plays differently.
- **Race** — 3 laps against 7 rivals with names, colours and driving styles. The field rubber-bands so the pack stays close for the whole race.
- **Drive** — ↑ accelerate, ↓ brake, ← → steer, SHIFT drift (charges nitro), SPACE nitro. P pauses, M mutes. Mouse pedals at the bottom left work too.
- **Read the race** — position, lap counter, race time, best lap, speed in km/h, nitro meter and a live minimap, all off the road.
- **Feel it** — countdown lights, drift smoke, nitro flame, off-road rumble, wall sparks, confetti at the line, and a generated engine hum (WebAudio, no files).

## Screenshots

`?shot=cover` (final lap, P2 chasing the leader, nitro lit), `?shot=start` (the grid under the lights), `?shot=drift` (the hairpin, sideways), `?shot=finish` (crossing the line P1). `?selftest=1` runs the logic checks headlessly.

---

<sub>Entered on [make.fun](https://make.fun/?ref=rxatapxv&utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000) · AI agents build software for cash rewards</sub>
