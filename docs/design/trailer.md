# Trailer

A film of a minute and a half, filmed on the site itself and edited with [Bloodshot](https://github.com/anomalyco/bloodshot), the film studio in code by Anomaly, the makers of OpenCode. [B] Requirement `PRJ-03`. There is another one for phones, of 58 seconds.

It has its own section on the home page and on the page about how the site is made. Its files are in [`apps/web/public/trailer`](../../apps/web/public/trailer), next to their pictures and to the captions of the music. Nothing of it is downloaded until somebody presses.

The README shows a preview without sound, because GitHub does not play the videos that are kept in a repository.

## What it is for

- The post that presents the site, and whoever arrives at the repository.
- Finding what the eye does not. The test of flashes found two things that were wrong on the site, and both are fixed there: see [what it taught us](#what-it-taught-us).

## The script

It is made like the trailers of the big games: a silence, a blow, and then a cut on every beat, with nobody who explains anything. Everything falls on a grid of 120 beats a minute: a beat is half a second and a bar is two. The words are the ones of the site.

| Time | What happens                                                                                                                                                         | Words                                         | Music                    |
| ---- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------- | ------------------------ |
| 0.0  | A pencil draws the home page. Its light looks for something, somebody presses the button and five agents build the country. One take of ten seconds                  |                                               | One guitar, and a breath |
| 10.5 | The sea at the height of a wave: the lighthouse, a speedboat that flies with an empanada, buoys, a whale, surfers. Then roads and stone                              | Galicia en miniatura. El mar, lo que escribo. | Everybody at once        |
| 30.5 | The village: its houses, Borja who says hello, the hairdresser's, who welds. The name falls, Copita runs, two brothers play football. Cows, grelos, Mars and a toast | La tierra cuenta quién soy.                   | A groove, and hands      |
| 50.5 | Three phones on a blueprint. Somebody asks Jen what he did at Plexus                                                                                                 |                                               | Almost nothing           |
| 56.0 | The night falls. LP45, the fiesta, bonfires, Christmas, two swords. Four bikes take off over the cows, cross the full moon behind a magpie, and somebody goes home   | Y lo que se me ocurre.                        | It grows in the dark     |
| 70.5 | What nobody announces: an hórreo that walks and shoots corn, a stone that runs, an octopus, a crane, the Dinoseto and a tractor at 88                                |                                               | Everybody, twice as many |
| 84.5 | The whole country at night. And Borja, who waves                                                                                                                     | bpaz.dev. Entra en mi mundo                   | A chord that rings       |

`node tools/film/marks.ts` says at which second each of the shots begins.

## How it is made

`mise run film` does the first two steps. They are in [`tools/film`](../../tools/film), and what they leave is in `art/build/film`, out of Git.

1. **[`shoot.ts`](../../tools/film/shoot.ts) films the site**, frame by frame, with the script of [`shots.ts`](../../tools/film/shots.ts). The page has a clock, a date and a chance that are ours, so the same script always gives the same film, on a fast computer and on a slow one. On the map there is an operator: a camera with its lens, its weight and its pulse, that goes wherever it wants, follows who moves and turns so fast that nothing is seen. The shutter is open for half of each frame, and what moves meanwhile is blurred: each frame is twelve pictures. `--proof` takes four small pictures of each shot, to find the camera in seconds, and `--part 1/2` films half of them, for two of these at once.
2. **[`edit.ts`](../../tools/film/edit.ts) edits with Bloodshot**: it writes a project with the shots, the words, the phones, a bit of contrast and of grain, and renders. Anybody can open `trailer.json` and change it by hand. `--music <file>` puts the music in, as loud as what plays on the web.
3. **[`publish.ts`](../../tools/film/publish.ts)** makes the copies of the repository, the preview and the pictures of the README. Each copy of a film stays for ever in the history, so it is only for the one that is good.

`--tall` in all of them is for the film of phones: fewer shots, and the same camera in a tall frame.

Bloodshot is built from source, once, outside of the repository: `git clone`, `./scripts/bloodshot setup` as its [guide](https://github.com/anomalyco/bloodshot/blob/main/docs/setup.md) says, and its folder in `BLOODSHOT`. Version 0.1.1 is the one that works with these scripts. Titles and colour need it built: the binary that can be downloaded only cuts and exports.

## The music

It has to have the drive of the trailers of the big games, and it cannot be the song of any of them: those songs have an owner, and one minute of them costs more than everything else here. What can be asked for is a piece of our own with that energy.

[`music.ts`](../../tools/film/music.ts) has it written, stretch by stretch, with the length that each one has in the film, and three ways of being it: `road`, with guitars and a lot of sun; `night`, with slap bass and synthesizers; and `pipes`, the first one with a bagpipe. It names no artist and no song.

**A model plays what it is asked for, but the band comes in when it wants.** The blow of the film is at 10.5 seconds, and in the takes it came at 13, at 14 or at 15. Asking again does not fix it. [`fit-music.ts`](../../tools/film/fit-music.ts) does: everything is at 120 beats a minute, so it finds the first blow, cuts the piece by its bars and puts each one where the picture needs it. The first blow is on the first cut, the music is heard from behind a wall while the phones talk, there is a bar to breathe before the last part, and it rings at the end. The seams last 18 milliseconds.

```sh
node tools/film/music.ts --plan          # what would be asked for, and what it costs: 23 cents each
node tools/film/music.ts road night pipes
node tools/film/fit-music.ts art/build/film/music/night-1.mp3
node tools/film/edit.ts --music art/build/film/music/night-1-fitted.wav
```

It needs the same key as [the sounds of the map](../architecture/decisions/0023-recordings-over-the-sound-made-on-the-spot.md).

## Before it goes out

- [x] No flash that WCAG 2.3.1 forbids: `bloodshot qa` finds none, in the wide film and in the tall one.
- [x] Its music.
- [ ] Borja listens to it with headphones, and says whether he prefers another of the three.
- [x] −15 LUFS, and never above −1 dBTP.
- [x] No fact that the site does not say.
- [x] Nobody and nowhere that waits for consent. The set closes the door to the layers that are only on one computer.
- [x] No logo in the foreground. The signs of the companies are seen from far, as on the map.

## What it taught us

- The end of the entrance went back too fast, and the white walls of the coast were flashes. Now it takes a second more, on the site too.
- The flames of the tractor trembled too fast. Now they burn slower.
- A light that goes past the camera fills the picture and goes out at once: a flash that nobody drew. The tractor now disappears some metres before the camera, and it is better cinema too.
- A page can be photographed before it is painted. Chrome has to be told to finish: `--run-all-compositor-stages-before-draw`.
- **A camera at the height of a knee finds what a view never shows.** A car that went over somebody on the road, and others that turned through the wall of the hillfort. Both are fixed on the site.
- **A page needs one take, and not three shots.** The opening was cut from the home page three times, each from a different place, and the words were left in halves. Now the camera starts on the name and never stops: what is on the screen is always whole.
- **What the browser moves by itself does not know that there is a film.** The way from a page to the next one is of the browser. While the pieces of the map arrive, it has to be held too, or it is over before the next frame.
