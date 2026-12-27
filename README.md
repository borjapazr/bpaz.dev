<div align="center">

<h1>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/media/banner-dark.webp">
    <img alt="There is a country inside this website. The land is who I am. The sea is what I write. A magpie stands on the words, and a brush stroke over a blue drawing lets a miniature Galicia through" src="docs/media/banner-light.webp">
  </picture>
</h1>

<p>
  <b><a href="https://bpaz.dev">bpaz.dev</a></b>, the website of <a href="https://github.com/borjapazr">Borja Paz</a>.<br/>
  A quick blog that turns into a 3D model of Galicia, with a magpie who has read everything.
</p>

<p>
  <a href="https://github.com/borjapazr/bpaz.dev/actions/workflows/ci.yml"><img alt="CI" src="https://img.shields.io/github/actions/workflow/status/borjapazr/bpaz.dev/ci.yml?branch=main&style=flat-square&label=CI&color=15389b"></a>
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-strict-15389b?style=flat-square&logo=typescript&logoColor=white">
  <img alt="TanStack Start" src="https://img.shields.io/badge/TanStack-Start-15389b?style=flat-square">
  <img alt="Three.js" src="https://img.shields.io/badge/Three.js-WebGL_2-15389b?style=flat-square&logo=threedotjs&logoColor=white">
  <img alt="Blender" src="https://img.shields.io/badge/Blender-as_code-15389b?style=flat-square&logo=blender&logoColor=white">
  <img alt="Mastra" src="https://img.shields.io/badge/agent-Mastra-15389b?style=flat-square">
  <a href="LICENSE"><img alt="Licence: MIT" src="https://img.shields.io/badge/licence-MIT-15389b?style=flat-square"></a>
</p>

<p>
  <a href="#-the-idea">The idea</a> ·
  <a href="#-the-film">The film</a> ·
  <a href="#-have-a-look">Have a look</a> ·
  <a href="#-run-it">Run it</a> ·
  <a href="#-how-it-is-built">How it is built</a> ·
  <a href="#-documentation">Documentation</a> ·
  <a href="#-where-it-is-going">Roadmap</a>
</p>

</div>

> [!NOTE]
> Under construction, in the open. The website and the map work; the first version is not published yet.

## 🐦 The idea

You arrive at a normal website: quick, easy to read, in Spanish, Galician and English. Behind the words, a blueprint draws itself, and wherever the light of the lighthouse falls, the drawing becomes a real place.

Press one button and you are inside. **The land is who I am**: the village I come from, the university, the companies. **The sea is what I write.** The lighthouse joins both, and on its railing lives **Jen**, a magpie. She finds things, says where she took them from, takes you there, and admits it when she does not know.

|     |                                                                                                                                                                                                   |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| ⚡  | **The website never waits for the world.** Reading does not download a single triangle. A test makes sure.                                                                                        |
| 🧩  | **The world arrives by layers.** With 1.5 MB you can already move around the map, and the towns keep landing while you look.                                                                      |
| 🌍  | **It is a real map.** Coast, rivers, relief and roads come from open data. Distances cheat a little; bearings do not.                                                                             |
| 🗿  | **The models are code.** Cliffs, trees, a dog and a grelos seller are Python scripts that Blender runs, and it bakes the light of the whole map in a minute. Git shows what is different.         |
| 🧾  | **Jen cannot make things up.** An answer without a source that was really given to her is thrown away by code, not by a polite request to the model. And she does not do the homework of anybody. |
| 🧭  | **Somebody shows you around.** Fourteen stops round the map, in three minutes: it begins at noon, the evening falls on the way and it has an end.                                                 |
| 🤫  | **The map keeps secrets.** There are fifteen, and nobody on the map will tell you. For who gives up, a parchment does. And each place leaves its stamp, as on the Camino.                         |
| 🤝  | **Other agents are welcome.** MCP, A2A, AG-UI and WebMCP, every page in Markdown, and a catalogue that leads to all of it. `claude mcp add --transport http bpaz https://bpaz.dev/api/mcp`        |
| 🪶  | **It works without almost everything**: without JavaScript to read, without WebGL, without the server of Jen and without a language model.                                                        |

