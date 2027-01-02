# 0023. Recordings, over the sound made on the spot

**Status:** Accepted [B] · **Date:** 27 December 2026, changed on the 28th, the 29th and the 31st, and on 2 January 2027

> **Changed on 28 December 2026 [B].** The recordings are in the repository, in `apps/web/public/sounds`, and go in the image. Borja decided it: a server that needs a folder copied by hand is a server that one day sounds wrong. They are only for this site, and the licence of the code does not include them. What came out of the model as it came, the takes, stays on the computer of who asked for it. Everything below about files out of the repository is how it was for one day.

> **Changed on 29 December 2026.** Each scene has a piece of its own, and most of the sounds were asked for again. For some hours the month of the studio had run out, and nine scenes lived on parts of other pieces: nothing of that is left. Three hundred takes were asked for to keep seventy. As nobody here can hear, three open models listened to them on this computer: one says [what is heard](https://huggingface.co/MIT/ast-finetuned-audioset-10-10-0.4593), one [how near it is to some words](https://huggingface.co/laion/larger_clap_music_and_speech), and one has learnt from people [how much they would like it](https://github.com/facebookresearch/audiobox-aesthetics). They throw away what is wrong. What is good is for Borja to say. How to ask is written at the top of `tools/sound/orders.ts`.

> **Changed on 31 December 2026.** They travel as Opus inside WebM, and not as MP3: 9.5 MB all of them instead of 16, and a place is brought in half of the time with a bad network. Chrome, Firefox and Safari open it with its exact length and without a silence before it, so what has a beat still comes round on it. An iPhone from before iOS 17.4 cannot open it: it is not asked for, and there the drawings are heard. That is what they are kept for.

> **Changed on 2 January 2027 [B].** The takes are in the repository too, in `art/sounds/takes`: with them every sound is made ready again as it is, and nothing is asked for twice. They were made with ElevenLabs, whose [terms of use](https://elevenlabs.io/terms-of-use) of 9 October 2026 leave to whoever makes something the rights over it, in 4(c). As the rest of the recordings, they are of this site: all rights reserved, and they are not a library for anybody else.

## Context

[0022](0022-sound-made-on-the-spot.md) makes every sound in the browser, and says that it is a drawing of the sound and not a recording. Borja wants each view to be heard as what it is, and he wants models to make the sounds. There is no key yet, and what those models give has a licence with two sides: this site may play it, and nobody may hand out the files on their own. This repository is public.

## Decision

- **A recording wins, and its drawing waits behind.** For each sound the site asks a list, `/sounds/list.json`. If it is there, it is played; if not, or if it does not arrive, the browser makes it as before. Nothing in the code changes on the day that they come.
- **What is asked for is in the repository, and what comes is not.** `tools/sound/orders.ts` has the words, the length and the loudness of each sound, and `tools/sound/record.ts` asks for them. The files stay in `.private/sounds`, and in production Caddy serves that folder.
- **Whoever makes them is one file.** Everything that is particular to ElevenLabs is in `tools/sound/elevenlabs.ts`: two functions. Another one only has to offer the same two.
- **The end of a recording is over its beginning.** The player starts each turn before the last one ends, so any file can go on for ever, although it never joins its own end. What has a beat is cut so that the next turn comes in on it: `round`, in `tools/sound/orders.ts`.
- **The key is in `.env`**, only on the computer of who asks. The site never talks to those models.

## Consequences

- The whole list is ninety takes and twenty-three minutes. Asked for once it is a seventh of a month of the Creator plan; to choose among several is what costs
- Nobody downloads a recording until they press the loudspeaker, and then only the ones of where they are
- **Whoever clones the repository hears the drawings and not the recordings.** It is the price of the licence
- Two ways of making each sound have to be looked after. If the recordings are good, the drawings can go

## Alternatives

**Free libraries**, such as Freesound with CC0: they can be in the repository. They are still a good way out for one sound that no model gets right: a file in the same folder is enough. **Stable Audio 3**, whose small models can be used on one's own computer: free, and it needs its own Python and several gigabytes. **To ask for them live:** slow, expensive and with a key on the server.
