# PRD 4. Quality and operations

What every part has to respect.

How to read the tables: [Requirements](README.md).

## Performance and loading

Budgets in [Performance and loading](../../architecture/performance.md).

| Id     | Requirement                                                                                           | Accepted when                                                                                    | Priority | From | Sketch                             |
| ------ | ----------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ | -------- | ---- | ---------------------------------- |
| PRF-01 | Runs on almost any modern PC                                                                          | 60 fps on a laptop with integrated graphics, lowering sharpness if needed                        | Must     | N118 | ✓ on M5; integrated GPU not tested |
| PRF-02 | Loading is progressive, designed for slow networks                                                    | Readable text on slow 3G in under 3 s; the world arrives in stages                               | Must     | N146 | ~                                  |
| PRF-03 | Reading never loads the world                                                                         | Under 300 KB for an article                                                                      | Must     | [P]  | –                                  |
| PRF-04 | No visible regressions between versions                                                               | Effects compared side by side                                                                    | Must     | N157 | ✓                                  |
| PRF-05 | Drawing stops when the tab is hidden                                                                  |                                                                                                  | Must     | [P]  | ✓                                  |
| PRF-06 | Going in and out of the map leaves nothing in memory                                                  | After three visits, the same as after one                                                        | Must     | [B]  | –                                  |
| PRF-07 | A phone rests when nobody moves the map                                                               | Thirty drawings a second instead of sixty, and it wakes up at the first touch                    | Must     | [B]  | –                                  |
| PRF-08 | One sign says that the map is coming, and it is never over a text                                     | A journey counts them, on a phone and on a computer                                              | Must     | [B]  | –                                  |
| PRF-10 | Whoever opens the address of a place reads from the first moment                                      | The text of the card is there with the page and does not fade in. On a slow phone, under 1.5 s   | Must     | [P]  | –                                  |
| PRF-09 | A page brings its own text and no other, and the picture under the light is of the size of the screen | The build weighs every page and stops over 300 KB. A phone downloads none of the detailed pieces | Must     | [B]  | –                                  |

## Devices and accessibility

| Id     | Requirement                                                                                                                 | Accepted when                                                                                           | Priority | From | Sketch      |
| ------ | --------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- | -------- | ---- | ----------- |
| DEV-01 | Works from 320 px phones to 3840 px screens                                                                                 | Nothing is cut nor out of its place on twelve screens                                                   | Must     | [B]  | ✓ simulated |
| DEV-02 | Tested on a real iPhone, a real Android and Safari                                                                          |                                                                                                         | Must     | [P]  | –           |
| DEV-03 | Seven browsers and devices, with slow and broken networks, a weak computer, no graphics card and one that takes it back     | All of them in CI, before anything gets to `main`                                                       | Must     | [B]  | –           |
| DEV-04 | Something new of a browser never breaks the page, and an error that nobody expected has its own page, with a way out        | A journey with half of WebMCP, and one with an error                                                    | Must     | [B]  | –           |
| DEV-05 | On a big screen, or with the page made smaller, everything grows together and stays in the middle. No page lost in a corner | The same composition at 1470, 2560 and 3840. See [the design system](../../design/system.md#any-screen) | Must     | [B]  | –           |
| A11-01 | Keyboard and screen reader reach everything                                                                                 | WCAG 2.2 AA on the website                                                                              | Must     | [P]  | ~           |
| A11-02 | Reduced motion: no entrance, no camera flights                                                                              |                                                                                                         | Must     | [P]  | ✓           |
| A11-03 | Everything in the world also exists on the website                                                                          |                                                                                                         | Must     | [P]  | ~           |

## Privacy, security and operations

| Id     | Requirement                                                                              | Accepted when                                                                                                                                                 | Priority | From | Sketch |
| ------ | ---------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- | ---- | ------ |
| SEC-01 | No private address appears in code, content, metadata or commits                         | CI fails if it does                                                                                                                                           | Must     | [B]  | ✓      |
| SEC-02 | People who are not public appear only with their written consent                         | Written OK before publishing                                                                                                                                  | Must     | [B]  | –      |
| SEC-03 | Jen reads public content only, and cannot write or browse outside                        |                                                                                                                                                               | Must     | [B]  | –      |
| SEC-04 | No analytics cookies. Privacy page in three languages                                    | Visits are counted by Cloudflare, with no cookies                                                                                                             | Must     | [P]  | –      |
| SEC-06 | Nobody can spend the money of Jen, or keep the door busy, by asking again and again      | Three hundred calls at once from one visitor: sixty are answered, and the rest are told when to come back. The money of a question is set aside before asking | Must     | [B]  | –      |
| SEC-07 | Nothing on the site goes against its own security policy                                 | A journey listens for it in four pages                                                                                                                        | Must     | [B]  | –      |
| OPS-01 | Hetzner VPS, Caddy and Cloudflare                                                        | Deploys from GitHub Actions, rollback in one command                                                                                                          | Must     | [B]  | –      |
| OPS-02 | Daily backup of the database, restore tested                                             |                                                                                                                                                               | Must     | [P]  | –      |
| OPS-03 | Nobody writes a version by hand                                                          | One command chooses the number, tells what is new and publishes the image                                                                                     | Must     | [B]  | –      |
| OPS-04 | What gets to `main` is delivered in the registry, and what is released is what was tried | The image of a version is the one of its commit                                                                                                               | Must     | [B]  | –      |

## Project

| Id     | Requirement                                                                           | Accepted when                                                                                                                                    | Priority | From    | Sketch |
| ------ | ------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ | -------- | ------- | ------ |
| PRJ-01 | Monorepo, hexagonal, screaming architecture, vertical slices                          | A check stops forbidden imports                                                                                                                  | Must     | [B]     | –      |
| PRJ-02 | Public repository, tidy and easy to maintain                                          |                                                                                                                                                  | Must     | [B]     | –      |
| PRJ-03 | A trailer of the world, made with Bloodshot                                           | It has its own music, a section on the home page and nothing of it is downloaded before somebody presses. See [Trailer](../../design/trailer.md) | Should   | N124    | ✓      |
| PRJ-04 | Copita is remodelled in Blender                                                       |                                                                                                                                                  | Should   | N172    | noted  |
| PRJ-06 | Every tool the project needs comes from mise, and it is written down as a requirement | One command prepares a new computer; CI uses the same tools                                                                                      | Must     | [B]     | –      |
| PRJ-05 | Data attribution for OpenStreetMap and Terrain Tiles                                  | In the footer                                                                                                                                    | Must     | licence | ✓      |
