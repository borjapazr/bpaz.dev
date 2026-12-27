# Agent tooling

What any agent finds ready when it opens this repository: a way in, skills, MCP servers, rules and hooks. [`AGENTS.md`](../../AGENTS.md) is the way in for all of them; `CLAUDE.md` only points there.

- [Skills](#skills) · [MCP servers](#mcp-servers) · [Rules](#rules) · [Hooks](#hooks) · [Not worth it](#not-worth-it)

## Skills

Nineteen, installed with `npx skills` in `.agents/skills`, where Codex and OpenCode look, and linked in `.claude/skills` for Claude Code. `skills-lock.json` pins each one to a commit. After cloning they are already there; `pnpm skills` restores them.

| For       | Skill                                                                                      | From                                           |
| --------- | ------------------------------------------------------------------------------------------ | ---------------------------------------------- |
| Assistant | `mastra`                                                                                   | `mastra-ai/skills`, official                   |
|           | `a2ui`                                                                                     | `a2ui-project/a2ui`, official                  |
|           | `build-webmcp-tools`                                                                       | `GoogleChromeLabs/webmcp-tools`, official      |
| Website   | `vercel-react-best-practices`                                                              | `vercel-labs/agent-skills`                     |
|           | `vite`, `vitest`, `pnpm`                                                                   | `antfu/skills`                                 |
|           | `turborepo`                                                                                | `vercel/turborepo`, official                   |
|           | `typescript-advanced-types`                                                                | `wshobson/agents`                              |
| World     | `threejs-fundamentals`, `threejs-shaders`, `threejs-performance`, `threejs-asset-pipeline` | `CloudAI-X/threejs-skills`                     |
| Quality   | `core-web-vitals`, `accessibility`                                                         | `addyosmani/web-quality-skills`                |
|           | `playwright-best-practices`                                                                | `currents-dev/playwright-best-practices-skill` |
|           | `github-actions-hardening`                                                                 | `github/awesome-copilot`                       |
| Documents | `documentation-and-adrs`                                                                   | `addyosmani/agent-skills`                      |
| Sound     | `sound-effects`                                                                            | `elevenlabs/skills`, official                  |

**TanStack brings its own.** They come inside its packages, so they always match the installed version:

```sh
pnpm dlx @tanstack/intent list      # which ones there are
```

They live in `node_modules/@tanstack/*/skills`. Read the one about the part you are going to touch: routes, prerendering, server functions.

### Before adding another one

A skill is text that an agent obeys, and it may bring programs. Look for it with `find-skills` or in [skills.sh](https://skills.sh/), and then:

1. Prefer the one made by the authors of the tool.
2. Download it without installing and **read all of it**, scripts included. Look for orders that have nothing to do with its subject, hidden text and calls to the network.
3. Number of installs is not proof of anything. One was rejected because its count was inflated and its repository no longer existed.
4. `pnpm dlx skills add <owner>/<repository> --skill <name>`, and add it to this table.

Some propose sending a report to their authors. **Not from here:** nothing about this project leaves without asking Borja.

## MCP servers

In [`.mcp.json`](../../.mcp.json), with fixed versions. Each agent asks for permission the first time.

| Server              | For                                                         | State                                    |
| ------------------- | ----------------------------------------------------------- | ---------------------------------------- |
| **Chrome DevTools** | Recording frames, memory and network of a real page         | Ready. Empty profile, no statistics sent |
| **Blender**         | Modelling the pieces of the world. Official, by Blender Lab | **Half ready**, see below                |

### Blender

It has two halves. The add-on, v1.0.3, is installed and enabled in Blender 5.3.1. The server that agents talk to is a Python program, and the package index configured on that computer refuses one of its dependencies (`mcp`). That setting is there for a reason, so it was not avoided. Ways out, for Borja to choose:

1. Get that package allowed in the index.
2. Model on another computer, where `.mcp.json` works as it is.
3. Work with Blender by script, which works today: `/Applications/Blender.app/Contents/MacOS/Blender --background --python <script>`. No conversation with an open window, but it models, checks and exports.

It runs code with the permissions of Blender: only locally, with a copy of the file, and reading each step before accepting it. Do not install the community server with a similar name next to it.

## Rules

In `.claude/rules/`. Each one loads only with the files it talks about.

| Rule           | With                                               | About                                                      |
| -------------- | -------------------------------------------------- | ---------------------------------------------------------- |
| `architecture` | `apps/`, `packages/`                               | Slices, ports, where each thing goes                       |
| `world`        | `world/`, `blueprint/`, `map-data/`, `tools/world` | What never happens inside the loop, packed pieces, budgets |
| `content`      | `packages/content/`                                | Three languages at once, a source for every fact           |
| `privacy`      | Always                                             | What never enters this repository                          |

## Hooks

They do not depend on anybody remembering.

| When                         | What                                       | Where                             |
| ---------------------------- | ------------------------------------------ | --------------------------------- |
| Claude Code is about to read | Stops keys and settings with credentials   | `.claude/hooks/before-secrets.sh` |
| Claude Code has just edited  | Formats and checks that file               | `.claude/hooks/after-edit.sh`     |
| Commit                       | Private data, format, lint and the message | `lefthook.yml`                    |
| Push                         | Types, tests and borders                   | `lefthook.yml`                    |
| Pull request                 | All of it again, journeys and images       | `.github/workflows/ci.yml`        |

## Our own skills

None yet, on purpose. Write one **the second time** a task comes up, with what was learnt the first. Candidates: a new piece from Blender to the web, a new article with its buoy, and the way Jen talks.

## Not worth it

|                            | Why                                           |
| -------------------------- | --------------------------------------------- |
| Playwright MCP             | Playwright is already here as a test tool     |
| GitHub MCP                 | `gh` does the same                            |
| Hetzner and Cloudflare MCP | It would give an agent the keys of production |
| SQLite MCP                 | One command is enough                         |
| Unofficial TanStack skills | The packages bring the good ones              |
