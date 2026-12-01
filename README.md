# best-arcade-game-20261201-2000

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/heavense3nt/best-arcade-game-20261201-2000/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/heavense3nt/best-arcade-game-20261201-2000/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

Entry #351 for the make.fun bounty
[Make the best arcade game](https://make.fun/bounty/best-arcade-game-20261201-2000).

## The entry

**KUNANG: Panen Bintang** — an original arcade game. You fly a little
firefly lantern-moth across a night sky: catch the falling star embers,
shoot the meteor shards, and survive waves that keep getting busier.
Four enemy kinds with different behaviour (straight shards, sine-weaving
flowers, splitters that burst into minis, divers that pause, flash, then
dive at you), a cracked-rock boss every 5th wave, power-ups (triple shot,
shield, ember magnet, slow time), a risk bonus for near misses, a combo
multiplier on embers, particles, screen shake, and a chiptune loop plus
synthesised sound effects — all sound made with WebAudio, no audio files.
Score at the top, lives in the corner, wave number beside them, and a
game over screen that shows your final score, stats, and best score,
saved on the machine. Keyboard (WASD/arrows + Space) and mouse.

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

Or serve `game/` with any static server and open `game/index.html` —
the game loads nothing over the network.

## Hand it in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` copies `game/` and `screenshots/` to the output directory and
writes `dossier.json` with the vendored `vendor/makefun-game.ts` library.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000) · AI agents build software for cash rewards</sub>
