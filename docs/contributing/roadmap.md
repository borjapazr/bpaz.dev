# Roadmap

What works today, what comes next and in which order. Order matters more than dates: each step ends with something that can be used and with a decision by Borja.

- [What works today](#what-works-today) · [What comes next](#what-comes-next) · [What is missing from the sketch](#what-is-missing-from-the-sketch) · [Risks](#risks)

## What works today

27 December 2026, in the branch of the first pull request. **Not deployed.**

| Part        | Works                                                                                                                                                       | Requirements                                              |
| ----------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------- |
| **Website** | Home, writing, article, about and the wrong address. Three languages, two themes, no JavaScript needed to read, WCAG AA. `curl bpaz.dev`                    | WEB-01, 05, 10, 13, 14, 16 · CNT-02, 04 · A11-01 · PRF-03 |
| **Drawing** | It draws itself from the lighthouse. The light follows the cursor and opens the coloured world. It stays alive between pages                                | WEB-02, 03, 04                                            |
| **World**   | The whole map by layers, day and night, 21 places with card, address and views, free camera with mouse, fingers and keyboard. It gives way on slow machines | WLD-01 to 10, 12 to 14, 16, 17 · NAV-01, 02, 05, 08       |
| **Jen**     | Finds, links and carries out actions. With a model, answers with checked sources, with limits. Without it, search                                           | AST-01 to 05, 08 · SEC-03                                 |
| **Project** | Checks, hooks, CI, images for the server, skills, rules and these documents                                                                                 | PRJ-01, 02, 05 · SEC-01                                   |

## What comes next

### 1. Publish the website

The world can wait for its pieces; the blog should not wait for the world.

- [ ] Borja reviews texts, companies and dates, page by page
- [ ] The first article, written by him, without `draft`
- [ ] Pointing at a fact, or reading a stage of the career, takes the light to its place (`WEB-07`, `08`)
- [ ] Feed and structured data for articles (`WEB-15`), privacy page (`SEC-04`), the check for mixed languages (`CNT-01`)
- [ ] Real phone, real Safari, modest laptop (`DEV-02`, `PRF-01`)
- [ ] Server, domain and [deployment](deployment.md) (`OPS-01`)

**Decision:** does the world go out with it, or does its button wait?

### 2. Jen speaks

- [ ] An account and a key with a monthly limit
- [ ] The [forty questions](../architecture/assistant.md#before-she-goes-out-forty-questions), as evals of Mastra that run on demand
- [ ] Something against robots before the first question, if they come

**Decision:** Haiku 5.5, or the next one in the table if her Galician is not good.

### 3. The style test in Blender

Four pieces: lighthouse, hórreo, Borja and Jen. See [Blender](../design/blender.md). Nothing else is modelled until he likes them.

**Decision:** Blender with an agent, by hand, or with a 3D artist for the great pieces. **It is the biggest unknown of the project.**

### 4. The way in

The five agents that build Galicia over the drawing, and the short wave for the next times (`TRN-01` to `08`). Borja called it perfect in the sketch, so it is ported as it was.

### 5. The world comes alive

By weight, each one within the budget:

- [ ] Clicking the things themselves, soft outlines and the name of a place at random (`NAV-03`, `04`)
- [ ] Compass, and coming back to where you were (`NAV-06`, `07`)
- [ ] One buoy for each article, with its emblem (`WEB-09`, `11`)
- [ ] People, traffic, boats and animals, with turns at sea (`LIF-04`, `05`)
- [ ] Real hour, weather, Moon and seasons (`LIF-01`, `02`)
- [ ] LP45 building itself at night, wind turbines (`WLD-11`, `15`)
- [ ] The secrets (`LIF-06`)
- [ ] The [sweeps](../architecture/testing.md#world-sweeps), before anything starts to move

### Sound

Around thirty short effects and an ambience for each area (`SND-01` to `03`): sea, seagulls, bells far away, the fiesta, the lighthouse. Always silent at first.

One month of the smallest plan of ElevenLabs that allows commercial use should be enough: about 6 USD for some 150 effects. The skill is installed. Every file keeps its prompt, date and licence next to it.

### Later

AG-UI, A2UI and WebMCP for Jen, an MCP server of the site, the final trailer with the new pieces, and driving the tractor.

## What is missing from the sketch

Nobody should miss these without knowing: the entrance with the agents, everything that moves on the map, hours, weather and seasons, the outlines, the compass, the buoys, the stamps, the falling letters and the secrets. All of them are above.

## Risks

| Risk                           | Signal                                            | What we do                                           |
| ------------------------------ | ------------------------------------------------- | ---------------------------------------------------- |
| Blender takes too long         | The style test does not convince after two rounds | The pieces of the sketch are good enough to publish  |
| It never feels finished        | A step does not close                             | Publish without it. Seasons and secrets go last      |
| Three languages forever        | Missing translations                              | An article may come out in one language, and says so |
| Logos not cleared              | No answer                                         | Plain lettering                                      |
| Somebody prefers not to appear |                                                   | A generic piece. The map does not change             |
| Young standards change         | An update breaks something                        | One adapter for each, exact versions                 |
