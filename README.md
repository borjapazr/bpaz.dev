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
  <a href="#-the-film">The film</a> ·
  <a href="#-the-idea">The idea</a> ·
  <a href="#-have-a-look">Have a look</a> ·
  <a href="#-run-it">Run it</a> ·
  <a href="#-how-it-is-built">How it is built</a> ·
  <a href="#-documentation">Documentation</a> ·
  <a href="#-where-it-is-going">Roadmap</a>
</p>

</div>

## 🎬 The film

<div align="center">
<a href="apps/web/public/trailer/trailer.mp4">
  <img alt="Trailer: the home page draws itself, its light finds a coloured country under the lines, and somebody presses the button. Five agents build Galicia, a whale says goodbye, two brothers play football, the night falls, four bikes cross the full moon behind a magpie, a tractor leaves two lines of fire, and Borja waves" src="docs/media/trailer-preview.webp" width="820">
</a>
<p><sub>🔊 Press it to watch the whole of it: one minute, with its own music: Celtic punk, with a gaita that carries the tune. Every frame is the site itself, filmed by <a href="tools/film">a camera made of code</a>, and <a href="https://github.com/anomalyco/bloodshot">Bloodshot</a> puts it together. <a href="docs/design/trailer.md">How it is made</a>.</sub></p>
</div>

