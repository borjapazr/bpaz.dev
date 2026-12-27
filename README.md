<div align="center">

<h1>🗺️ bpaz.dev</h1>

<p><b>A fast personal website with a blog that turns into a 3D model of Galicia,<br/>
with a magpie who has read everything and tells you where to look.</b></p>

<p>
  <a href="https://github.com/borjapazr/bpaz.dev/actions/workflows/ci.yml"><img alt="CI" src="https://img.shields.io/github/actions/workflow/status/borjapazr/bpaz.dev/ci.yml?branch=main&style=flat-square&label=CI"></a>
  <a href="LICENSE"><img alt="Licence: MIT" src="https://img.shields.io/badge/licence-MIT-15389b?style=flat-square"></a>
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-strict-15389b?style=flat-square&logo=typescript&logoColor=white">
  <img alt="TanStack Start" src="https://img.shields.io/badge/TanStack-Start-15389b?style=flat-square">
  <img alt="Three.js" src="https://img.shields.io/badge/Three.js-WebGL_2-15389b?style=flat-square&logo=threedotjs&logoColor=white">
  <img alt="Mastra" src="https://img.shields.io/badge/agent-Mastra-15389b?style=flat-square">
  <img alt="Oxc" src="https://img.shields.io/badge/lint_&_format-Oxc-15389b?style=flat-square">
</p>

<a href="docs/media/trailer.mp4">
  <img alt="Trailer: a drawing of Galicia builds itself and becomes a coloured 3D model. Press to see it with sound" src="docs/media/trailer-preview.webp" width="760">
</a>

<p><sub>🔊 Press it to watch the whole trailer, with sound. Edited with <a href="https://github.com/anomalyco/bloodshot">Bloodshot</a>.</sub></p>

<p>
  <a href="#-what-is-this">What is this</a> ·
  <a href="#-have-a-look">Have a look</a> ·
  <a href="#-run-it">Run it</a> ·
  <a href="#-how-it-is-built">How it is built</a> ·
  <a href="#-documentation">Documentation</a> ·
  <a href="#-where-it-is-going">Roadmap</a>
</p>

</div>

> [!NOTE]
> Under construction, in the open. The website and the map work; the first version is not published yet.

## 🐦 What is this

It is **two sites in one**.

You arrive at a normal website: quick, easy to read, in Spanish, Galician and English. The background is a blueprint that draws itself, and wherever the light of the lighthouse falls, the drawing becomes a real place.

Press one button and you are inside. **The land is who I am**: the village I come from, the university, the companies. **The sea is what I write.** The lighthouse joins both, and on its railing lives **Jen**, a magpie. She finds things, answers with sources, takes you there, and says so when she does not know.

- ⚡ **The website never waits for the world.** Reading does not download a single triangle. A test makes sure.
- 🧩 **The world arrives by layers.** With 1.4 MB you can already move around the map. The towns keep landing while you look.
- 🌍 **It is a real map.** Coast, rivers, relief and roads come from open data. Distances cheat a little; bearings do not.
- 🧾 **Jen cannot make things up.** An answer without a source that was really given to her is thrown away by code, not by a polite request to the model.
- 🪶 **It works without almost everything**: without JavaScript to read, without WebGL, without the server of Jen and without a language model.

## 👀 Have a look

<table>
  <tr>
    <td width="50%"><img alt="Home page by day: a blue drawing on white paper, with a circle where the world is coloured" src="docs/media/home-day.jpg"></td>
    <td width="50%"><img alt="Home page by night, on blue paper" src="docs/media/home-night.jpg"></td>
  </tr>
  <tr>
    <td><img alt="The world by day, from the southwest" src="docs/media/world-day.jpg"></td>
    <td><img alt="The world by night, with its windows lit" src="docs/media/world-night.jpg"></td>
  </tr>
</table>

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
| `pnpm build`    | The 75 pages and the server                                         |

`pnpm studio` opens Mastra Studio, to talk to Jen and see how she thinks. She needs no key to work: without one she uses her own search. More in [Getting started](docs/contributing/getting-started.md).

## 🧱 How it is built

```mermaid
flowchart LR
  you([You]) --> caddy[Cloudflare<br/>and Caddy]
  caddy --> web["<b>apps/web</b><br/>TanStack Start · Three.js"]
  caddy -->|a question| assistant["<b>apps/assistant</b><br/>Hono · Mastra"]
  assistant --> model[(Language<br/>model)]
  assistant --> limits[(SQLite<br/>limits)]
  web --- packages["<b>packages</b><br/>content · contracts · map-data"]
  assistant --- packages
```

A monorepo that says what it is about before what it is made with:

```
apps/web/src/        home · writing · about · blueprint · world · assistant · terminal
apps/assistant/src/   answer-question · limit-usage         (domain · application · adapters)
packages/            contracts · content · map-data
tools/               world · pictures · guard
```

- **Vertical slices.** Each folder is something a visitor can do. They do not import each other, and the build breaks if they try.
- **Hexagonal where there are rules**, which is the server. A 3D tree does not need a port.
- **One action, one definition.** Buttons, addresses and Jen go through the same contract, so whatever she can do, you can do by hand.
- **Strict from the first day.** TypeScript 7, oxlint with type rules, oxfmt, hooks in Git, exact versions that wait a week before getting in.

|               |                                                                    |
| ------------- | ------------------------------------------------------------------ |
| **Website**   | TanStack Start, React 19, Vite 8, CSS modules, Markdown with Shiki |
| **World**     | Three.js without wrappers, WebGL 2, glTF with meshopt, Blender     |
| **Assistant** | Mastra, Hono, Zod, `node:sqlite`                                   |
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
- [x] Jen, with search, sources and limits
- [ ] First article and first version on the air
- [ ] New pieces made in Blender
- [ ] The way in: five agents that build Galicia over the drawing
- [ ] People, boats, weather, seasons, sounds and a few secrets

The detail is in the [roadmap](docs/contributing/roadmap.md).

## 📄 Licence and credits

The code is [MIT](LICENSE): take what helps you. **My texts, my image, the trailer and the models of the world are not included in it**; ask me first. Names and logos of companies belong to their owners and are here only because I have worked there.

Map data © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors, under ODbL, and [Terrain Tiles](https://registry.opendata.aws/terrain-tiles/). Typefaces: [Piazzolla](https://github.com/huertatipografica/piazzolla) and [Bricolage Grotesque](https://github.com/ateliertriay/bricolage), under OFL.

<div align="center">
<br/>
<sub>Made in Galicia by <a href="https://github.com/borjapazr">Borja Paz</a>, with a lot of help from <a href="https://claude.com/claude-code">Claude Code</a>.</sub>
</div>
