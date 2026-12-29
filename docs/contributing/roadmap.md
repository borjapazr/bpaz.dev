# Roadmap

What works today, what comes next and in which order. Order matters more than dates: each step ends with something that can be used and with a decision by Borja.

- [What works today](#what-works-today) · [What comes next](#what-comes-next) · [Risks](#risks)

## What works today

28 December 2026, all of it in `main`. The first version is ready. **Not deployed.**

| Part        | Works                                                                                                                                                                                                                                                                                                                      | Requirements                                                                             |
| ----------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| **Website** | Home, writing, article, about, privacy and the wrong address. Three languages, two themes, no JavaScript needed to read, WCAG AA, a bar made for a phone. A feed for each language, structured data and `curl bpaz.dev`                                                                                                    | WEB-01, 05, 09, 10, 13 to 18, 20 to 22 · CNT-01, 02, 04 · SEC-04 · A11-01 · PRF-03       |
| **Drawing** | It draws itself from the lighthouse. The light follows the cursor and opens the coloured world, or goes to what is being read: the building of each stage, the place of each fact, the buoy of each article. It stays alive between pages                                                                                  | WEB-02, 03, 04, 07, 08, 11, 19                                                           |
| **World**   | The whole map by layers, day and night, 39 places with card, address and views, free camera with mouse, fingers and keyboard. Each article is a buoy. Cave, cliffs, trees, Copita and the light of everything come from Blender. It gives way on slow machines. The first time, five agents build it on top of the drawing | WLD-01 to 23 · NAV-01 to 08, 10 to 12 · SND-01 to 03 · TRN-01 to 08 · LIF-01, 02, 05, 06 |
| **Jen**     | Finds, quotes, suggests and carries out plain orders with no server. With a model she talks, remembers, draws and guides, with checked sources and limits: 73 out of 73 in her exam. She turns down what is not about the site. Without it, search                                                                         | AST-01 to 06, 08 to 18 · SEC-03                                                          |
| **Agents**  | Markdown, `llms.txt`, MCP, A2A, AG-UI, A2UI, WebMCP and the documents to find them                                                                                                                                                                                                                                         | AGT-01 to 07                                                                             |
| **Project** | Checks, hooks, CI, images for the server, skills, rules, these documents and the film                                                                                                                                                                                                                                      | PRJ-01, 02, 03, 05, 06 · SEC-01                                                          |

## What comes next

### 1. Publish the website

What is left is for Borja to do, or to decide.

- [ ] Borja reviews texts, companies and dates, page by page
- [x] Two articles written, about models with no brakes and about how this was made (`CNT-05`, `07`)
- [x] Borja has read both, and they are published since 28 December 2026
- [x] The [trailer](../design/trailer.md), with its section on the home page (`PRJ-03`)
- [x] Each page with its title, its picture and its data, and the map of the site (`WEB-15`)
- [x] Pointing at a fact, or reading a stage of the career, takes the light to its place (`WEB-07`, `08`)
- [x] Feed and structured data for articles (`WEB-15`), privacy page (`SEC-04`), the check for mixed languages (`CNT-01`)
- [ ] Borja reads the privacy page: it speaks in his name
- [ ] Real phone, real Safari, modest laptop (`DEV-02`, `PRF-01`)
- [ ] Server, domain and [deployment](deployment.md) (`OPS-01`)
- [x] The logos of the companies can be used

### 2. Jen speaks

- [x] The [exam](../architecture/assistant.md#the-exam), passed with the model she will have, on the computer of Borja
- [ ] An account and a key with a monthly limit, and the exam again with it
- [ ] Something against robots before the first question, if they come

**Decision:** Haiku 5.5, or the next one in the table if her Galician is not good.

### 3. More of Blender

The way of working is proved: cave, cliffs, boulders, trees, Copita and the seller are scripts, and look better than what they replaced. See [Blender](../design/blender.md). Next, by how much they are seen up close:

- [ ] Lighthouse, hórreo and the fountain of the square
- [x] The cathedral and its square, with stone that has seen rain, and the Tower of Hercules
- [x] Borja in 3D, with his own face
- [ ] Jen in 3D
- [ ] Borja says whether Copita is like this, and how his brother looks

**Decision:** does he like the style of these pieces? The great ones would follow it.

### 4. The world comes alive

By weight, each one within the budget:

- [x] Pointing at a place lights it up and says its name, and now and then one does it alone (`NAV-03`, `04`)
- [x] One buoy on the map for each article, with its emblem (`TRN-01` to `03`)
- [x] Traffic, boats and seagulls
- [x] Whale, dolphins, octopus and Nautilus, with turns at sea (`LIF-05`)
- [x] Neighbours who walk, with their umbrellas (`LIF-04`)
- [x] The cows eat, chew, chase flies away and look at whoever comes (`LIF-04`)
- [x] Real hour, weather and moon, that can be changed by hand (`LIF-01`)
- [x] The festivals of the year, each on its days or on demand (`LIF-02`)
- [x] The corn grows with the calendar, and the vines lose their leaves (`LIF-01`)
- [x] The colours of the woods: oaks turn in October and keep their dry leaves all winter (`LIF-01`)
- [x] LP45 builds itself piece by piece at nightfall, and goes with the day (`WLD-11`)
- [x] Borja looks at whoever comes, says hello, and puts on his raincoat when it rains (`LIF-04`)
- [x] Borja goes for a walk round the fountain with Copita, when nobody has come to see him (`LIF-04`)
- [x] The letters of the name fall and stand up again, and the notebook of secrets (`LIF-06`)
- [x] The secrets of the night, and an old code with fireworks (`LIF-06`)
- [x] The credential, with a stamp for each place
- [x] What the countryside is made of, for Blender: `homestead.py` and `living.py`. The cows of the meadows are the first ones made with it
- [x] A guided visit with a beginning and an end (`NAV-13`), and a parchment with everything that hides (`LIF-07`)
- [x] A speedboat in a hurry, with an empanada (`LIF-06`)
- [x] Four winks to the films of the eighties and nineties: the torc, the hórreo that walks, the Dinoseto and the crane (`LIF-06`)
- [x] Mauro, who plays with Borja, makes horns behind his head or is not there (`LIF-08`)
- [x] Who was in the sketch and had not arrived: Mr. Mars, the furancho with people, the mill, the boat of the Sil, the surfers and the match of Riazor (`LIF-06`)
- [x] The village of Frades as it is: the house, the farm, the red house and the hairdresser's behind, with who welds at work (`WLD-26`)
- [x] Every road, stair and pier leads somewhere, and rivers have a current (`WLD-24`, `25`)
- [x] The last three secrets: the flight of the four bikes, the tractor at 88 and the stone that rocks (`LIF-06`)
- [ ] The [sweeps](../architecture/testing.md#world-sweeps), before anything starts to move

### Sound

- [x] Each view sounds like itself, and everything is ready for the recordings (`SND-04`): [why](../architecture/decisions/0023-recordings-over-the-sound-made-on-the-spot.md)
- [x] The recordings, made with `node tools/sound/record.ts`. Since 28 December 2026 they are in the repository and in the image: [why](../architecture/decisions/0023-recordings-over-the-sound-made-on-the-spot.md)
- [x] An ambience for each area, made by the browser, at first always off and since 28 December 2026 always on (`SND-01` to `03`): [why](../architecture/decisions/0022-sound-made-on-the-spot.md)
- [x] Music for the scenes of the secrets, and one sound to find the rest (`SND-08`)
- [x] A piece of its own for each of the seventeen scenes, and most of the sounds asked for again and chosen among several (`SND-08`)
- [ ] Borja chooses the music of the trailer among the new tries, or keeps the one that it has
- [ ] Borja listens to it with headphones, place by place, and says what does not convince him

### Later

Driving the tractor. For other agents there is already [a card of the map inside the assistant of somebody else](../architecture/agents.md#what-is-newest-of-mcp), and A2A while she writes.

## Risks

| Risk                           | Signal                                            | What we do                                           |
| ------------------------------ | ------------------------------------------------- | ---------------------------------------------------- |
| Blender takes too long         | The style test does not convince after two rounds | The pieces of the sketch are good enough to publish  |
| It never feels finished        | A step does not close                             | Publish without it. Seasons and secrets go last      |
| Three languages forever        | Missing translations                              | An article may come out in one language, and says so |
| Logos not cleared              | No answer                                         | Plain lettering                                      |
| Somebody prefers not to appear |                                                   | A generic piece. The map does not change             |
| Young standards change         | An update breaks something                        | One adapter for each, exact versions                 |
