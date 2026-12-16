![make.fun](https://make.fun/badge/best-spot-the-difference-game-20261216-0400.svg)
![rank](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/srakart28/second-glance-museum/rank.svg)
![reward](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/srakart28/second-glance-museum/reward.svg)

Built for the make.fun bounty [Make the best spot the difference game](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400).

# Second Glance — Museum of Almosts

Every exhibit in this museum hangs twice: **THE ORIGINAL** and **THE COPY** —
and the copy always lies in exactly eight places. Things vanish, change
colour, flip, grow, shrink, shift, gain spots, or quietly become something
else. Find all **1,200 differences** across **150 exhibits** in 15 galleries:
Harbour, Clockwork, Amber, Frost, Coral, Lantern, Alpine, Library, Caravan,
Reliquary, Arcade, Harvest, Aquarium, Cherry and Planetarium.

Every painting is drawn in code (~75 objects per picture, 28 object kinds,
no image or audio assets) and seeded, so each exhibit is identical on every
visit — except for the copy's eight lies.

## Play

Open `game/index.html` in a desktop browser (offline, no network), or serve it:

```
node serve.ts        # http://localhost:8080
```

- Click a difference on **either** painting; gold rings mark finds on both,
  and the big counter shows how many are **LEFT**.
- Hold the mouse still for a ×1.9 magnifier lens that inspects without guessing.
- Keyboard: arrows move the reticle, Tab swaps painting, Enter marks,
  H hint (−75), G gallery map, M mode, R restart, N next exhibit.
- Modes: **Campaign** (150 exhibits), **Daily** (a fresh copy every day),
  **Blitz** (60 seconds per exhibit), **Zen** (no timer, no mistakes).
- Three wrong guesses end an exhibit (except Zen); streaks, par times,
  stars and the 150-exhibit gallery map track progress in localStorage.
- WebAudio synth sound effects, mutable; progress saved locally.

## Verify

```
node test.mjs        # all 150 exhibits: 8 spread, visible differences each
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # build the dossier
```

## License

MIT — see `LICENSE`. `vendor/makefun-game.ts` is the make.fun kit library,
copied unchanged as the kit requires.