## 🎬 The film

<div align="center">
<a href="docs/media/trailer.mp4">
  <img alt="Trailer: a drawing of Galicia builds itself and becomes a coloured 3D model. Press to see it with sound" src="docs/media/trailer-preview.webp" width="820">
</a>
<p><sub>🔊 Press it to watch it whole, with sound. Edited with <a href="https://github.com/anomalyco/bloodshot">Bloodshot</a>.</sub></p>
</div>

## 👀 Have a look

<table>
  <tr>
    <td width="50%"><img alt="The home page: a blue drawing on white paper, with a circle of light where the world is coloured" src="docs/media/home.jpg"></td>
    <td width="50%"><img alt="His career on a sheet of paper. While Plexus is read, the light of the drawing is on its building" src="docs/media/reading.jpg"></td>
  </tr>
  <tr>
    <td><img alt="The whole map from the southwest, with the list of its places and the buoys at sea" src="docs/media/world.jpg"></td>
    <td><img alt="Borja in his square, next to a stone fountain, saying hello, with Copita, his white dog" src="docs/media/square.jpg"></td>
  </tr>
  <tr>
    <td><img alt="The name on the hill at sunset. Somebody has pushed three of its stone letters, and Jen says: it weighs twelve tons and falls with one finger, like some systems in production" src="docs/media/letters.jpg"></td>
    <td><img alt="An octopus comes up in the ría, in front of the lighthouse. Jen says: eight arms and a single main thread, that is why it blocks" src="docs/media/sea.jpg"></td>
  </tr>
  <tr>
    <td><img alt="A stop of the guided visit at sunset: a stone tavern with its vines, and a card that says what it is and why it is on the map" src="docs/media/visit.jpg"></td>
    <td><img alt="An old parchment over the map, with a riddle for each secret and the answer on its back" src="docs/media/parchment.jpg"></td>
  </tr>
  <tr>
    <td><img alt="Christmas in Vigo at night: a tree of lights, arches over the street and a big wheel" src="docs/media/christmas.jpg"></td>
    <td><img alt="LP45, the nightclub of Ordes, lit in pink. It builds itself when the night comes" src="docs/media/night.jpg"></td>
  </tr>
</table>

<div align="center">
<table>
  <tr>
    <td><img alt="The home page on a phone, with a bar of five buttons" src="docs/media/phone-home.jpg" width="230"></td>
    <td><img alt="A conversation with Jen on a phone: a question, and the source that answers it" src="docs/media/phone-jen.jpg" width="230"></td>
    <td><img alt="Christmas in Vigo on a phone, with its card" src="docs/media/phone-world.jpg" width="230"></td>
  </tr>
</table>
</div>

And from a terminal:

```sh
curl https://bpaz.dev
```

## 🚀 Run it

