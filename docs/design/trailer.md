# Trailer

A film of one minute, with sound: [`docs/media/trailer.mp4`](../media/trailer.mp4). Filmed on the site itself and edited with [Bloodshot](https://github.com/anomalyco/bloodshot), the film studio in code by Anomaly, the makers of OpenCode. [B] Requirement `PRJ-03`.

The README shows a preview of 14 seconds without sound, because GitHub does not play the videos that are kept in a repository.

## What it is for

- The post that presents the site, and whoever arrives at the repository.
- Finding what the eye does not. The test of flashes found two things that were wrong on the site, and both are fixed there: see [what it taught us](#what-it-taught-us).

## The script

Everything falls on a grid of 120 beats a minute: a beat is half a second, a bar is two seconds, and every cut is on a beat. The words are the ones of the site.

| Time | Shot                                                                                                                      | Words                       | Music                                                  |
| ---- | ------------------------------------------------------------------------------------------------------------------------- | --------------------------- | ------------------------------------------------------ |
| 0.0  | The home page draws itself. The light looks for something, and somebody presses the button. Five agents build the country |                             | A harp and a pencil. It grows with each piece          |
| 12.0 | The lighthouse lights up, in the same take                                                                                |                             | A breath, and then everybody                           |
| 13.5 | The lighthouse at sunset                                                                                                  | Galicia en miniatura.       | The tune                                               |
| 17.5 | The square of Santiago                                                                                                    |                             |                                                        |
| 20.0 | Borja says hello, and Copita passes                                                                                       | La tierra cuenta quién soy. |                                                        |
| 23.0 | The cows, in autumn                                                                                                       |                             |                                                        |
| 25.5 | Three letters of the name fall                                                                                            |                             | They fall                                              |
| 28.5 | The tail of a whale                                                                                                       | El mar, lo que escribo.     | The drum rests, the sea comes                          |
| 32.0 | Somebody asks Jen what he did at Plexus                                                                                   |                             | Only the harp. The keys, and three notes for an answer |
| 37.0 | The night falls on the whole country                                                                                      |                             | It goes up                                             |
| 40.0 | LP45 builds itself                                                                                                        | Y lo que se me ocurre.      | The tune again, higher and with everybody              |
| 43.0 | The fiesta                                                                                                                |                             |                                                        |
| 45.5 | The tractor reaches 88                                                                                                    |                             | Fire                                                   |
| 49.0 | Four bikes in front of the sun                                                                                            |                             | The bell of a bike                                     |
| 54.0 | The whole country at night                                                                                                | bpaz.dev. Entra en mi mundo | An open chord, and the sea                             |

## How it is made

`mise run film` does the four steps. They are in [`tools/film`](../../tools/film), and what they leave is in `art/build/film`, out of Git.

1. **[`shoot.ts`](../../tools/film/shoot.ts) films the site**, frame by frame, with the script of [`shots.ts`](../../tools/film/shots.ts). The page has a clock, a date and a chance that are ours, so the same script always gives the same film, on a fast computer and on a slow one. The site does not know that it is on a set: the first shot is one take of the real page, with a real pointer. `--proof` takes three small pictures of each shot, to find the camera in seconds.
2. **[`score.py`](../../tools/film/score.py) plays the music.** It is a muiñeira, in 6/8, with a tune of our own: harp, flute, pandeireta, bass and drum, all of them numbers. There is no licence to clear. Python and numpy come from Blender.
3. **[`edit.ts`](../../tools/film/edit.ts) edits with Bloodshot**: it writes a project with the shots, the words letter by letter, the yellow line of the menu under them, a bit of contrast and the score, asks how loud it is, and renders. Anybody can open `trailer.json` and change it by hand.
4. **[`publish.ts`](../../tools/film/publish.ts)** makes the copy of the repository, 18 MB at 1080p, and the preview.

Bloodshot is built from source, once, outside of the repository: `git clone`, `./scripts/bloodshot setup` as its [guide](https://github.com/anomalyco/bloodshot/blob/main/docs/setup.md) says, and its folder in `BLOODSHOT`. Version 0.1.1 is the one that works with these scripts. Titles and colour need it built: the binary that can be downloaded only cuts and exports.

## Before it goes out

- [x] No flash that WCAG 2.3.1 forbids: `bloodshot qa` finds none. It warns of small patches, such as the lights of the fiesta, far below the limit.
- [x] −16 LUFS, and never above −1 dBTP. The test of sound complains about one thing, that the noise drops at 11.8 seconds. It is the breath before the light, and it is on purpose.
- [x] No fact that the site does not say.
- [x] Nobody and nowhere that waits for consent. The set closes the door to the layers that are only on one computer.
- [x] No logo in the foreground. The signs of the companies are seen from far, as on the map.
- [ ] Borja listens to it with headphones.

## What it taught us

- The end of the entrance went back too fast, and the white walls of the coast were flashes. Now it takes a second more, on the site too.
- The flames of the tractor trembled too fast. Now they burn slower.
- A page can be photographed before it is painted. Chrome has to be told to finish: `--run-all-compositor-stages-before-draw`.

## Later

A vertical one of 20 seconds, for phones, with the same shots. `shots.ts` has them, and only the cameras change.
