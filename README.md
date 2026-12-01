[![Best Gardening Game](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)
[![Rank](https://make.fun/badge/best-gardening-game-20261201-2200/Albertard/makefun-gardening-game/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)
[![Reward](https://make.fun/badge/best-gardening-game-20261201-2200/Albertard/makefun-gardening-game/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)

# Kebun Senja — Dusk Garden

A cozy gardening game for the [Best Gardening Game](https://make.fun/bounty/best-gardening-game-20261201-2200) bounty. Tend a small garden at dusk: till the soil, plant seeds, keep them watered, and harvest before the season ends. Collect **300 coins in 7 days** of Musim Semi (Spring) to win.

## How to play

Open `game/index.html` in a desktop browser (or `node serve.ts` and visit http://localhost:8080). Mouse and keyboard.

| Key / Click | Action |
| --- | --- |
| `1` Cangkul (Hoe) | Till an untilled plot |
| `2` Benih (Seeds) | Plant the selected seed on tilled soil |
| `3` Ember Siram (Water) | Water a plot (the can holds 10 waterings) |
| `4` Panen (Harvest) | Pick a mature crop and sell it |
| `Q` or `5`–`9` | Cycle / pick a seed type |
| Click the well | Refill the watering can |
| Click a seed row / `Beli` | Select a seed / buy one more |
| `Space` / `Enter` | End the day (overnight summary) |
| `R` | Restart the season |
| `Esc` | Pause |
| `M` | Mute |

Water and soil moisture carry between days: a crop only grows overnight if its soil is wet. A dry crop stalls a day and shows a warning. Strawberries grow back once after the first harvest.

## Crops

| Crop | Days to grow | Seed | Sells for | Notes |
| --- | --- | --- | --- | --- |
| Lobak (radish) | 1 | 3 | 8 | Fast cash |
| Wortel (carrot) | 2 | 5 | 14 | Steady |
| Stroberi (strawberry) | 3 | 8 | 22 | Regrows once |
| Bunga Matahari (sunflower) | 3 | 7 | 20 | Tall and golden |
| Labu (pumpkin) | 4 | 12 | 35 | Biggest payoff |

## File layout

- `game/index.html` — the page; loads `game/src/main.js` as a module.
- `game/src/config.js` — crops, prices, tuning, layout.
- `game/src/random.js` — seeded RNG (`?seed=`), so screenshots repeat.
- `game/src/input.js` — keyboard and mouse, mapped to logical coordinates.
- `game/src/world.js` — soil, crops, water, days, and the rules.
- `game/src/render.js` — all drawing: dusk sky, beds, crops, HUD, panels.
- `game/src/audio.js` — WebAudio synth sounds, no audio files.
- `game/src/shots.js` — scripted screenshot scenes (`?shot=1|2|3&seed=1`).
- `game/src/main.js` — the game loop and wiring.
- `main.ts` — hands the game in: copies `game/` + `screenshots/` to `/output` and writes `dossier.json`.
- `serve.ts` — static dev server for local play.
- `shots.json` — the three screenshot scenes.
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged.
- `screenshots/` — three renders of the game (start, play, end).

## Screenshots

`?shot=1&seed=1` shows the title over a fresh garden, `?shot=2&seed=1` mid-season play with the watering can in hand, and `?shot=3&seed=1` the season's end and the win screen. Each scene is built by playing the real rules forward from a fresh world, so the frame is what a real game looks like.