You only need [mise](https://mise.jdx.dev). It brings everything else, in the exact version.

```sh
git clone https://github.com/borjapazr/bpaz.dev.git && cd bpaz.dev
mise trust && mise run setup
mise exec -- pnpm dev     # website on :3000, assistant on :3001
```

| Command         | Does                                                                |
| --------------- | ------------------------------------------------------------------- |
| `pnpm check`    | Format, lint, types, borders, tests and private data. A few seconds |
| `pnpm test:e2e` | Journeys on a computer, on a phone and in the engine of Safari      |
| `pnpm build`    | Every page, the feeds and the server                                |

`pnpm studio` opens Mastra Studio, to talk to Jen and see how she thinks. She needs no key to work: without one she uses her own search, and `pnpm dev:claude` lends her the Claude Code of your computer. More in [Getting started](docs/contributing/getting-started.md).

## 🧱 How it is built

```mermaid
flowchart LR
  you([You]) --> caddy[Cloudflare<br/>and Caddy]
  caddy --> web["<b>apps/web</b><br/>TanStack Start · Three.js"]
  agents([Other agents]) --> caddy
  caddy -->|a question| assistant["<b>apps/assistant</b><br/>Hono · Mastra"]
  assistant --> model[(Language<br/>model)]
  assistant --> limits[(SQLite<br/>limits)]
  web --- packages["<b>packages</b><br/>content · contracts · map-data"]
  assistant --- packages
```

A monorepo that says what it is about before what it is made with:

```
apps/web/src/        home · writing · about · making · blueprint · world · assistant · agents · terminal
apps/assistant/src/   answer-question · limit-usage         (domain · application · adapters)
packages/            contracts · content · map-data
tools/               world · pictures · guard
art/                 pieces · textures · world                   (Blender, in Python)
```

- **Vertical slices.** Each folder is something a visitor can do. They do not import each other, and the build breaks if they try.
- **Hexagonal where there are rules**, which is the server. A 3D tree does not need a port.
- **One action, one definition.** Buttons, addresses and Jen go through the same contract, so whatever she can do, you can do by hand.
- **Strict from the first day.** TypeScript 7, oxlint with type rules, oxfmt, hooks in Git, exact versions that wait a week before getting in.

|               |                                                                    |
| ------------- | ------------------------------------------------------------------ |
| **Website**   | TanStack Start, React 19, Vite 8, CSS modules, Markdown with Shiki |
| **World**     | Three.js without wrappers, WebGL 2, glTF with meshopt, Blender     |
| **Assistant** | Mastra, Hono, Zod, `node:sqlite`, AG-UI, A2UI, MCP, A2A            |
| **Quality**   | Vitest, Playwright, axe, dependency-cruiser, knip, lefthook, Oxc   |
| **Server**    | Docker, Caddy, Cloudflare                                          |

## 📚 Documentation

|                                                                                                       |                                                                      |
| ----------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| 🎯 [Vision](docs/product/vision.md) and [requirements](docs/product/requirements/README.md)           | What it is, who it is for and what it must do                        |
| 🎨 [Design](docs/README.md#-design--how-it-looks-moves-and-speaks)                                    | Experience, map, voice, Blender and trailer                          |
| 🏛️ [Architecture](docs/architecture/README.md) and [decisions](docs/architecture/decisions/README.md) | How it is built and why                                              |
| 🛠️ [Contributing](docs/contributing/getting-started.md)                                               | Start, deploy and the [lessons](docs/contributing/lessons.md) learnt |
| 📖 [How it was made](docs/story/how-it-was-made.md)                                                   | From a lighthouse to a country in nineteen sketches                  |
| 🤖 [AGENTS.md](AGENTS.md)                                                                             | The way in for coding agents: rules, skills and tools                |

## 🧭 Where it is going

- [x] Website in three languages, the drawing and its light
- [x] The whole map, by layers, day and night
- [x] Jen, with search, sources, plain orders and limits. She talks, draws and guides
- [x] The doors for other agents: MCP, A2A, AG-UI and WebMCP
- [x] The first pieces made in Blender, and the light of the whole map
- [x] The way in: five agents that build Galicia over the drawing
- [x] The hour and the weather, cars, boats, the festivals of the year and the sound
- [x] The light that goes to what is read, and a buoy for each article
- [x] People who walk, the colours of the seasons and a few secrets
- [x] A guided visit, and a parchment for who gives up on the secrets
- [ ] The first two articles, written and waiting for Borja to read them
- [ ] First version on the air

The detail is in the [roadmap](docs/contributing/roadmap.md).

## 📄 Licence and credits

The code is [MIT](LICENSE): take what helps you. **My texts, my image, the trailer and the models of the world are not included in it**; ask me first. Names and logos of companies belong to their owners and are here only because I have worked there.

Map data © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors, under ODbL, and [Terrain Tiles](https://registry.opendata.aws/terrain-tiles/). Typefaces: [Piazzolla](https://github.com/huertatipografica/piazzolla) and [Bricolage Grotesque](https://github.com/ateliertriay/bricolage), under OFL.

<div align="center">
<br/>
<sub>Made in Galicia by <a href="https://github.com/borjapazr">Borja Paz</a>, with a lot of help from <a href="https://claude.com/claude-code">Claude Code</a>.</sub>
</div>
