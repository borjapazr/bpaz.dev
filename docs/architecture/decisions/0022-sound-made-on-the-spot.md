# 0022. The sound of the map is made on the spot

**Status:** Accepted, and under it [0023](0023-recordings-over-the-sound-made-on-the-spot.md) · **Date:** 27 December 2026 · **Changed on 28 December:** it is no longer quiet at first (`SND-02`)

## Context

The map has to sound (`SND-01`), quiet at first (`SND-02`) and with a licence that nobody has to look for (`SND-03`). The idea was a month of ElevenLabs. There is no account yet, and an ambience for each area is several megabytes of files that a visitor has to download to hear the sea.

## Decision

Every sound is made by the browser while it is heard, with Web Audio. `world/sound` has twelve voices: sea, wind, rain, gulls, birds, crickets, the fountain, the band of the fiesta, LP45 through its walls, fire, cowbells and the foghorn. They are noise and pitches, carved. The tune of the band is ours.

What is heard from each place is a pure function, `world/domain/soundscape.ts`, with tests: distance, side, hour, weather and festival. Coming closer with the zoom is coming closer with the ear.

It starts off, always. The code travels when somebody presses the button, and weighs less than one icon.

## Consequences

- No files, no licences and no player. The sea never repeats
- It follows the map: with fog the horn of the lighthouse sounds, and when the rain stops the birds are back
- **It is a drawing of the sound and not a recording.** Whoever expects a real seagull will notice
- It was tuned by looking at spectrograms, by somebody who cannot hear. Borja has the last word

## Alternatives

**ElevenLabs:** better for what has a throat, such as gulls, people and Copita. Each voice can be changed for a recording without touching the rest: a voice only has to give its sound to `out`. **Libraries of free sounds:** good ones, and each with its licence to check and its file to download.
