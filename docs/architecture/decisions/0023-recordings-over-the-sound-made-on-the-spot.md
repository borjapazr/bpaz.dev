# 0023. Recordings, over the sound made on the spot

**Status:** Accepted [B] · **Date:** 27 December 2026, changed on the 28th

> **Changed on 28 December 2026 [B].** The recordings are in the repository, in `apps/web/public/sounds`, and go in the image. Borja decided it: a server that needs a folder copied by hand is a server that one day sounds wrong. They are only for this site, and the licence of the code does not include them. What came out of the model as it came, the takes, stays on the computer of who asked for it. Everything below about files out of the repository is how it was for one day.

> **Changed on 29 December 2026.** The month of the studio ran out with twelve pieces of music still to be made. The scenes that need one have, until then, a part of another piece of this same site, cut so that its blows fall where they have to: `until`, in `tools/sound/orders.ts`. Four secrets wait with no music. When there are credits again, `node tools/sound/record.ts` asks for all of them, and each one takes the place of what was borrowed.

## Context

[0022](0022-sound-made-on-the-spot.md) makes every sound in the browser, and says that it is a drawing of the sound and not a recording. Borja wants each view to be heard as what it is, and he wants models to make the sounds. There is no key yet, and what those models give has a licence with two sides: this site may play it, and nobody may hand out the files on their own. This repository is public.

## Decision

- **A recording wins, and its drawing waits behind.** For each sound the site asks a list, `/sounds/list.json`. If it is there, it is played; if not, or if it does not arrive, the browser makes it as before. Nothing in the code changes on the day that they come.
- **What is asked for is in the repository, and what comes is not.** `tools/sound/orders.ts` has the words, the length and the loudness of each sound, and `tools/sound/record.ts` asks for them. The files stay in `.private/sounds`, and in production Caddy serves that folder.
- **Whoever makes them is one file.** Everything that is particular to ElevenLabs is in `tools/sound/elevenlabs.ts`: two functions. Another one only has to offer the same two.
- **The end of a recording is over its beginning.** The player starts each turn before the last one ends, so any file can go on for ever, also an MP3, that never joins its own end.
- **The key is in `.env`**, only on the computer of who asks. The site never talks to those models.

## Consequences

- The whole list is 56 takes and 13 minutes: under two dollars, and one month of the cheapest plan
- Nobody downloads a recording until they press the loudspeaker, and then only the ones of where they are
- **Whoever clones the repository hears the drawings and not the recordings.** It is the price of the licence
- Two ways of making each sound have to be looked after. If the recordings are good, the drawings can go

## Alternatives

**Free libraries**, such as Freesound with CC0: they can be in the repository. They are still a good way out for one sound that no model gets right: a file in the same folder is enough. **Stable Audio 3**, whose small models can be used on one's own computer: free, and it needs its own Python and several gigabytes. **To ask for them live:** slow, expensive and with a key on the server.
