# Agent tooling

What any agent finds ready when it opens this repository: a way in, skills, MCP servers, rules and hooks. [`AGENTS.md`](../../AGENTS.md) is the way in for all of them; `CLAUDE.md` only points there.

- [Skills](#skills) · [MCP servers](#mcp-servers) · [Rules](#rules) · [Hooks](#hooks) · [Not worth it](#not-worth-it)

## Skills

Twenty-one, installed with `npx skills` in `.agents/skills`, where Codex and OpenCode look, and linked in `.claude/skills` for Claude Code. `skills-lock.json` pins each one to a commit. After cloning they are already there; `pnpm skills` restores them.

| For       | Skill                                                                                      | From                                           |
| --------- | ------------------------------------------------------------------------------------------ | ---------------------------------------------- |
| Assistant | `mastra`                                                                                   | `mastra-ai/skills`, official                   |
|           | `a2ui`                                                                                     | `a2ui-project/a2ui`, official                  |
|           | `build-webmcp-tools`                                                                       | `GoogleChromeLabs/webmcp-tools`, official      |
| Website   | `vercel-react-best-practices`                                                              | `vercel-labs/agent-skills`                     |
|           | `web-design-guidelines`: what an interface has to have                                     | `vercel-labs/agent-skills`                     |
|           | `responsive-design`: letters, grids and jumps that go with the screen                      | `wshobson/agents`                              |
|           | `vite`, `vitest`, `pnpm`                                                                   | `antfu/skills`                                 |
|           | `turborepo`                                                                                | `vercel/turborepo`, official                   |
|           | `typescript-advanced-types`                                                                | `wshobson/agents`                              |
| World     | `threejs-fundamentals`, `threejs-shaders`, `threejs-performance`, `threejs-asset-pipeline` | `CloudAI-X/threejs-skills`                     |
| Quality   | `core-web-vitals`, `accessibility`                                                         | `addyosmani/web-quality-skills`                |
|           | `playwright-best-practices`                                                                | `currents-dev/playwright-best-practices-skill` |
|           | `github-actions-hardening`                                                                 | `github/awesome-copilot`                       |
| Documents | `documentation-and-adrs`                                                                   | `addyosmani/agent-skills`                      |
| Sound     | `sound-effects`                                                                            | `elevenlabs/skills`, official                  |

All of them were looked at again on 29 December 2026: each one is the most installed of its kind in [skills.sh](https://skills.sh), and its repository is alive. `a2ui` has a more installed neighbour, and ours is the one of its authors.

**In how things look, [our design system](../design/system.md) is over any skill.** The last two help to see what is missing, such as a notch or a focus that is covered. They do not choose letters, colours or words.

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

In [`.mcp.json`](../../.mcp.json). The ones from npm are pinned in the lockfile, all of them start inside mise, and each agent asks for permission the first time.

| Server              | For                                                                                                             |
| ------------------- | --------------------------------------------------------------------------------------------------------------- |
| **Blender**         | Modelling and rendering the world. Official, by Blender Lab                                                     |
| **Chrome DevTools** | Recording frames, memory and network of a real page, and using its WebMCP tools as the agent of a visitor would |
| **Mastra**          | Its documentation, for the exact version, and its migration guides                                              |
| **Cloudflare**      | What is in front of the site: its DNS, its cache, its rules and its counter. Official, and signed in to         |

`pnpm agents:check` starts the three that are programs and asks for their tools, and knocks at the door of Cloudflare. TanStack has one too, but it needs an account and its skills already come with the packages.

### Chrome DevTools

It opens Chrome with WebMCP on: `list_webmcp_tools` and `execute_webmcp_tool` use the site as an agent would. After touching `apps/web/src/assistant/webmcp`, use them all, on a page and on the map.

### Blender

Two halves. The server is in `.mcp.json`, and it looks for its packages in the public index, whatever the computer says: the one of a company may not let it in. The add-on goes inside Blender, once: _Preferences → Get Extensions_, with the repository of [Blender Lab](https://www.blender.org/lab/mcp-server/).

- **To explore**, with the window open: looking at a scene, trying a shape and checking what is exported.
- **To produce**, always by script: what is only in an open window cannot be read, changed by anybody else, nor made again. See [Blender](../design/blender.md).

It runs code with the permissions of Blender. Only locally, with a copy of the file, and reading each step before accepting it. Do not install the community server with a similar name next to it.

### Cloudflare

It has the keys of production, so it is only open while something is being changed. It is in `.mcp.json` as an address: whoever clones this gets nothing with it.

1. `/mcp`, choose `cloudflare` and sign in. **Only these permissions**: `zone.read`, `zone-settings.write`, `dns.write`, `cache.purge`, `zone-waf.write` and `account-settings.write`, which is the one of Web Analytics.
2. Read first, and write down what there was: it is the way back. Its server does not ask before it writes, so what is going to change is told to Borja, and he says yes.
3. A zone is more than this site. Its settings are the same for every subdomain, and other things live there.
4. When it is done, `/mcp` again and _Clear authentication_.

Its skills are not here. On 31 December 2026 there were twenty-five, almost all about Workers, and none about the DNS, the cache or the counter of a site. The general one offers its products in any task.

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
| Hetzner MCP                | It would give an agent the keys of production |
| SQLite MCP                 | One command is enough                         |
| Unofficial TanStack skills | The packages bring the good ones              |
