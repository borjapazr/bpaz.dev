# Documentation of bpaz.dev

The personal site of Borja Paz: a fast website with a blog that turns into a 3D model of Galicia, with an assistant called Jen.

Five sections, one for each kind of question. If you are an agent, start with [AGENTS.md](../AGENTS.md) and come back here.

## 🎯 [`product/`](product/) · What we build and why

| Read                                           | To know                                                                   |
| ---------------------------------------------- | ------------------------------------------------------------------------- |
| [Vision](product/vision.md)                    | The idea, who it is for, and **what must not be touched**                 |
| [Requirements](product/requirements/README.md) | The PRDs: website, world, assistant and quality, with ids to use anywhere |
| [Open questions](product/open-questions.md)    | What only Borja can answer                                                |

## 🎨 [`design/`](design/) · How it looks, moves and speaks

| Read                                             | To know                                                               |
| ------------------------------------------------ | --------------------------------------------------------------------- |
| [**Design system**](design/system.md)            | **Letters, spaces, lines, pieces and screens. It is always followed** |
| [Experience](design/experience.md)               | Each page, transition and gesture                                     |
| [World](design/world.md)                         | What is on the map, where, and how true it is                         |
| [Content and voice](design/content-and-voice.md) | How we write, in which language, and which facts are checked          |
| [Blender](design/blender.md)                     | What is modelled, and with which rules                                |
| [Trailer](design/trailer.md)                     | How it was made and how to make the next one                          |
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
| [Lessons](contributing/lessons.md)                       | **Mistakes already paid for. Read it before starting**                    |
| [Agent tooling](contributing/agent-tooling.md)           | Skills, MCP servers, rules and hooks                                      |
| [Roadmap](contributing/roadmap.md)                       | What works today and what comes next                                      |
| [Deployment](contributing/deployment.md)                 | The server, step by step, and how a version goes out                      |
| [**Providers**](contributing/providers.md)               | What the site needs from whoever hosts it, and how each one is changed    |
| [Cloudflare](contributing/cloudflare.md)                 | What is in front of it today, and how it is set up                        |

## 📖 [`story/`](story/) · How it was made

[How it was made](story/how-it-was-made.md): from a voice note to a map that can be walked, in nineteen sketches.

## Conventions

- **[B]** Borja asked for it or approved it. **[P]** A proposal waiting for his OK.
- Requirements look like `WEB-03`. The `N` numbers next to them are his original comments, in the order he gave them.
- Each fact lives in one place and the rest link to it. A document that is no longer true gets fixed in the same commit that made it false.
- Documents are in English. The site is in Spanish, Galician and English.

## Never in this repository

It is public. Private addresses, photos of people or homes, voice notes, keys and tokens stay out: see [decision 0016](architecture/decisions/0016-private-material-outside-the-repository.md). `pnpm guard` checks it on every commit and in CI.
