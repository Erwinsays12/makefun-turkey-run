[![make.fun](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/c/turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/Erwinsays12/makefun-turkey-run/rank.svg)](https://make.fun/c/turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/Erwinsays12/makefun-turkey-run/reward.svg)](https://make.fun/c/turkey-run-game-01)

# Gobble Dash — A Turkey Escape

Thanksgiving is coming, and you are the dinner. **Gobble Dash** is a side-scrolling turkey escape game: outrun the farmer from the farmyard, through the barn at dusk, and into the kitchen at night — 1500 metres to the woods and freedom.

## How to play

- **Space / ↑ / W / click** — jump (press again mid-air for a double jump)
- **↓ / S** — slide under low branches and hanging knives; press it inside a haystack to **hide** while the farmer loses your trail
- **P** — pause, **M** — mute

Jump the fences, pumpkins and the roaring oven. Slide under the branches. Dodge the falling carving knives — and the ones that fly straight at you. Grab corn (+10), golden feathers (+50) and pumpkin pie (+1 heart). Every clean dodge and every cob puts a little more road between you and the farmer; every hit lets him surge closer. Three hearts, one farmer, no second dinner.

## Stages

1. **The Farmyard** — golden hour, fences and pumpkins, the barn in the distance
2. **The Barn** — dusk, lanterns, flying knives join the chase
3. **The Kitchen** — night, the oven is hot and the knives are everywhere

Reach 1500 m and the end screen reads **ESCAPED!** — get caught and it reads **CAUGHT FOR DINNER**.

## Tech

- Plain static files under `game/` — no build step, no network requests, no libraries
- Canvas 2D art drawn in code, WebAudio sound synthesised in code (gobbles included)
- Fixed-timestep simulation with a seeded RNG (`?seed=N` reproduces a run); `?shot=start|play|kitchen|end` stages the four screenshots
- Serve locally with `node serve.ts`, then open http://localhost:8080

Built for the [turkey-run-game-01](https://make.fun/c/turkey-run-game-01) bounty on [make.fun](https://make.fun/).
