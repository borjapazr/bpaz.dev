# Architecture

A TypeScript monorepo with two applications: the **website** and the **assistant**, the server behind Jen. Screaming architecture, vertical slices and, where there are business rules, hexagonal. [B]

```mermaid
flowchart LR
  visitor([Visitor]) --> cloudflare[Cloudflare] --> caddy[Caddy]
  caddy -->|pages, drawing, world| web[apps/web<br/>TanStack Start]
  caddy -->|/api, /.well-known| assistant[apps/assistant<br/>Hono + Mastra]
  web -->|four times a day| weather[(Open-Meteo)]
  assistant --> model[(Language model)]
  assistant --> sqlite[(SQLite<br/>limits only)]
  web --- content[packages/content]
  assistant --- content
  web --- map[packages/map-data]
  content --- contracts[packages/contracts]
```

## Folders

Names say what the project is about, not what it is built with.

```
apps/
├── web/src/
│   ├── routes/          one file per address: loads data, sets the title, shows a page
│   ├── home/            the front page
│   ├── writing/         list and read articles
│   ├── about/           career and how he works
│   ├── making/          how the site is made
│   ├── connect/         how to come in with an assistant, a reader or a program
│   ├── privacy/         what happens with the data of a visitor
│   ├── blueprint/       the drawing that draws itself, and the light that goes to what is read
│   ├── world/           the 3D map: layers, camera, sea, sky and cards
│   ├── assistant/       the bar and Jen
│   ├── agents/          the same pages, as Markdown
│   ├── terminal/        what `curl bpaz.dev` gets
│   └── shared/          languages, theme, styles, headers and small pieces of interface
└── assistant/src/
    ├── main.ts          the only place where ports and adapters meet
    ├── http/            the two public addresses
    ├── answer-question/ domain · application · adapters
    ├── limit-usage/     domain · adapters
    └── mastra/          Jen, her tools and her scorers
packages/
├── contracts/           languages, places, actions, questions and addresses
├── content/             every text in three languages, the articles and the search
├── map-data/            where each place is and how the camera looks at it
└── config/              TypeScript bases
tools/
├── world/               makes the pieces of the world light enough for the web
├── sound/               asks for the recordings of the map
├── film/                films the trailer and edits it
├── pictures/            takes the pictures of the README and of shared links
├── measure/             looks at every page and at the map on every screen, and says what they cost
├── preview/             the built site, for a phone on the same wifi
├── search/              tells the search engines which pages there are
├── agents/              proves that MCP servers and skills work
└── guard/               stops private data
art/                     what the world is made with. Nothing of it goes in the image
├── base/                what the map begins with: the land, the towns, and what only comes some days
├── pieces/              what is modelled by script, and the model next to its script
├── lib/                 what the scripts share: people, houses, paint
├── world/               the whole map in Blender, to light it and to take its pictures
├── textures/            pictures that repeat without a seam
├── articles/            figures of the articles
├── sounds/              the takes of the recordings
└── music/               the tune of the trailer
infra/                   Dockerfile, compose and Caddyfile
```

## Rules

