# The world, in Blender

Everything here is code. A piece is a script that models it, so it can be read, changed and made again, and Git shows what is different.

```
art/
├── pieces/      models. Each script writes the GLB next to it
├── textures/    pictures that repeat without a seam
├── world/       the whole map, to light it and to take pictures of it
├── lib/         what the pieces share: paint, export, and shapes sculpted as volumes
└── build/       what is left on the way. Not in Git
```

## From here to the website

```mermaid
flowchart LR
  sketch[Pieces of the sketch] --> optimise
  own[art/pieces] --> optimise
  optimise -->|what moves, or is only there at night| web
  optimise -->|light enough| plain[art/build/plain]
  plain --> bake[bake_light.py<br/>in Blender]
  bake -->|how much sky each point sees| dress
  plain --> dress --> web[apps/web/public/world]
```

| Command                | Does                                                                                        | Takes   |
| ---------------------- | ------------------------------------------------------------------------------------------- | ------- |
| `mise run world:model` | Models every piece again                                                                    | 10 s    |
| `mise run world:pack`  | Makes them light enough for the web. `world:light` runs it first                            | 5 s     |
| `mise run world:light` | Bakes the light of the whole map, dresses the pieces and writes their weight in `layers.ts` | 1 min   |
| `mise run world:home`  | Renders the picture that the light of the lighthouse reveals on the home page               | Minutes |

It needs [Blender](https://www.blender.org) 5.3 or later. If it is not in `/Applications`, say where in the variable `BLENDER`.

## A new piece

1. Copy the closest script in `pieces/`. Paint goes in the points of the mesh, with `colour_corners`: there are no pictures to download.
2. Call the material `paint`, or `rock` if it is stone: the website and the renders cover it with granite.
3. Origin on the ground, metres, and the front looking at `-Y`. `export` leaves it as the web wants it.
4. What moves goes in parts called `move_…`, each with its origin in the hinge. See `copita.py`.
5. Look at it with `world/scene.py`, next to everything else, before you say that it is finished.

The rest is in [Blender](../docs/design/blender.md): what to model, in which order and with how many triangles.
