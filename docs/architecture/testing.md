# Testing

## What each check is for

| Check           | Tool                                             | Runs                                       | Stops                                                                  |
| --------------- | ------------------------------------------------ | ------------------------------------------ | ---------------------------------------------------------------------- |
| Private data    | `tools/guard`                                    | Every commit, CI                           | Keys, private addresses, folders of a computer                         |
| Format and lint | oxfmt, oxlint with type rules                    | Every commit, over what changed; CI        | Forgotten promises, `any`, hooks used badly, accessibility slips       |
| Types           | TypeScript                                       | Push, CI                                   | A missing translation, a place without a position                      |
| Rules           | Vitest                                           | Push, CI                                   | Broken search, camera, limits, answers without a source, a heavy world |
| Borders         | dependency-cruiser                               | Push, CI                                   | A slice that imports another, a `domain` that touches the outside      |
| Unused code     | knip                                             | CI                                         | Files and packages nobody uses                                         |
| Infrastructure  | actionlint, zizmor, hadolint, shellcheck, lychee | Commit of any of it, CI                    | Unsafe workflows, bad images, broken links                             |
| Agents          | `tools/agents`                                   | CI for skills, `pnpm agents:check` for MCP | A skill that no agent can find, a server that does not answer          |
| Journeys        | Playwright                                       | CI, and by hand with `test:e2e`            | See below                                                              |
| Images          | Docker                                           | CI                                         | A server that does not start, or needs more permissions than it has    |

Everything but the last two is `pnpm check`. Turborepo runs it in parallel and remembers what has not changed: two seconds the first time, a fifth of a second the next.

## Journeys

On a computer, on a phone and in the engine of Safari:

- WCAG 2.2 AA with axe, on four kinds of page
- No sideways scroll
- The whole text without JavaScript
- **The drawing is the same canvas** after changing page
- **Reading never downloads the 3D**
- The world opens with no errors in the console, and each place has its address
- Jen finds things with no server behind her, remembers the talk, draws a tour and steps aside to show it
- The guided visit is offered once, goes from one chapter to another and has an end
- The agent of the browser searches, reads, opens a page and changes the light, through WebMCP
- The theme is remembered, a wrong address says so, a terminal gets its profile
- Pages come from files, pieces travel compressed, nobody else can run code here

The name of each test ends with the id of its requirement when it has one.

## World sweeps

The sketch had its own checks for the map, and they found real errors: surfaces that flicker, trees inside walls, roads that end nowhere, landmarks hidden behind others, boats that cross. **They have not been ported yet.** They come back with the pieces from Blender, because they are the way to know that a new piece breaks nothing:

| Sweep          | How                                                                                | Fails when                                            |
| -------------- | ---------------------------------------------------------------------------------- | ----------------------------------------------------- |
| **Flicker**    | The camera moves a hair over the whole map, at two distances                       | A patch of 4 pixels changes colour                    |
| **Overlaps**   | Plan of every building against buildings, roads, rivers and trees                  | Anything touches                                      |
| **Roads**      | Every road and every route                                                         | Loose ends, too steep, under the ground               |
| **Visibility** | A ray from the general view to 31 landmarks, in two screen sizes                   | One is hidden behind another                          |
| **Cards**      | A picture of each card and of each place it leads to, on a computer and on a phone | Something in front of the subject, or the subject cut |
| **Sea**        | Everything in the water, and the space each route needs                            | A route closer than its own width to anything         |
| **Flashes**    | Mean brightness during the entrance                                                | It changes more than 5 % between frames               |

## By hand, before publishing

- A real iPhone, a real Android and a real Safari
- A laptop with integrated graphics
- 360, 390 and 430 px in portrait, a phone on its side, a tablet, 1440, 1920 and 2560 px
- A slow network: Chrome DevTools, "Slow 4G" and "3G"

## Done means

- [ ] It meets its requirement
- [ ] It has a test at the right level
- [ ] Within budget
- [ ] Keyboard, screen reader and reduced motion
- [ ] Three languages
- [ ] Looked at by day and by night, on a computer and on a phone
- [ ] Nothing works or looks worse than before
- [ ] Documents and lessons up to date
