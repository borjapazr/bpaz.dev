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

## What to model, in order

| Batch                    | Pieces                                                                                                                                          | Why now                                                                                   |
| ------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| **1. Style test**        | Lighthouse and islet, hórreo, Borja, Jen                                                                                                        | They set the style of everything else. Nothing more is modelled until Borja approves them |
| **2. Landmarks**         | Cathedral and Obradoiro, Tower of Hercules, Riazor and promenade, Inditex campus, Plexus, Teleco school, Miralles square, CITEXVI, Rande bridge | People compare them with the real ones. Borja wants much more detail here [B]             |
| **3. Village and Ordes** | Chapel, hórreo, fountain, mill, bridges, silage clamp, town hall, bandstand, fountain, workshop, furancho, LP45                                 | Seen up close                                                                             |
| **4. Land**              | Rocks, cave, hillfort, terraces                                                                                                                 | The shape already comes from data. Here it is refined, and the height exported with it    |
| **5. Life**              | **Copita**, neighbours, grelos sellers, Mr. Mars, the trasno, cows, bus, tractor, boats                                                         | They need a skeleton and animation                                                        |
| **6. Night and seasons** | Antenna, stage, saucer, Christmas lights, carnival masks                                                                                        | Loaded separately                                                                         |
| **7. Secrets and buoys** | Bikes and riders, octopus, Nautilus, whale, one emblem per article                                                                              | Can arrive after publishing                                                               |

**Stays in code:** sea, sky, moon, stars, clouds, rain, fog, the lighthouse beam, grass, corn growth, outlines, the falling letters and random events.

## Noted by Borja

- **Copita has her model.** [B] White, medium size, wavy coat, and always running: [`copita.py`](../../art/pieces/copita.py) sculpts her and [`copita.ts`](../../apps/web/src/world/scene/copita.ts) makes her gallop round the square. No photos yet: ears, tail and coat are a guess. See [Open questions](../product/open-questions.md#to-make-it-better).
- The trasno does not convince him. Redo it. [B]
- Buildings that can be compared with a real one: as much detail as the budget allows. [B]
- The women who sell grelos are nobody in particular: [`seller.py`](../../art/pieces/seller.py). Headscarf, cardigan, apron and wheelbarrow.
- His own avatar must be recognisable: short hair upwards, short beard, dark T-shirt with Mars on it. [B]

## What the sketch already gives

Place, size, height and orientation of every piece. **In Blender, pieces are replaced one by one and nothing moves.** The plan of each building comes from OpenStreetMap or the cadastre. See [References](references.md).

`tools/map/export-blockout` will write one GLB with the simple volumes in their exact place, to be used as a template. [P]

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
- **Path:** `.blend` in `art/`, one GLB per place, glTF-Transform with Meshopt and KTX2, automatic check of weight, names and triangles.

## Working with the MCP server

It is good for blockouts, regular buildings, repeating changes, checking and exporting. Faces, animals and the cathedral will need hand work or a licensed base model. **This is the biggest risk of the project**, and the reason why the style test comes first.

It runs code on the computer with Blender's permissions: local only, with a copy of the file, and reading what it is going to do before approving.

## The style test passes when

- [ ] The four pieces look like they belong to the same world, next to the sketch
- [ ] They look right by day, at sunset and at night, from near and from the general view
- [ ] Within the triangle and weight limits
- [ ] The drawing made from their edges is clean
- [ ] Borja likes them
