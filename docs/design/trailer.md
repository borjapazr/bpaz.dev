# Trailer

A short film of the world, made with [Bloodshot](https://github.com/anomalyco/bloodshot), the code-first film studio by Anomaly, the makers of OpenCode. [B] Requirement `PRJ-03`.

**There is a first one:** [`docs/media/trailer.mp4`](../media/trailer.mp4), 37 seconds, 720p, with sound. It is a cut of the proof made on sketch v18, which lasts 42 seconds and weighs 39 MB. It still shows the first LP45 and the first Inditex sign, and shots that wait for consent are not in it. The README shows a preview without sound, because GitHub does not play videos kept in the repository.

## What it is for

- The share image and video of bpaz.dev, and the post that presents the site.
- Trying cameras and rhythm before building them.

## Script of the proof

Everything falls on a 120 BPM grid: every cut is on a beat.

| Time | Shot                                                                       | Text                         |
| ---- | -------------------------------------------------------------------------- | ---------------------------- |
| 0.0  | The drawing spreads from the lighthouse                                    | Todo empieza por curiosidad. |
| 3.5  | Five agents build Galicia. The lighthouse lights up at 9.0, with the music |                              |
| 10.5 | The cathedral at sunset                                                    |                              |
| 13.5 | Rande bridge                                                               |                              |
| 21.0 | Plexus                                                                     | Lo que hago.                 |
| 23.0 | Inditex, with the letters behind                                           |                              |
| 25.5 | The fiesta                                                                 | Y lo que se me ocurre.       |
| 28.5 | LP45 builds itself                                                         |                              |
| 31.5 | Mr. Mars waves                                                             |                              |
| 33.5 | The bikes cross the moon                                                   |                              |
| 37.0 | The whole country, and the light goes round                                | bpaz.dev. Entra en mi mundo  |

## How the proof was made

1. **Shots** come from the sketch itself, frame by frame, with a fixed time step. The same script always gives the same pixels.
2. **Music and sound are ours**, synthesised by a script: sea, chords, a soft pulse and the light of the lighthouse. No licence to clear.
3. **Bloodshot edits**: a JSON project with cuts, markers and sound, that anyone can change by hand.
4. **Bloodshot checks**: loudness at −16 LUFS and the flash safety test of WCAG 2.3.1. That test found that the camera passed too fast near the coast in the entrance of the site. It is fixed there too.

## What we learnt about the tool

Version 0.1.1, 26 December 2026.

| Works with the standalone binary                                          | Needs a build from source                                                                |
| ------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| Cuts, sound, fades, H.264 export, loudness, flash check, frame inspection | Titles, colour, grain and any effect: the Metal renderer is not in the standalone binary |
|                                                                           | 3D scenes, path tracing and simulation: films are programs written in Blood              |

- It is days old and warns that everything will change before 1.0. **Pin the version.**
- In the proof, titles were burnt into the shots beforehand.
- The binary was installed in a temporary folder. Nothing was left on the system.

## The real trailer

After the Blender style test. It should be path traced: that is the point of using Bloodshot.

1. Build Bloodshot from source, with its pinned toolchain, in its own folder.
2. Import the GLB files of the world. It reads glTF.
3. Keep the script and the beat grid of the proof.
4. Three hero shots path traced: lighthouse at dusk, the cathedral and the fiesta. The rest, captured from the site.
5. Titles and colour inside Bloodshot.
6. Versions: 40 s horizontal, 20 s vertical, and a 6 s loop with no sound.

**Accepted when** it passes the flash and loudness checks, no invented fact appears, everybody who appears agrees, and logos are cleared or removed.
