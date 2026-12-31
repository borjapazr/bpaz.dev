# Blender

**Blender does not draw the website.** It makes two things for it: models, that the browser draws live, and light, worked out once and carried by each point. That is why the hour and the camera can change.

Everything is done by script and can be repeated: [`art/README.md`](../../art/README.md) explains the way from a script to the website, and [0019](../architecture/decisions/0019-models-as-code-and-baked-light.md) why.

## What is already made

| Piece                            | How                                                                                                                                                  |
| -------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| Trees, woods, eucalyptus, bushes | A dark heart and loose leaves that look outwards, so light falls softly. 4,900 plants, one tiny file                                                 |
| The cave of As Furnas            | Sculpted as a volume: beds of stone, a tunnel and a well in the roof that lets light in                                                              |
| Boulders                         | Three stones cut by planes and worn by the sea, repeated along the coast                                                                             |
| Granite                          | A picture that repeats without a seam, with cracks and lichen. Covers stones and every steep slope                                                   |
| Quays, bridges, squares, stairs  | Stone by stone and plank by plank, over the real ground: [`works.py`](../../art/lib/works.py). See [What is at the end](world.md#what-is-at-the-end) |
| Light                            | How much sky each point sees. Houses, walls and trees touch the ground                                                                               |

## What is modelled and what is not

Everything that the first sketch had in simple volumes has been modelled, in this order: what sets the style (lighthouse, hórreo, Borja and Jen), what people compare with the real one (cathedral, tower, Riazor, Inditex, the bridge), the village and Ordes, the land, who lives on it, the night and its festivals, and at the end what nobody announces. [`art/README.md`](../../art/README.md) says what there is in each folder.

**Stays in code:** sea, sky, moon, stars, clouds, rain, fog, the lighthouse beam, grass, corn growth, the falling letters and chance.

**Pieces are replaced one by one and nothing moves.** Place, size, height and orientation come from the map, and the plan of each building from OpenStreetMap or the cadastre. See [References](references.md).

## Noted by Borja

- **Buildings that can be compared with a real one**: as much detail as the budget allows. [B]
- **He has to be recognised**: short hair upwards and a short beard. [B] His face comes from portraits that he chose.
- **Copita** is white, of medium size, and always running. [B] [`copita.py`](../../art/pieces/copita.py) sculpts her as one skin over a skeleton of twenty-four bones, and says at each point how long her hair is and to where it falls. The website grows it, and so do the pictures. [`dog.ts`](../../apps/web/src/world/domain/life/dog.ts) says how she gallops, trots, sits and jumps: it puts her feet on the ground, and her legs do what they have to.
- The women who sell grelos are nobody in particular: [`seller.py`](../../art/pieces/seller.py). Headscarf, cardigan, apron and wheelbarrow.

## Rules for export

| Piece                            | Triangles, near  | Triangles, far |
| -------------------------------- | ---------------- | -------------- |
| Lead: lighthouse, cathedral, Jen | 10,000 to 25,000 | 1,500          |
| Building                         | 3,000 to 8,000   | 300 to 800     |
| Person or animal                 | 1,500 to 3,000   | 200            |
| Filler: far house, tree          | 300 to 800       | 60 to 150      |

- **One palette texture for almost everything**, plus three or four tiling materials: granite, wood, tile, slate.
- **Baked:** contact shadows, and the light of windows and lamps at night. **Never the sun:** it moves.
- **Two versions** of anything bigger than a person. **Nothing in the same plane as something else:** 5 mm apart at least, or it flickers.
- **Clean edges.** The drawing on the home page comes from them.
- **Good from near, from where the drawing looks.** The light stops on what the texts talk about, and there it shows a close-up: `mise run world:home` takes them again.
- **Object names carry meaning:**

| Prefix   | Means                                     |
| -------- | ----------------------------------------- |
| `pick_`  | Can be clicked                            |
| `solid_` | Collides, for the future tractor          |
| `night_` | Lights up at night                        |
| `move_`  | Animated by code. Its origin is the hinge |
| `far_`   | Version for the distance                  |

- **Origin** at the ground, in the centre of the piece. **Metres**, Y up on export, front facing +Z.
- **Path:** `.blend` in `art/`, one GLB per place, glTF-Transform with Meshopt, pictures in WebP and AVIF, automatic check of weight, names and triangles. Why not KTX2 is in [Performance](../architecture/performance.md#what-it-takes-of-a-phone).

## Working with the MCP server

It is good for looking at a scene, trying a shape and checking what is exported. **What stays is a script**: what is only in an open window of Blender cannot be read, changed by anybody else, nor made again.
