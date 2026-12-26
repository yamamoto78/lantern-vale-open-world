# Lantern Vale — an open-world lantern journey

[![make.fun bounty](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000)
![rank](https://make.fun/badge/best-open-world-game-20261224-0000/yamamoto78/lantern-vale-open-world/rank.svg)
![reward](https://make.fun/badge/best-open-world-game-20261224-0000/yamamoto78/lantern-vale-open-world/reward.svg)

Entry for the make.fun bounty **best-open-world-game-20261224-0000**:
https://make.fun/bounty/best-open-world-game-20261224-0000

## The game

Lantern Vale is a hand-drawn-feeling 2D open world in a single browser page —
no downloads, no network, every tree, house and lantern painted in code.
One valley, ten named landmarks, and a festival to save:

- **Explore freely**: Lanternwick Village, the Ember Shrine, Pell's Windmill,
  Mirror Lake, Snowcap Peak, Gullspire Light, Castle Thistledown, Amber
  Market, Reed Harbor and the Saffron Dunes, joined by a dirt-road route
  network, two bridges over the Lantern River, pinewood, meadows and dunes.
- **A quest chain**: carry lanterns and parcels between landmarks for the
  Festival of Returning Light, following the gold route line, compass,
  minimap and parchment world map.
- **Collect and kindle**: 12 fallen star shards to gather, 5 beacon towers
  to light (shrine, windmill, peak, castle, harbor).
- **Travel your way**: walk, sprint on stamina, click to set a route, or
  ride Bramble the Horse, the Market Cart, or sail the Harbor Boat.
- **A living vale**: day–night cycle with glowing lanterns at dusk, rain and
  fireflies, villagers with dialogue, particles, and generated WebAudio
  music and river ambience (starts on first input, **B** mutes).

## Controls

| Key | Action |
| --- | --- |
| WASD / Arrow keys | Move |
| Mouse click | Set a route marker and walk there |
| E | Talk · light a beacon · mount / dismount |
| Shift | Sprint (stamina) |
| M | World map |
| P / Esc | Pause |
| B | Sound on/off |
| Enter | Start from the title screen |

## Run it

Serve the `game/` folder with any static HTTP server and open `index.html`
in desktop Chrome, for example:

```sh
npx serve game        # or: python3 -m http.server -d game
```

The hand-in program (Node 22, standard library only) copies `game/` and
`screenshots/` to the output directory and writes `dossier.json`:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Layout

- `game/index.html` — the page and canvas.
- `game/src/world.js` — geography: biomes, river, roads, landmarks, scenery.
- `game/src/render.js` — painting the world, landmarks, actors and map.
- `game/src/player.js` — movement, sprinting, riding, boating, interaction.
- `game/src/quests.js` — the festival quest chain, shards and beacons.
- `game/src/hud.js` — quest tracker, minimap, compass, dialogue, screens.
- `game/src/input.js` / `game/src/audio.js` — keyboard+mouse, generated audio.
- `game/src/main.js` — game loop, day–night cycle, weather, screenshot hooks.
- `screenshots/` — four real renders of the game (1280×800 JPEG).
- `main.ts` + `vendor/makefun-game.ts` — the make.fun hand-in.
