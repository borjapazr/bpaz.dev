# Documentation of bpaz.dev

The personal site of Borja Paz: a fast website with a blog that turns into a 3D model of Galicia, with an assistant called Jen.

Six sections, one for each kind of question. If you are an agent, start with [AGENTS.md](../AGENTS.md) and come back here.

## 🎯 [`product/`](product/) · What we build and why

| Read                                           | To know                                                                   |
| ---------------------------------------------- | ------------------------------------------------------------------------- |
| [Vision](product/vision.md)                    | The idea, who it is for, and **what must not be touched**                 |
| [Requirements](product/requirements/README.md) | The PRDs: website, world, assistant and quality, with ids to use anywhere |
| [Roadmap](product/roadmap.md)                  | What works today and what may come next                                   |
| [Open questions](product/open-questions.md)    | What only Borja can answer                                                |

## 🎨 [`design/`](design/) · How it looks, moves and speaks

| Read                                             | To know                                                               |
| ------------------------------------------------ | --------------------------------------------------------------------- |
| [**Design system**](design/system.md)            | **Letters, spaces, lines, pieces and screens. It is always followed** |
| [Experience](design/experience.md)               | Each page, transition and gesture                                     |
| [World](design/world.md)                         | What is on the map, where, and how true it is                         |
| [Content and voice](design/content-and-voice.md) | How we write, in which language, and which facts are checked          |
| [Blender](design/blender.md)                     | What is modelled, and with which rules                                |
| [Trailer](design/trailer.md)                     | What it tells, its music and what it taught us                        |
| [References](design/references.md)               | Where every place and idea comes from                                 |

## 🏛️ [`architecture/`](architecture/) · How it is built

| Read                                          | To know                                                      |
| --------------------------------------------- | ------------------------------------------------------------ |
| [Architecture](architecture/README.md)        | Folders, slices, borders and the path of a request           |
| [Stack](architecture/stack.md)                | Each tool, its version, why it is here and what was rejected |
| [Performance](architecture/performance.md)    | Budgets, loading by layers and the measurements              |
| [Assistant](architecture/assistant.md)        | How Jen answers, what she costs and what stops her           |
| [Other agents](architecture/agents.md)        | MCP, A2A, AG-UI, WebMCP: how other machines use the site     |
| [Testing](architecture/testing.md)            | What each check is for                                       |
| [Decisions](architecture/decisions/README.md) | The ADRs: every choice that is hard to undo                  |

## 🛠️ [`contributing/`](contributing/) · How to work here

| Read                                                     | To know                                                                   |
| -------------------------------------------------------- | ------------------------------------------------------------------------- |
| [Getting started](contributing/getting-started.md)       | From a clean computer to the site running                                 |
| [**How each thing is changed**](contributing/changes.md) | A text, a page, what Jen can do: what to touch and what to look at        |
| [Add an article](contributing/articles.md)               | From its first line to its buoy in the sea                                |
| [**Working on the map**](contributing/map.md)            | Adding anything to it, what it costs, how to try it and what may go wrong |
| [Working on the trailer](contributing/trailer.md)        | From nothing to the two films, and how only a part of one is changed      |
| [Lessons](contributing/lessons.md)                       | **Mistakes already paid for. Read it before starting**                    |
| [Agent tooling](contributing/agent-tooling.md)           | Skills, MCP servers, rules and hooks                                      |

## 📡 [`operations/`](operations/) · How it is kept on the air

| Read                                           | To know                                                                |
| ---------------------------------------------- | ---------------------------------------------------------------------- |
| [Deployment](operations/deployment.md)         | The server step by step, how a version goes out and how to go back     |
| [**Providers**](operations/providers.md)       | What the site needs from whoever hosts it, and how each one is changed |
| [Cloudflare](operations/cloudflare.md)         | What is in front of it today, how it is set up and why                 |
| [Logs](operations/logs.md)                     | Where to see what has happened, and what is never written              |
| [Search engines](operations/search-engines.md) | How they find it, and what is done after a new article                 |

## 📖 [`story/`](story/) · How it was made

[How it was made](story/how-it-was-made.md): from a voice note to a map that can be walked, in nineteen sketches.

## Where a document goes

By the question that it answers, and not by who wrote it or when:

| If it says                                        | It goes in      |
| ------------------------------------------------- | --------------- |
| What is built, for whom, and what is left         | `product/`      |
| How something looks, moves, sounds or speaks      | `design/`       |
| How it is made inside, and why it is like that    | `architecture/` |
| What somebody does to change it, step by step     | `contributing/` |
| What is done to have it on the air, and with whom | `operations/`   |
| What happened                                     | `story/`        |

One that answers two of them is two documents, with a link from each one to the other. The code names some of them, and so does the site: `tools/documents.test.ts` says if one of those has moved.

## Conventions

- **[B]** Borja asked for it or approved it. **[P]** A proposal waiting for his OK.
- Requirements look like `WEB-03`. The `N` numbers next to them are his original comments, in the order he gave them.
- Each fact lives in one place and the rest link to it. A document that is no longer true gets fixed in the same commit that made it false.
- Documents are in English. The site is in Spanish, Galician and English.

## Never in this repository

It is public. Private addresses, photos of people or homes, voice notes, keys and tokens stay out: see [decision 0016](architecture/decisions/0016-private-material-outside-the-repository.md). `pnpm guard` checks it on every commit and in CI.
