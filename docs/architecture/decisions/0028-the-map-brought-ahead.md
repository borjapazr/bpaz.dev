# 0028. The map is brought ahead while somebody reads

**Status:** Accepted [B] · **Date:** 30 December 2026

## Context

Until now, reading never downloaded anything of the map: whoever pressed "My world" waited for all of it. Borja asked for its files to come while people read, as long as nothing gets worse for who only came to read.

Measured from pressing to having the map in hand, on a network of 9 megabits:

|                                           | Phone                  | Computer               |
| ----------------------------------------- | ---------------------- | ---------------------- |
| With nothing here                         | 3.3 s                  | 2.0 s, complete in 4.8 |
| With what is brought ahead                | 2.2 s                  | 0.8 s, complete in 2.1 |
| On a slow network, where it stops at once | 10.7 s instead of 13.6 |                        |

## Decision

**Files are brought, and nothing is run.** Four seconds after a page begins to be read, and only if it is finished, `world/ahead` leaves in the cache of the browser the code of the map and its pieces, in the order in which the map asks for them. One at a time, when the browser has nothing better to do, with the lowest priority and never with the page hidden. Three.js does not start until somebody enters.

- A computer gets all that the map needs to open, 2.7 MB. A phone, the code and the first pieces, 1.1 MB: it is what is waited for the most, and there nobody knows whose data they are
- Nothing for who saves data, nor on a network that says that it is slow. Safari and Firefox do not say it, so each trip is timed: under a megabit and a half in a second, it stops
- Once in the map, the same is done with what only sounds when something happens, 1.1 MB, and on a computer with the music of the scenes too, 7 MB. Before, the first goal, the first thunder or the first splash was the one made by the browser, because its recording had not arrived

## Consequences

- The name of the code of the map changes with it, so the build writes it in `/ahead.json`. In development nothing is brought
- "Reading never downloads the 3D" is now "reading never runs it, and nothing of it travels until the page is quiet". Its journey looks at both, and Lighthouse gives the same marks
- Who only reads downloads up to 2.7 MB that they may never use. It is the price, and it is why a phone gets less than half

## Alternatives

**`<link rel="prefetch">`:** Safari does not follow it, and it cannot be told to stop. **`import()` ahead:** Three.js would run on every page, half a megabyte of code opened for somebody who is reading. **A service worker:** a cache of our own to look after, for what the one of the browser already does.