1. **A slice can be deleted without breaking the others.** They never import each other. What two of them share goes to `shared/` or to a package.
2. **Hexagonal where there are rules**, which is the assistant. `domain` imports nothing but `zod` and packages of this repository. `application` defines the ports. `adapters` talk to Mastra and SQLite, and nothing else imports Mastra.
3. **The 3D world is not hexagonal.** A port for each tree adds nothing. Its rules (camera, nearest place) are pure functions in `world/domain`, tested without a browser.
4. **One action, one definition.** Going to a place, opening an article or changing the theme is defined once in `contracts`, with a Zod schema and a description for the model. Buttons, addresses and Jen use it.
5. **The website never runs the world.** It begins with one `import()` from the page of the world. Its files may come [ahead](performance.md#before-anybody-asks), once the page is quiet, and a test fails if they come before or if any of it runs.
6. **Positions live in one file**, `packages/map-data`. Nobody types a coordinate anywhere else.

`pnpm boundaries` checks 1, 2 and 5. After touching its rules, try a forbidden import and see it fail.

Each part has its own page: [apps](../../apps/README.md), [packages](../../packages/README.md), [tools](../../tools/README.md) and [art](../../art/README.md).

**Two things look out of their place, and are where they have to be.** [`map-from-above.ts`](../../apps/web/build/map-from-above.ts) is a tool, and it is in `apps/web/build` because it runs inside of the website and uses its parts. `borja-himself.glb` is where a script begins, and it is next to that script and not in `art/base`, because the recipe takes all of what is in `base` to the map.

## One stage for the whole site

The drawing and Jen live in `routes/$locale.tsx`, above the pages. When a visitor goes from one page to another they stay alive: same canvas, same light, same conversation. That is the main reason for [TanStack Start](decisions/0002-tanstack-start-for-the-website.md), and it has a test in Chromium and in the engine of Safari.

`shared/stage/stage-cover.ts` is how the world says "I cover the stage", so the drawing stops working underneath without either of them knowing the other.

## The world, from the inside

It is the biggest slice, and it is split by what each thing knows:

| In `world/` | Has                                                                                                                                             | Knows nothing of                   |
| ----------- | ----------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------- |
| `domain/`   | The rules, as functions of time: where the camera goes, how somebody walks, which sky there is, what is heard from here, when a machine is slow | The canvas, React, the network     |
| `scene/`    | What is drawn. [`run-world.ts`](../../apps/web/src/world/scene/run-world.ts) joins all of it and has the loop; `life/` is who lives there       | React. It is told what to do       |
| `sound/`    | What is heard, from recordings or made on the spot                                                                                              | The scene: it is told where one is |
| `ui/`       | The card, the compass, the sky, the parchment. React                                                                                            | Three.js                           |
| `forecast/` | The weather of Galicia, asked by the server                                                                                                     | The map                            |
| `ahead/`    | What is brought while somebody reads                                                                                                            | What is inside of it               |
| `layers.ts` | Every file of the map, its order and its weight                                                                                                 |                                    |

Each turn of the loop does the same, and in this order: the sky, the view, what is big, and then, if it is worth drawing, who lives there, the camera, what is chosen to be drawn, and the drawing. A thing that moves is a function in `domain`, somebody who puts it in its place in `scene/life`, and one line in [`inhabitants.ts`](../../apps/web/src/world/scene/life/inhabitants.ts).

## Pages are files

The 144 pages are written once, when building, as plain HTML with their full text. Only `/` needs a server: it reads the language of the browser and redirects, or answers with a profile if it is a terminal. So does `/forecast.json`, which is the weather of Santiago for the map: [0027](decisions/0027-real-weather-asked-once-for-everybody.md).

| Address                          | Shows                                             |
| -------------------------------- | ------------------------------------------------- |
| `/es`, `/gl`, `/en`              | Home                                              |
| `/es/writing`                    | The articles                                      |
| `/es/writing/<slug>`             | One article                                       |
| `/es/about`                      | About                                             |
| `/es/world`, `/es/world/<place>` | The world, and the world at a place with its card |

Only the language changes: `/es/about`, `/gl/about` and `/en/about` are the same page. Addresses are in English, as the code is, and there is nothing that translates them.

## State

What changes every frame lives outside React, in plain objects moved by one loop that stops when the tab is hidden. React only knows what the visitor chose: page, place, language and theme.

## A question to Jen

1. The bar sends the question, the language, the page and what was said before to `/api/agent`. A plain order never leaves the browser.
2. `limit-usage` says whether this visitor, and everybody together, can still ask.
3. The search of `packages/content` picks the sources, and his path goes with them.
4. Jen names her sources by id and then writes. If they are not enough, she searches again with other words.
5. `domain/grounding.ts` looks at what she stands on before the first word goes out. If it is nothing, or if she wants to open something that was not found, the visitor reads that she does not know.
6. If anything fails, the visitor gets what the search found. If the whole assistant is down, the browser searches by itself.

More in [Assistant](assistant.md). Other agents come in through other doors, and all lead here: [Other agents](agents.md).

## Decisions

Each one has its record in [decisions](decisions/README.md).