> [!TIP]
> It is on the air: **[bpaz.dev](https://bpaz.dev)**. To run it on your computer, [three commands](#-run-it).

## 🐦 The idea

You arrive at a normal website: quick, easy to read, in Spanish, Galician and English. Behind the words, a blueprint draws itself, and wherever the light of the lighthouse falls, the drawing becomes a real place.

Press one button and you are inside. **The land is who I am**: the village I come from, the university, the companies. **The sea is what I write.** The lighthouse joins both, and on its railing lives **Jen**, a magpie. She finds things, says where she took them from, takes you there, and admits it when she does not know.

|     |                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| ⚡  | **The website never waits for the world.** Reading does not draw a single triangle, and a test makes sure. When you already have everything and nothing moves, what the map needs comes ahead, so that it opens at once. Not if you save data, nor on a slow network.                                                                                                                                                                                  |
| 🧩  | **The world arrives by layers.** With 1 MB you can already move around the map, and the towns keep landing while you look. A phone gathers them behind the drawing, never for more than ten seconds, and rests when nobody moves.                                                                                                                                                                                                                      |
| 📱  | **It fits in a phone.** A phone closes what takes too much of it, so the map is weighed in the engine of Safari, on a phone and on a tablet, and it fails over its limit. The sixth visit weighs as the first. And if the phone takes the graphics card away all the same, the map comes back by itself, where you were. [What it took to get there](docs/architecture/performance.md#what-it-takes-of-a-phone).                                       |
| 🖥️  | **The same on any screen.** A small phone, one lying down with its notch, a laptop or a 4K: the page keeps its proportions and stays together. The picture under the light has the detail that each screen can show, and a phone never pays for it. There is a [design system](docs/design/system.md), and a test that watches it.                                                                                                                     |
| 🌍  | **It is a real map.** Coast, rivers, relief and roads come from open data. Distances cheat a little; bearings do not. And the hour, the season and the weather are the ones that there are in Galicia right now.                                                                                                                                                                                                                                       |
| 🗿  | **The models are code.** Cliffs, trees, a dog and a grelos seller are Python scripts that Blender runs, and it bakes the light of the whole map in a minute. Git shows what is different.                                                                                                                                                                                                                                                              |
| 🧾  | **Jen cannot make things up.** An answer without a source that was really given to her is thrown away by code, not by a polite request to the model. And she does not do the homework of anybody.                                                                                                                                                                                                                                                      |
| 🧭  | **Somebody shows you around.** Seventeen stops round the map, in four minutes: it begins at noon, the evening falls on the way and it has an end.                                                                                                                                                                                                                                                                                                      |
| 🤫  | **The map keeps secrets.** There are twenty-four, each one with its own notes, and nobody on the map will tell you. For who gives up, a parchment does. And each place leaves its stamp, as on the Camino.                                                                                                                                                                                                                                             |
| 🔊  | **Each place sounds like itself**, and only there: the sea, the gulls, a bagpipe, somebody who welds. It begins with your first press, it is turned off with one button, and it remembers.                                                                                                                                                                                                                                                             |
| 🔎  | **It says what it is.** Every page is written beforehand in three languages that know about each other, with its own title, its picture to share and its data for search engines.                                                                                                                                                                                                                                                                      |
| 🤝  | **Other agents are welcome.** MCP, A2A and AG-UI, every page in Markdown, and **WebMCP**: the agent of your browser can search, open an article or move the map with the same actions as the buttons. There is a catalogue that leads to all of it, [a page](https://bpaz.dev/en/connect) that tells how to come in, and a limit for each visitor so that there is room for everybody. `claude mcp add --transport http bpaz https://bpaz.dev/api/mcp` |
| 🪶  | **It works without almost everything**: without JavaScript to read, without WebGL, without the server of Jen and without a language model.                                                                                                                                                                                                                                                                                                             |

## 👀 Have a look

<table>
  <tr>
    <td width="50%" valign="top"><img alt="The home page: a blue drawing on white paper. A cone of yellow light leaves the lighthouse, and where it falls the drawing is a coloured campus with its name on it: Inditex" src="docs/media/home.jpg"><br/><sub><b>The home page.</b> The light follows you, and what it touches is real</sub></td>
    <td width="50%" valign="top"><img alt="His career on a sheet of paper. While Plexus is read, the light of the drawing is on its building" src="docs/media/reading.jpg"><br/><sub><b>Reading.</b> The light goes to the place that each paragraph talks about</sub></td>
  </tr>
  <tr>
    <td width="50%" valign="top"><img alt="The whole map from the southwest, with fishing boats and a cruise ship behind it, and a card that offers a guided tour, the secrets and the list of places" src="docs/media/world.jpg"><br/><sub><b>The whole country</b>, with its hour, its weather, its season and a cruise ship that goes by</sub></td>
    <td width="50%" valign="top"><img alt="Borja in his square, next to a stone fountain, saying hello, with Copita, his white dog" src="docs/media/square.jpg"><br/><sub><b>Frades.</b> Borja says hello. If nobody comes, he goes for a walk with Copita</sub></td>
  </tr>
  <tr>
    <td width="50%" valign="top"><img alt="A village from above: a hairdresser's with its cars, a barn with two silos, a roof where somebody works, a house with a palm tree and a red house along the road" src="docs/media/village.jpg"><br/><sub><b>The village</b>, as it is and with the permission of who lives there. Built in Blender, stone by stone</sub></td>
    <td width="50%" valign="top"><img alt="Under a roof of sheets, somebody in a leather apron welds a magpie made of iron. The arc lights the whole shed" src="docs/media/forge.jpg"><br/><sub><b>Welding is integration.</b> And it is heard when it is seen</sub></td>
  </tr>
  <tr>
    <td width="50%" valign="top"><img alt="A black and white cow lifts its head from the grass and looks at whoever comes. Behind there are more cows, a stone wall and orange oaks" src="docs/media/cows.jpg"><br/><sub><b>November.</b> The oaks turn, and the cows look at who comes</sub></td>
    <td width="50%" valign="top"><img alt="The tail of a whale, open like a fan, comes out of the sea at sunset. A fishing boat goes by, and Vigo is behind" src="docs/media/whale.jpg"><br/><sub><b>The sea is the blog.</b> A buoy for each article, and more than buoys</sub></td>
  </tr>
  <tr>
    <td width="50%" valign="top"><img alt="The name in stone on a hill. The O lies on the ground, the R is falling and the others wait for their turn" src="docs/media/letters.jpg"><br/><sub><b>Do not touch.</b> They weigh twelve tons and fall with one finger</sub></td>
    <td width="50%" valign="top"><img alt="Friends on their bikes fly across the full moon, behind a magpie. One of them has somebody in the basket" src="docs/media/bikes.jpg"><br/><sub><b>One of the secrets.</b> Nobody on the map will tell you</sub></td>
  </tr>
  <tr>
    <td width="50%" valign="top"><img alt="A black speedboat with four engines flies over a wave, with three people in orange and an empanada at its bow" src="docs/media/speedboat.jpg"><br/><sub><b>In a hurry.</b> The empanada must not get cold</sub></td>
    <td width="50%" valign="top"><img alt="At night, on a meadow, two brothers fight with swords of light. One is red and the other one blue" src="docs/media/duel.jpg"><br/><sub><b>Two brothers and two pieces of pipe</b>, on clear nights</sub></td>
  </tr>
  <tr>
    <td width="50%" valign="top"><img alt="A stop of the guided visit at sunset: a stone tavern with its vines, and a card that says what it is and why it is on the map" src="docs/media/visit.jpg"><br/><sub><b>The guided visit</b>: seventeen stops, from noon to night</sub></td>
    <td width="50%" valign="top"><img alt="An old parchment over the map, with a riddle for each secret and the answer on its back" src="docs/media/parchment.jpg"><br/><sub><b>The parchment</b>, for who gives up</sub></td>
  </tr>
  <tr>
    <td width="50%" valign="top"><img alt="LP45, the nightclub of Ordes, lit in gold and blue, with a big record on its corner" src="docs/media/night.jpg"><br/><sub><b>LP45</b> no longer exists. Here it builds itself every night</sub></td>
    <td width="50%" valign="top"><img alt="Night in the village. A blue tractor comes along the road inside a ring of light" src="docs/media/tractor.jpg"><br/><sub><b>The tractor of the square</b>, a moment before reaching 88</sub></td>
  </tr>
</table>

<div align="center">
<table>
  <tr>
    <td><img alt="The home page on a phone, with a bar of five buttons" src="docs/media/phone-home.jpg" width="230"></td>
    <td><img alt="A conversation with Jen on a phone: a question, her answer, the places it is about and where it comes from" src="docs/media/phone-jen.jpg" width="230"></td>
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
git clone --filter=blob:none https://github.com/borjapazr/bpaz.dev.git && cd bpaz.dev     # without the old films
mise trust && mise run setup
mise exec -- pnpm dev     # website on :3000, assistant on :3001
```

| Command         | Does                                                                                             |
| --------------- | ------------------------------------------------------------------------------------------------ |
| `pnpm check`    | Format, lint, types, borders, tests and private data. A few seconds                              |
| `pnpm test:e2e` | Journeys in seven browsers and devices, also with a bad network. CI does it in about six minutes |
| `pnpm build`    | Every page, the feeds and the server                                                             |
| `pnpm release`  | A new version, with its number, its news and its image                                           |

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
apps/web/src/        home · writing · about · making · connect · privacy · blueprint · world · assistant · agents · terminal
apps/assistant/src/   answer-question · limit-usage         (domain · application · adapters)
packages/            contracts · content · map-data
tools/               world · film · sound · pictures · measure · agents · guard
art/                 base · pieces · textures · world · lib · articles · sounds · music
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
| **Film**      | A film set over the site, Bloodshot, FFmpeg, ElevenLabs            |
| **Quality**   | Vitest, Playwright, axe, dependency-cruiser, knip, lefthook, Oxc   |
| **Server**    | Docker, Caddy, Cloudflare, semantic-release                        |

## 🚀 How it goes out

**One Docker image with everything**, that only needs its variables, and works without them:

```sh
docker run --publish 3000:3000 ghcr.io/borjapazr/bpaz.dev
```

**Nobody writes a version by hand.** `pnpm release` asks [semantic-release](https://semantic-release.org) to read the commits, choose the number and write [what is new](https://github.com/borjapazr/bpaz.dev/releases). The image is the one that CI left in the registry of GitHub for that commit, for Intel and ARM, after going through it with a browser. With a Caddy on a small server, and **Cloudflare in front, on its free plan and with no keys**:

- The domain proxied, SSL in **Full (strict)** and the times of the cache as the site says them (_Respect Existing Headers_).
- **Web Analytics** on, with the visits from Europe. No cookies, and Cloudflare writes it in the pages by itself.
- One rule of rate for `/api/`, to stop a flood before it gets to the server, none that caches everything, and Rocket Loader off. The words of Jen go through one by one, with nothing to turn on.

Step by step, and why: [Deployment](docs/contributing/deployment.md). **It is not tied to anybody**: an image, a port and some variables, and [`pnpm check:host`](docs/contributing/providers.md) says from outside if a place is good enough.

## 📚 Documentation

|                                                                                                                               |                                                                                                                   |
| ----------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| 🎯 [Vision](docs/product/vision.md) and [requirements](docs/product/requirements/README.md)                                   | What it is, who it is for and what it must do                                                                     |
| 🎨 [Design system](docs/design/system.md) and [the rest of the design](docs/README.md#-design--how-it-looks-moves-and-speaks) | Letters, spaces, lines and screens. Experience, map, voice, Blender and trailer                                   |
| 🏛️ [Architecture](docs/architecture/README.md) and [decisions](docs/architecture/decisions/README.md)                         | How it is built and why                                                                                           |
| 🛠️ [Contributing](docs/contributing/getting-started.md)                                                                       | Start, [work on the map](docs/contributing/map.md), deploy and the [lessons](docs/contributing/lessons.md) learnt |
| 📖 [How it was made](docs/story/how-it-was-made.md)                                                                           | From a lighthouse to a country in nineteen sketches                                                               |
| 🤖 [AGENTS.md](AGENTS.md)                                                                                                     | The way in for coding agents: rules, skills and tools                                                             |

## 🧭 Where it is going

- [x] Website in three languages, the drawing and its light
- [x] The whole map, by layers, day and night
- [x] Jen, with search, sources, plain orders and limits. She talks, draws and guides
- [x] The doors for other agents: MCP, A2A, AG-UI and WebMCP
- [x] The first pieces made in Blender, and the light of the whole map
- [x] The way in: five agents that build Galicia over the drawing, and on a phone straight to the square
- [x] The hour and the weather, cars, boats, the festivals of the year and the sound
- [x] The light that goes to what is read, and a buoy for each article
- [x] People who walk, the colours of the seasons and a few secrets
- [x] A guided visit, and a parchment for who gives up on the secrets
- [x] Cows that look at you, woods that turn in October, and the last secrets
- [x] The film, with its music, and the recordings of the map
- [x] Jen has hands: she moves the map, shows a secret and takes somebody round
- [x] What search engines and the agents of a browser need: structured data, a map of the site and WebMCP
- [x] The first two articles
- [x] Versions that write themselves, and one image with everything inside
- [x] A page that tells how to come in with an assistant, a reader or a program, with limits for everybody
- [x] A design system, and the same page on any screen
- [x] A map that fits in a phone, and comes back by itself if one day it does not
- [x] First version on the air

The detail is in the [roadmap](docs/contributing/roadmap.md).

## 📄 Licence and credits

**Everything that the site needs to work is in this repository**, also the recordings, the music, the films and the models. That it can be seen here does not mean that all of it can be taken:

|                                                                                                                                      |                                                                                                                                                          |
| ------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **The code**                                                                                                                         | [MIT](LICENSE). Take what helps you                                                                                                                      |
| **My texts, my image, the trailer and its music, the recordings of the map and their takes, the models of the world and their base** | All rights reserved. They are here so that the site works: ask me first, and please do not take them to another place. [Which files](LICENSE-CONTENT.md) |
| **Names and logos of companies**                                                                                                     | They belong to their owners, and are here only because I have worked there                                                                               |

The recordings and the music were made with [ElevenLabs](https://elevenlabs.io) for this site, and by its [terms](https://elevenlabs.io/terms-of-use) they are mine.

Map data © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors, under ODbL, and [Terrain Tiles](https://registry.opendata.aws/terrain-tiles/). [Weather data by Open-Meteo.com](https://open-meteo.com), under CC BY 4.0. Typefaces: [Piazzolla](https://github.com/huertatipografica/piazzolla) and [Bricolage Grotesque](https://github.com/ateliertriay/bricolage), under OFL.

<div align="center">
<br/>
<sub>Made in Galicia by <a href="https://github.com/borjapazr">Borja Paz</a>, with a lot of help from <a href="https://claude.com/claude-code">Claude Code</a>.</sub>
</div>
