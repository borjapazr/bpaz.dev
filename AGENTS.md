# bpaz.dev

Personal site of Borja Paz: a fast website with a blog that turns into a 3D model of Galicia, with
an assistant called Jen. This file is the way in for any agent. The detail lives in `docs/`.

## Before you touch anything

1. Read [docs/README.md](docs/README.md): it says which document answers each question.
2. Read [docs/contributing/lessons.md](docs/contributing/lessons.md): mistakes already paid for.
3. If it is seen, read [docs/design/system.md](docs/design/system.md): the design system, which is always followed.
4. Find the requirement you are working on in [docs/product/requirements](docs/product/requirements/README.md)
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
| `pnpm --filter @bpaz/world-tools optimise <in> <out>` | Pieces of the world, ready for the web                                                |

**Every tool comes from [mise.toml](mise.toml).** If mise is not active in your shell, write `mise exec -- pnpm …`.
Never install a tool globally, and never add one anywhere else: put it there and run `mise lock`.

## Where things go

|                              |                                                                                                                                 |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| `apps/web/src/<slice>`       | What a visitor can do: `home`, `writing`, `about`, `making`, `privacy`, `blueprint`, `world`, `assistant`, `agents`, `terminal` |
| `apps/assistant/src/<slice>` | The backend: Jen, a Mastra agent behind Hono. Hexagonal, with Mastra in `src/mastra`                                            |
| `packages/contracts`         | Languages, places, actions and addresses shared by everybody                                                                    |
| `packages/content`           | Every text in three languages, the articles and the search                                                                      |
| `packages/map-data`          | Where each place is and how the camera looks at it                                                                              |
| `tools/`                     | Scripts that prepare files. Never imported by the apps                                                                          |
| `art/`                       | Models, textures and light of the world, as Blender scripts                                                                     |
| `infra/`                     | Images, compose and Caddy                                                                                                       |

Slices do not import each other. `domain` imports nothing but `zod` and packages of this repository.
`pnpm boundaries` fails if you break it.

## Tools for agents

Skills are in `.agents/skills`: use the one about what you touch. TanStack ships its own inside its
packages: `pnpm dlx @tanstack/intent list`. MCP servers, rules and hooks are explained in
[docs/contributing/agent-tooling.md](docs/contributing/agent-tooling.md).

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
