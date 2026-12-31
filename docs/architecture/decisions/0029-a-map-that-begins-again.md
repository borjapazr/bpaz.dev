# 0029. A map that begins again when the phone takes its card away

**Status:** Accepted [B] · **Date:** 30 December 2026

## Context

On an iPhone, going into the map or turning the phone left half of it black, then it did not move, and then it was gone. iOS draws a page in a process of its own and closes it when it takes too much, at some 300 MB if somebody else needs the room. Ours took 940 in the first visit and 1,900 in the fourth.

| In the engine of Safari, on a phone  | Before     | Now                                    |
| ------------------------------------ | ---------- | -------------------------------------- |
| The map, open and still              | 906 MB     | 409                                    |
| On the home page, after three visits | 894 MB     | 387, and it goes down                  |
| The most, in the fourth visit        | 2,202 MB   | 549                                    |
| When the process is closed           | Never back | Back in 1.2 to 1.9 s, with some 280 MB |

Taking less makes it rare. It cannot make it impossible: the phone is of whoever holds it.

## Decision

**When the card goes, the map begins again on a new canvas**, where they were and with the sky that they had.

- **It comes back lighter**: fewer dots, no smoothing, small shadows, and only the nearest town with all its faces. The phone has just said that the other one does not fit
- **It is remembered for a day** in that browser, and nothing of it leaves
- **Twice in three minutes, it does not insist.** It says so and waits for somebody to ask: Safari closes a page that loses it three times in half a minute
- **If the page dies with the map open**, the one that comes after knows it, and does not begin as if nothing had happened

The rule is in [`domain/losses.ts`](../../../apps/web/src/world/domain/losses.ts), and a journey takes the card away in the seven browsers.

## Consequences

- The scene has to know how to begin from anywhere: it gets where they were, and what they had chosen
- Whatever is added has to look right in the light version too
- The first time that it happens, somebody waits a second and sees a sign. Before, they had nothing

## Alternatives

**To mend it in place:** three.js puts back what it had on the new card. It is what was there, and what failed. The open pictures (`ImageBitmap`) live in the process that has been closed, so they come back black; what had been handed over in strips was not handed over again, and the marks of the drawings that were waiting never came. Each of these can be mended, and the next one will be found by a visitor. **To begin always with the light version on a phone:** most phones have room for the whole one. **To ask how much memory there is:** Safari does not say.
