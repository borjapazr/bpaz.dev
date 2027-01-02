# Stack

Versions installed on 27 December 2026. They are exact: an update is always a visible change. **[B]** asked for by Borja, **[P]** proposal.

## What runs

| For             | Tool                               | Version     | Why                                                                                                                                |     |
| --------------- | ---------------------------------- | ----------- | ---------------------------------------------------------------------------------------------------------------------------------- | --- |
| Runtime         | Node.js LTS                        | 24          | Runs TypeScript as it is and brings SQLite inside                                                                                  | [P] |
| Website         | TanStack Start, React              | 1.170, 19.3 | Pages made beforehand, and one stage alive between them. [0002](decisions/0002-tanstack-start-for-the-website.md)                  | [B] |
| Bundler, server | Vite, Nitro                        | 8.4, 3.0 rc | What TanStack Start uses                                                                                                           | [P] |
| 3D              | Three.js, without a wrapper        | 0.187       | [0012](decisions/0012-three-without-react-three-fiber.md)                                                                          | [P] |
| Articles        | Markdown with unified and Shiki    | 11.0, 4.6   | [0011](decisions/0011-own-article-compiler.md)                                                                                     | [P] |
| Styles          | CSS modules and custom properties  |             | The identity is very specific: Tailwind adds little here                                                                           | [P] |
| Assistant       | Mastra                             | 1.91        | The agent, her tools, Studio and the evals. [0018](decisions/0018-mastra-behind-our-own-server.md)                                 | [B] |
| Small server    | Hono                               | 5.0         | Two routes, web standards                                                                                                          | [P] |
| Model           | Claude Haiku 5.5                   |             | Cheap and good with structure. [0008](decisions/0008-small-model-behind-a-port.md)                                                 | [P] |
| Limits          | `node:sqlite`                      |             | [0014](decisions/0014-node-sqlite-without-an-orm.md)                                                                               | [P] |
| Validation      | Zod                                | 4.6         | The same schemas for actions, content, settings and the model                                                                      | [P] |
| Server          | Hetzner, Docker, Caddy, Cloudflare |             | For now, and none of them for ever: [0031](decisions/0031-no-provider-is-for-ever.md), [Deployment](../contributing/deployment.md) | [B] |

## What helps to build

| For                               | Tool                                                    | Version         | Why                                                                                    |     |
| --------------------------------- | ------------------------------------------------------- | --------------- | -------------------------------------------------------------------------------------- | --- |
| Tools                             | mise                                                    | 2026.12         | One file for every tool, with checksums. [0017](decisions/0017-mise-for-every-tool.md) | [B] |
| Monorepo                          | pnpm, Turborepo                                         | 12.30, 2.11     | [0015](decisions/0015-exact-versions-that-wait-a-week.md)                              | [P] |
| Types                             | TypeScript, native compiler                             | 7.1             | As strict as it gets                                                                   | [B] |
| Lint and format                   | Oxc: oxlint with type rules, oxfmt                      | 1.98, 0.83      | The whole repository in seconds. [0013](decisions/0013-oxc-and-lefthook.md)            | [B] |
| React, router and shaders         | The rules of React Doctor, inside oxlint                | 0.9             | [0026](decisions/0026-react-doctor-inside-the-linter.md)                               | [B] |
| Git hooks                         | lefthook, commitlint                                    | 2.3, 21.3       | In parallel, and only over what changed                                                | [B] |
| Tests                             | Vitest, Playwright, axe                                 | 5.1, 1.66, 4.14 | Playwright also runs the engine of Safari                                              | [P] |
| Borders                           | dependency-cruiser                                      | 18.9            | Nobody skips the architecture without noticing                                         | [P] |
| Unused code                       | knip                                                    | 6.57            |                                                                                        | [P] |
| Workflows, images, scripts, links | actionlint, zizmor, hadolint, shellcheck, shfmt, lychee |                 | What is not TypeScript is checked too                                                  | [P] |
| Pieces of the world               | Blender, glTF-Transform, meshoptimizer                  | 5.3             | [Blender](../design/blender.md)                                                        | [B] |
| Trailer                           | Bloodshot                                               | 0.1.1           | [Trailer](../design/trailer.md)                                                        | [B] |

## Agents of other people

| For                 | Tool                                | Version     | Why                                                                         | Who |
| ------------------- | ----------------------------------- | ----------- | --------------------------------------------------------------------------- | --- |
| Agent to page       | AG-UI, `@ag-ui/core`                | 1.0         | Jen is seen while she writes. Only its types and events                     | [B] |
| Generated interface | A2UI                                | 1.0         | Five components of ours. Its messages, not its renderer                     | [B] |
| Site to assistant   | MCP, `@modelcontextprotocol/server` | 2.6         | The official package, with no session to keep. Also Apps, Skills and Events | [B] |
| Agent to agent      | A2A                                 | 1.0 and 0.3 | One page of our own code                                                    | [B] |
| Browser to page     | WebMCP, `webmcp-types`              | In trial    | Only types. Chrome has it behind a flag                                     | [B] |

What each one is for: [Other agents](agents.md).

## Risks

| Risk                                                       | What we do                                                                                |
| ---------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| Nitro 3 is a release candidate                             | It only serves files and one redirect. Another server for the same output is an afternoon |
| Malicious versions of real packages, like TanStack in 2026 | Exact versions, seven days of waiting, install scripts blocked                            |
| Mastra and the agent standards change fast                 | Only inside `adapters/`                                                                   |
| React in the loop ruins the frame rate                     | A rule for agents, and nothing of React inside `world/scene`                              |

## Rejected

| Option                    | Why not                                                                                                                     |
| ------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| Astro                     | The best for a site that is mostly articles. It is the plan B: see [0002](decisions/0002-tanstack-start-for-the-website.md) |
| Next.js                   | Works, but its hosting is thought for Vercel                                                                                |
| Biome                     | As good. Borja preferred Oxc, which also brings type rules with the native compiler                                         |
| React Three Fiber         | See [0012](decisions/0012-three-without-react-three-fiber.md)                                                               |
| Unity or Godot on the web | Heavy, bad with text and cut off from the page                                                                              |
| Headless CMS              | One author. A commit is enough                                                                                              |
| Vector database           | Tens of articles. A small search in memory finds them in under a millisecond                                                |
| Post-processing           | In the sketch it cost more than the world itself                                                                            |

## Data and licences

| Data                           | Licence              | Obligation                                                      |
| ------------------------------ | -------------------- | --------------------------------------------------------------- |
| OpenStreetMap                  | ODbL                 | Credit on the site                                              |
| Terrain Tiles                  | Several open sources | Credit on the site                                              |
| Open-Meteo                     | CC BY 4.0            | Credit next to the weather, in the panel of the clock           |
| Piazzolla, Bricolage Grotesque | SIL OFL              | They come from Fontsource with their licence                    |
| Inditex and Plexus logos       | Trademarks           | Not cleared. See [Open questions](../product/open-questions.md) |
