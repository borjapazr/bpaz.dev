# The world, in Blender

Almost everything here is code. A piece is a script that models it, so it can be read, changed and made again, and Git shows what is different. What is not code, in `base` and in `sounds`, is what the code begins with.

```
art/
├── base/        what the map begins with: the land, the towns, and `life`, that comes some days
├── pieces/      models. Each script writes the GLB next to it
├── sounds/      the takes of every sound, as they came
├── music/       the tune of the trailer
├── textures/    pictures that repeat without a seam
├── world/       the whole map, to light it and to take pictures of it
├── lib/         what the pieces share, see below
└── build/       what is left on the way. Not in Git
```

## From here to the website

```mermaid
flowchart LR
  sketch[art/base] --> amend[amend<br/>puts the map right] --> optimise
  own[art/pieces] --> optimise
  amend <-->|the ground, and what is built on it| ways[ways.py]
  optimise -->|what moves, or is only there at night| web
  optimise -->|light enough| plain[art/build/plain]
  plain --> bake[bake_light.py<br/>in Blender]
  bake -->|how much sky each point sees| dress
  plain --> dress --> web[apps/web/public/world]
  web -->|a third of the faces| far[from-afar<br/>apps/web/public/world/far]
```

| Command                  | Does                                                                                                                                                                                                        | Takes  |
| ------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ |
| `mise run world:model`   | Models every piece again, but the two that are modelled over the ground: `ways.py` and `village.py`                                                                                                         | 10 s   |
| `mise run world:amend`   | Digs rivers, takes away what was in the way and models what each road leads to: `ways.py`                                                                                                                   | 30 s   |
| `mise run world:pack`    | Makes them light enough for the web. `world:light` runs it first                                                                                                                                            | 5 s    |
| `mise run world:light`   | Bakes the light of the whole map, dresses the pieces, makes the version of each one that is seen from afar and writes their weights in `layers.ts`                                                          | 1 min  |
| `mise run world:ground`  | Takes the picture of the map from straight above, that the renders lay on the ground. It needs Chrome, and `pnpm dev` in another terminal                                                                   | 15 s   |
| `mise run world:home`    | Renders what the light of the lighthouse reveals on the website, from far and from near. Thirty-three pictures, with the card of the computer busy all the time: nothing else that is heavy goes next to it | 18 min |
| `mise run world:plan`    | Draws the plan of the website from the same camera. It does not need Blender                                                                                                                                | 5 s    |
| `mise run world:figures` | Renders the figures of the articles that are not drawings                                                                                                                                                   | 1 min  |
| `mise run world:same`    | Says whether what has just been made is the map that is published                                                                                                                                           | 10 s   |
| `mise run world`         | All of it, from `base` to the drawing of the website                                                                                                                                                        | 3 min  |

It needs [Blender](https://www.blender.org) 5.3 or later. If it is not in `/Applications`, say where in the variable `BLENDER`: [`.env.example`](../.env.example) says how. It renders with the card of the computer, of whatever brand, and without one with its processor.

**Each step leaves something to the next one**, in `art/build`, and whoever does not find it says which task makes it:

```mermaid
flowchart LR
  raw[art/base] --> amend -->|plain| light -->|pieces, light| home
  amend -->|raw/beyond.png| home
  light -->|public/world| ground[ground<br/>with pnpm dev] -->|top.jpg| home
```

**From nothing to the map: `mise run world`.** It runs `world:model`, `world:amend`, `world:light` and `world:plan`, in three minutes, and at the end `world:same` says whether it is the map that is published. In a clean clone it is, with another grain in its light: `mise run world:same -- --tidy` puts those files back, so that only what has really changed is committed. `world:model` only makes the village after a `world:light`. LP45 comes out with two triangles less than the published one: it was packed before the packer was as good.

## What it begins with

The land, the towns and the roads were drawn in the sketch, in code that is not here. What came out of it is in `base`, and **it is not changed by hand**: what is wrong in it is put right in [`amendments.ts`](../tools/world/src/amend/amendments.ts), one line for each thing, and what is missing is modelled in `pieces`. [0030](../docs/architecture/decisions/0030-the-base-of-the-world-in-the-repository.md) says why it is here, and how it was cleaned. To try with another one, `WORLD_RAW` says in which folder.

## What is already made

| In `lib/`      | Has                                                                                                                              |
| -------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| `piece.py`     | Paint, export, and joining parts                                                                                                 |
| `card.py`      | With what each computer renders: its card, of any brand, or its processor                                                        |
| `works.py`     | Straight things: boxes, beams, walls stone by stone, paving, and the ground of the map                                           |
| `homestead.py` | A house of the countryside: curved tiles, windows, quoins, railings, corrugated sheets, pots in bloom, a tractor, bales of grass |
| `frades/`      | The village, building by building: the house, the red one, the stable, the yard with its barn and the hairdresser's              |
| `somebody.py`  | People with joints, as Borja has them: a face, hair, arms with sleeves, trousers, and how to sew something on a surface          |
| `wardrobe.py`  | What they wear when it is not a uniform: jeans, sneakers, a sweatshirt, a hoodie, a rain hood                                    |
| `garments.py`  | What each one wears: a polo and a leather apron, a blouse, a jacket, a cardigan with its band                                    |
| `heads.py`     | A head, sculpted. All of them share a skull, and a `Look` says how each one is different                                         |
| `haircuts.py`  | Haircuts that fit any head                                                                                                       |
| `looks.py`     | The features of each one, and nothing else                                                                                       |
| `living.py`    | Cows, and people who are seen from far: three colours and a `Pose`                                                               |
| `feathers.py`  | A magpie: a body in one skin, wings with their feathers one by one, a tail that opens                                            |
| `swimmers.py`  | Who lives in the sea: a body that follows a line, fins, flukes, and a skin with its own drawing                                  |
| `solid.py`     | How to sculpt a volume                                                                                                           |

A piece of `homestead.py` is built round its own origin, and `put` takes it to its place, turned.

## A layer of your own

A GLB in `.private/world/own.glb` is one more layer of the map with `pnpm dev`, in the coordinates of the map. It is for what is being made, and for what is not going to be published: Git does not see it, and the build does not have it.

## A new piece

1. Copy the closest script in `pieces/`. Paint goes in the points of the mesh, with `colour_corners`: there are no pictures to download.
2. Call the material `paint`, or `rock` if it is stone: the website and the renders cover it with granite.
3. Origin on the ground, metres, and the front looking at `-Y`. `export` leaves it as the web wants it.
4. What moves goes in parts called `move_…`, each with its origin in the hinge: see `father.py`. If it has hair, or nothing to hide where a part ends, it is one skin over a skeleton: see `copita.py` and [`lib/skeleton.py`](lib/skeleton.py).
5. Look at it with `world/scene.py`, next to everything else, before you say that it is finished.

The rest is in [Blender](../docs/design/blender.md): what to model, in which order and with how many triangles.
