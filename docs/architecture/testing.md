# Testing

## What each check is for

| Check           | Tool                                             | Runs                                       | Stops                                                                                                                        |
| --------------- | ------------------------------------------------ | ------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------- |
| Private data    | `tools/guard`                                    | Every commit, CI                           | Keys, private addresses, folders of a computer. Also in the names of a model and in what a camera writes                     |
| Format and lint | oxfmt, oxlint with type rules and React Doctor   | Every commit, over what changed; CI        | Forgotten promises, `any`, hooks used badly, accessibility slips, shaders that each graphics card would paint in its own way |
| Types           | TypeScript                                       | Push, CI                                   | A missing translation, a place without a position                                                                            |
| Rules           | Vitest                                           | Push, CI                                   | Broken search, camera, limits, answers without a source, a heavy world                                                       |
| Borders         | dependency-cruiser                               | Push, CI                                   | A slice that imports another, a `domain` that touches the outside                                                            |
| Unused code     | knip                                             | CI                                         | Files and packages nobody uses                                                                                               |
| Infrastructure  | actionlint, zizmor, hadolint, shellcheck, lychee | Commit of any of it, CI                    | Unsafe workflows, bad images, broken links                                                                                   |
| Agents          | `tools/agents`                                   | CI for skills, `pnpm agents:check` for MCP | A skill that no agent can find, a server that does not answer                                                                |
| Journeys        | Playwright                                       | CI, and by hand with `test:e2e`            | See [the journeys](#journeys) and [the rough weather](#rough-weather)                                                        |
| Image           | Docker and Playwright                            | CI                                         | A server that does not start, or an image that is not the site that was tried                                                |

Everything but the last two is `pnpm check`. Turborepo runs it in parallel and remembers what has not changed: two seconds the first time, a fifth of a second the next.

## Journeys

In seven browsers and devices, each one on two machines of GitHub at once. **From a push to the last one, about six minutes:**

| Project    | What it is                     | Why                                                                           |
| ---------- | ------------------------------ | ----------------------------------------------------------------------------- |
| `computer` | Chromium of the tests, 1280 px | The fastest one to say that something is wrong                                |
| `phone`    | The same, as a Pixel 7         | Fingers, a small screen and a sheet that comes from below                     |
| `chrome`   | **The Chrome of everybody**    | It is some versions behind, and with it the page once was blank               |
| `safari`   | WebKit, on a computer          | Another engine                                                                |
| `iphone`   | WebKit, as an iPhone 15        | Most visitors come with one. On Mondays also on a Mac, with its graphics card |
| `tablet`   | WebKit as an iPad lying down   | Fingers and a wide screen at once                                             |
| `firefox`  | Firefox                        | The third engine                                                              |

What makes it fast, all of it measured before it was kept:

- **Nothing is run that cannot say anything new.** The first job, `Plan`, looks at what changes. With documents, models or tools no browser is needed, and `main` does not repeat what its pull request tried with exactly the same files.
- **Chrome draws with Mesa**, the program of Linux that Firefox and Safari use too. With its own it took twice as long.
- **Safari runs in the image of Playwright**, that comes while the site is being built. Installing what it needs took from half a minute to ten.
- **Two journeys at once** in each machine, and the same machines as always: the ones with ARM were slower.
- **Packages and browsers are not cached.** Bringing the cache took the same as bringing them. What each check said is, and that takes a third off.

`pnpm --filter @bpaz/web exec playwright test --project iphone` runs one of them. All of them at once on one computer take an hour: without a graphics card each map needs several cores for itself.

- WCAG 2.2 AA with axe, on four kinds of page
- No sideways scroll
- The whole text without JavaScript
- **The drawing is the same canvas** after changing page
- **Reading never runs the 3D**, and nothing of it travels until the page is quiet
- The world opens with no errors in the console, and each place has its address
- Jen finds things with no server behind her, remembers the talk, draws a tour and steps aside to show it
- The guided visit is offered once, goes from one chapter to another and has an end
- The agent of the browser searches, reads, opens a page and changes the light, through WebMCP
- The card of a place works inside the assistant of somebody else. Only in the image, which is where the server of Jen is
- The theme is remembered, a wrong address says so, a terminal gets its profile
- Pages come from files, pieces travel compressed, nobody else can run code here

- Nobody says anything in the console, in any page nor going into the map and out of it: [`console.spec.ts`](../../apps/web/e2e/console.spec.ts)

The name of each test ends with the id of its requirement when it has one.

## Rough weather

[`rough-weather.spec.ts`](../../apps/web/e2e/rough-weather.spec.ts) is what goes wrong in the hands of people:

| What happens                                                | What has to happen                                                                |
| ----------------------------------------------------------- | --------------------------------------------------------------------------------- |
| A shader that this browser does not understand              | The test says which one. In production nobody would: the sky would be black       |
| No graphics card, or no WebGL                               | Every place is there, in words, with nothing to press before                      |
| **A phone takes the card away** to give it to somebody else | The map comes back alone, where they were. If it goes again, it waits to be asked |
| A town never arrives                                        | There is a gap, and the map ends                                                  |
| The picture of the shore never arrives                      | The sea has no foam at its edges, and it is still a sea                           |
| The network goes away in the middle                         | What is there stays there, and Jen still finds things                             |
| 3G, and the network of a lift                               | One can read before anything else arrives, and the map opens with what there is   |
| A processor six times slower                                | It answers                                                                        |
| A browser with half of a new thing, or with one that fails  | The page is the same as always, or says that something has failed, with a way out |

The slow network and the slow processor are only for Chrome, which is the one that can pretend to be so.

## Every Monday

[`watch.yml`](../../.github/workflows/watch.yml) looks at what changes although nobody touches anything here: the Chrome that people will have in a month, the iPhone on a Mac with a graphics card, the links of the articles and, from the day when the variable `SITE` of the repository says `https://bpaz.dev`, the site on the air.

## Sweeps

A journey looks at what somebody thought of. A sweep looks at everything, and it is how most of what was wrong has been found: [`tools/measure`](../../tools/measure). They are run by hand, on the built site, before a version goes out and after any change in a shared piece. **They have to say zero.**

| Sweep                   | Goes over                                                                                                                                                                                                                               | Says                                                                                                                                                                             | Takes   |
| ----------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------- |
| `pnpm sweep:pages`      | Every page, by day and by night, on twelve screens from 320 to 3840 pixels, one of them with a notch                                                                                                                                    | What is cut, out of the screen or over something else, what opens with no room, what is too small for a finger, what is under the camera of the phone, complaints of the browser | 40 s    |
| `pnpm sweep:map`        | All that opens over the map: cards, credential, sky, a secret, a festival, the parchment, Jen. The longest title too, open and folded. In the three languages, on ten screens, two of them an iPhone lying down in Safari and in Chrome | The same                                                                                                                                                                         | 4.5 min |
| `pnpm sweep:versions`   | The 39 places and the whole map in two versions that are being served, by day and at night, on a computer and on a phone, with nobody moving. **One of them is always `main`**                                                          | In decibels, how far one picture is from the other, and those that somebody would notice are left in `test-results/versions`: before, after and where they differ                | 9 min   |
| `pnpm measure`          | The map on a computer and on a phone: opening it, six places, and going in and out four times                                                                                                                                           | Seconds, drawings in a second, orders and triangles. **It fails if a visit leaves something in memory**                                                                          | 2 min   |
| `pnpm measure:memory`   | What the map takes in the process that draws of Safari, on a phone, a tablet and a computer: open, in three towns, turning it, going in and out six times, and **after that process is closed**                                         | Megabytes. **It fails over the limit, if each visit leaves something or if the map does not come back**                                                                          | 6 min   |
| `pnpm measure:networks` | The first page and the way into the map with six networks: fibre, 5G, two 4G, 3G and a train that loses it                                                                                                                              | What is waited and what travels, and how much of it are sounds. **It fails if the map does not come**                                                                            | 1 min   |
| `pnpm measure:renders`  | The pages, Jen and the map, with `pnpm dev`: nothing at all, the page that goes down, the mouse, a letter, a place, the night                                                                                                           | What React draws again, and what of it was for nothing. **It fails if something is drawn and nobody has asked for anything**                                                     | 1 min   |
| `pnpm measure:sound`    | Every place, by day, at night and in bad weather, each thing that happens and the music of each scene, **as they come out of the speaker**                                                                                              | LUFS. **It fails if something is not heard, or makes somebody jump**                                                                                                             | 5 min   |

What each piece of the map promises is a rule with its test, next to it: nobody goes through anybody, no boat comes closer to another than its own width, no road ends nowhere, a landmark is not hidden behind another. They are in [`world/domain`](../../apps/web/src/world/domain) and [`tools/world`](../../tools/world).

What only an eye can say is looked at with `pnpm sweep:versions`. A picture that is the same is thrown away, and the others are looked at one by one: what was meant is said in the change, and what was not is mended. **It is compared with `main` and never with the last try**, because two versions with the same fault are the same to the last dot. For that, `main` is built next to the new one:

```sh
git worktree add --detach ../bpaz-main origin/main
(cd ../bpaz-main && pnpm install --frozen-lockfile && PORT=3200 pnpm preview:phone)
pnpm preview:phone                                                 # in another terminal
pnpm sweep:versions http://localhost:3200 http://localhost:3100    # and in another one
git worktree remove ../bpaz-main
```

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
