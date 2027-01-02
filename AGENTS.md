# bpaz.dev

Personal site of Borja Paz: a fast website with a blog that turns into a 3D model of Galicia, with
an assistant called Jen. This file is the way in for any agent. The detail lives in `docs/`.

## Before you touch anything

1. Read [docs/README.md](docs/README.md): it says which document answers each question.
2. Read [docs/contributing/lessons.md](docs/contributing/lessons.md): mistakes already paid for.
3. If it is seen, read [docs/design/system.md](docs/design/system.md): the design system, which is always followed.
4. Read [docs/contributing/changes.md](docs/contributing/changes.md): how each thing is changed, step by step. An article
   has [its own guide](docs/contributing/articles.md), and **so does [the map](docs/contributing/map.md)**: a place, a
   secret, somebody who moves, a sound, what each one costs and how it is tried on a phone.
5. Find the requirement you are working on in [docs/product/requirements](docs/product/requirements/README.md)
   and use its id in the branch, the tests and the commit.

## Commands

|                                                       |                                                                                       |
| ----------------------------------------------------- | ------------------------------------------------------------------------------------- |
| `mise run setup`                                      | Tools, packages, hooks and test browsers                                              |
| `pnpm dev`                                            | Website on 3000 and assistant on 3001                                                 |
| `pnpm dev:claude`                                     | The same, with Jen on the Claude Code of this computer. Never in production           |
| `pnpm preview:phone`                                  | The built site, for a phone on the same wifi. What has to be tried on a phone is this |
| `pnpm studio`                                         | Mastra Studio on 4111: talk to Jen and see how she thinks                             |
| `pnpm agents:check`                                   | Starts every MCP server and asks for its tools                                        |
| `pnpm check`                                          | Everything CI checks, except the browser. Run it before saying something is done      |
| `pnpm test:e2e`                                       | Journeys in a real browser                                                            |
| `pnpm release:next`                                   | Which version would be the next one. `pnpm release` makes it: only if Borja asks      |
| `pnpm sweep:pages`, `pnpm sweep:map`                  | Every page, and everything that opens over the map, on every screen: what looks wrong |
| `pnpm sweep:versions <one> <other>`                   | Every place of the map in two versions, by day and at night: where they are different |
| `pnpm check:host`                                     | The site from outside: what it needs from whoever hosts it, whoever they are          |
| `pnpm measure`                                        | What the map costs, place by place, and if a visit leaves something in memory         |
| `pnpm measure:memory`                                 | What it takes in Safari, and if it comes back when the phone takes its card away      |
| `pnpm measure:sound`                                  | How loud everything is, at the speaker: every place, effect and piece of music        |
| `pnpm measure:networks`                               | What is waited with six networks, one of them a train that loses it                   |
| `pnpm measure:renders`                                | What React draws again with each thing that somebody does. With `pnpm dev`            |
| `pnpm --filter @bpaz/world-tools optimise <in> <out>` | Pieces of the world, ready for the web                                                |

**Every tool comes from [mise.toml](mise.toml).** If mise is not active in your shell, write `mise exec -- pnpm …`.
Never install a tool globally, and never add one anywhere else: put it there and run `mise lock`.

## Where things go

|                              |                                                                                                                                                 |
| ---------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| `apps/web/src/<slice>`       | What a visitor can do: `home`, `writing`, `about`, `making`, `connect`, `privacy`, `blueprint`, `world`, `assistant`, `agents`, `terminal`      |
| `apps/assistant/src/<slice>` | The backend: Jen, a Mastra agent behind Hono. Hexagonal, with Mastra in `src/mastra`                                                            |
| `packages/contracts`         | Languages, places, actions and addresses shared by everybody                                                                                    |
| `packages/content`           | Every text in three languages, the articles and the search                                                                                      |
| `packages/map-data`          | Where each place is and how the camera looks at it                                                                                              |
| `tools/`                     | Scripts that prepare files. Never imported by the apps                                                                                          |
| `art/`                       | Models, textures and light of the world, as Blender scripts. What they begin with is in `art/base`, and the takes of the sounds in `art/sounds` |
| `infra/`                     | Images, compose and Caddy                                                                                                                       |

Slices do not import each other. `domain` imports nothing but `zod` and packages of this repository.
`pnpm boundaries` fails if you break it.

## Tools for agents

Skills are in `.agents/skills`: use the one about what you touch. TanStack ships its own inside its
packages: `pnpm dlx @tanstack/intent list`. MCP servers, rules and hooks are explained in
[docs/contributing/agent-tooling.md](docs/contributing/agent-tooling.md).

## What we have learnt

The short version of [the lessons](docs/contributing/lessons.md). Each of these has already cost a day.

**Speed**

- Measure first, on what is built, and say the number. The guess was wrong almost every time: dots or faces, card or
  processor, network or work.
- A phone pays for each thing that is drawn, and not for each face. Join, share the material, and hide what has no copies.
- One heavy thing in each frame, and never wait for the card: programs are asked for before they are needed.
- What is brought is let go: maps, sounds, listeners, notes that three.js leaves in what is shared. Six visits have to
  weigh the same as one. **In Safari it is let go by hand, piece by piece, and the canvas is always the same one**: it is
  measured there too.
- A tablet has the screen of a computer and the memory of a phone. `inHand` says how much there is to spend, and `onPhone`
  how things are laid out. What asks for room has another way for when there is none.
- What counts of a picture is its points once it is open, and not its kilobytes. A phone closes what takes too much.
- What moves on the page is a sheet of its own. What is drawn again and again for ever is paid for ever.
- A decision about a machine has to have a way back. One bad second is not a slow phone.

**What is seen**

- The design system decides. If something does not fit, the answer is almost never another size, colour or jump.
- Nothing changes its size when it is pointed at, read or loaded. The page never jumps.
- Look at 320 pixels, at a phone lying down with its notch and its bars, and at the three languages: that is where things are cut.
- A picture says how it is, and twelve in a row say how it moves. With reduced motion it is looked at too.
- Safari on a phone is another screen: it draws under its own bar, and a finger is not a mouse.

**How it is made**

- The rule is a pure function in `domain`, with its test. The scene only puts things where it says.
- One thing in one place. Look for it before writing it.
- No patches: find the cause, reproduce it, and then change one thing. What stays as an exception says why, in one line.
- A test waits for what is seen, and never for seconds. What only fails in CI is run in its image, and not guessed.
- What comes from outside may not come: a file, a voice, the weather, the assistant. Everything still works, and what the network lost is asked for again.

**Words**

- Three languages at once, short, with no exclamation marks. If it can be said with half of the words, it is.
- Nothing about Borja without a source, and nothing that the site does not do.

## Never

- Publish a private address, or anything about people who are not public, without their written consent.
  This repository is public: that includes documents, commits and issues.
- Invent a fact about Borja. Every one needs a source.
- Run the world, or Three.js, on a page that is not the world. Its files may come ahead, behind everything else: `world/ahead`.
- Create objects, lights or passes inside the render loop.
- Touch what is listed in [docs/product/vision.md](docs/product/vision.md#what-must-not-be-touched) without asking.
- Push to `main`, deploy or publish without being asked.

## Always

- Code, comments, documentation and commits in English. Talk to Borja in Spanish.
- One language per text on the site, and the three languages at once.
- Look at what you changed, with a picture: by day and by night, on a computer and on a phone.
- Measure before and after touching the world.
- A decision that is hard to undo gets an [ADR](docs/architecture/decisions/README.md).
- **When something teaches you a lesson, write it in `docs/contributing/lessons.md` in the same commit.**
