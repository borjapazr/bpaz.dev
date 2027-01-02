# Trailer

A film of sixty-eight seconds, filmed on the site itself and edited with [Bloodshot](https://github.com/anomalyco/bloodshot), the film studio in code by Anomaly, the makers of OpenCode. [B] Requirement `PRJ-03`. There is another one for phones, of sixty seconds, with 720 by 1280 dots: it goes over the network of a phone.

It has its own section on the home page and on the page about how the site is made. Its files are in [`apps/web/public/trailer`](../../apps/web/public/trailer), next to their pictures and to their captions. Nothing of it is downloaded until somebody presses.

Each film is there twice. In **AV1** it weighs less than half and looks the same, and it is the one that almost everybody sees; the other one, in H.264, is for whoever cannot play it. The browser chooses.

The README shows a preview without sound, because GitHub does not play the videos that are kept in a repository.

## What it is for

- The post that presents the site, and whoever arrives at the repository.
- Finding what the eye does not. The test of flashes found two things that were wrong on the site, and both are fixed there: see [what it taught us](#what-it-taught-us).

## The script

It is made like the trailers of the big games: a silence, a blow, and then a cut on every beat, with nobody who explains anything. Everything falls on a grid of 120 beats a minute: a beat is half a second and a bar is two. The words are the ones of the site.

| Time | What happens                                                                                                                                           | Words                                         | Music                                                  |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------- | ------------------------------------------------------ |
| 0    | A pencil draws the home page, somebody presses the button, five agents build the country and the light of the lighthouse goes over all of it. One take |                                               | Far away                                               |
| 10   | The sea, a speedboat, a whale, the bridge, two of them on a motorbike, Borja who says hello. The cathedral, the tower and where he works               | Galicia en miniatura. El mar, lo que escribo. | Everybody at once                                      |
| 24   | The village, who welds, the name that falls, Copita, two brothers and a ball                                                                           | La tierra cuenta quién soy.                   | The same                                               |
| 32   | Somebody asks Jen who Borja is, and a yellow pen goes over what matters                                                                                |                                               | Under the words: it is the only time that it goes down |
| 38   | The night: LP45, the fiesta, Christmas in Vigo, two swords, four bikes and a farewell                                                                  | Y lo que se me ocurre.                        | It comes back, and does not let go                     |
| 50   | What nobody announces                                                                                                                                  |                                               | The chorus                                             |
| 58   | Borja waves, and the camera goes up without a cut until the whole country is seen, with its lights on                                                  | bpaz.dev. Entra en mi mundo                   | The chorus again, and it ends when the piece ends      |

What was filmed is in `takes`, and which of it is seen, in which order and for how long, in `cut`: both are in `shots.ts`. It was a minute and a half, and it was too long. Then it had two cuts to black and one from night to day, and they looked like mistakes too: now the beginning and the end are one take each.

## From nothing to the trailer

Each step does the two films, the wide one and the one for phones, and leaves what it makes in `art/build/film`, out of Git.

| Step | Run                      | What it does                                                                        | It needs                                         | Takes     |
| ---- | ------------------------ | ----------------------------------------------------------------------------------- | ------------------------------------------------ | --------- |
| 1    | `mise run film:proof`    | Four small pictures of each shot, to see where the camera is                        | `pnpm dev` in another terminal                   | 20 min    |
| 2    | `mise run film:shoot`    | Films every shot, frame by frame                                                    | The same, and nothing else heavy on the computer | Two hours |
| 3    | `mise run film:sound`    | The whole sound of each film in one file: its music, and what is heard in its shots |                                                  | 10 s      |
| 4    | `mise run film:edit`     | The shots, the words and the sound together. It leaves a master of each film        | Bloodshot                                        | 90 s      |
| 5    | `mise run film:check`    | Looks for forbidden flashes and odd frames, and says how loud it is                 | Bloodshot                                        | 30 s      |
| 6    | **Look at both of them** | Whole, with headphones                                                              | Somebody                                         |           |
| 7    | `mise run film:publish`  | The copies of the repository, the preview and the pictures of the README            | The two masters                                  | Minutes   |

`mise run film` does from the second to the fifth, one after another. **Publishing is always apart**: each time it adds 46 MB to the history for ever, so it is only for the one that is good.

All of it needs `ffmpeg`, and **Bloodshot is built from source**, once, outside of the repository: `git clone`, `./scripts/bloodshot setup` as its [guide](https://github.com/anomalyco/bloodshot/blob/main/docs/setup.md) says, and its folder in the variable `BLOODSHOT`, as [`.env.example`](../../.env.example) says. Version 0.1.1 is the one that works with these scripts. Titles and colour need it built: the binary that can be downloaded only cuts and exports. Without it, `film:edit` stops before it writes anything.

### Only a part of it

| To change                           | Run                                                                                                                                                                                                  |
| ----------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| One shot                            | `node tools/film/shoot.ts [--tall] <its name>`, and from the third step on                                                                                                                           |
| The order, or how long each one     | `cut`, in [`shots.ts`](../../tools/film/shots.ts), and from the third step on. `node tools/film/marks.ts` says at which second each begins                                                           |
| The words                           | [`words.ts`](../../tools/film/words.ts), in the three languages, and from the fourth. How big they are is in `edit.ts`                                                                               |
| The captions                        | `mise run film:captions`. No film is made again                                                                                                                                                      |
| What is heard in a shot             | [`effects.ts`](../../tools/film/effects.ts), and from the third                                                                                                                                      |
| Only the sound of what is published | `film:sound`, and [`change-music.ts`](../../tools/film/change-music.ts): the picture of the four films stays as it is, bit by bit. With `--to <folder>` they are left there, to listen to them first |
| Only the pictures of the README     | `node tools/film/publish.ts --pictures`                                                                                                                                                              |

## How each step works

1. **[`shoot.ts`](../../tools/film/shoot.ts) films the site** with the script of [`shots.ts`](../../tools/film/shots.ts). The page has a clock, a date and a chance that are ours, so the same script always gives the same film, on a fast computer and on a slow one. On the map there is an operator: a camera with its lens, its weight and its pulse, that goes wherever it wants, follows who moves and turns so fast that nothing is seen. The shutter is open for half of each frame, and what moves meanwhile is blurred: each frame is twelve pictures. `--part 1/2` films half of them, for two of these at the same time on a computer with room for both.
2. **[`edit.ts`](../../tools/film/edit.ts) edits with Bloodshot**: it writes a project with the shots, the words, the phones, a bit of contrast and of grain, and renders. Anybody can open `trailer.json` and change it by hand, and with `--project` that is all that it writes. The sound goes in as it comes.
3. **[`check.sh`](../../tools/film/check.sh)** looks for what nobody can see by looking.
4. **[`publish.ts`](../../tools/film/publish.ts)** makes what the website plays. With `--tall`, only the one for phones.

`--tall` in all of them is for the film of phones: fewer shots, and the same camera in a tall frame.

## The music

It has to have the drive of the trailers of the big games, and it cannot be the song of any of them: those songs have an owner, and one minute of them costs more than everything else here. What can be asked for is a piece of our own with that energy.

The one that is heard is [`fiesta`](../../art/music/fiesta.mp3), Celtic punk with a gaita and a tin whistle that carry the tune, guitars and people who shout. It names no artist and no song, and its tune is its own. Borja chose it among three short ones, [`fiesta-seed`](../../art/music/fiesta-seed.mp3), and asked for it again with more under it. [B]

**It is played whole by its band.** The first time a model played twenty-two seconds, a program put the bass that was missing, and another one cut it by bars and repeated it until it took a minute. It was in tune, on the beat and a bit of a machine. [`music.ts`](../../tools/film/music.ts) asks for sixty-six seconds that take after those twenty-two, part by part: an introduction far away in a village street, a verse where the whole band comes in, a quiet stretch with only bass and hand claps, a build, a chorus and a finale with one last blow. [`piece.ts`](../../tools/film/piece.ts) says where each one is.

**The band plays its bass straight, and Borja missed the first one, that never stood still.** [B] [`add-bass.py`](../../tools/film/add-bass.py) plays another under the band: it gallops in the verse, jumps an octave in the chorus and climbs before it. It knows the chords, the beat and the tuning of the piece, all of it measured in the file. The band is real and this one has company, so it is not the music of a video game any more.

**It goes on the film by whole bars, in six stretches.** [`arrange-music.ts`](../../tools/film/arrange-music.ts) puts it so that the chorus falls on the first cut: until then it comes nearer and nearer, as somebody who walks towards the fiesta. It goes under the words while somebody reads what Jen says, a roll of the drum brings the night, and the finale is for what nobody announces and for the end. From the first cut to there the band is a decibel and a half further away: without that, what had to be the biggest was as loud as all the rest. It never stops for anything else: a silence that is not for something looks like a mistake. The seams last 14 milliseconds.

**What is out of tune cannot be fixed afterwards, but it can be measured.** The first bagpipe was twenty cents away in the chorus. Asked only to be in tune, another one held a single note for a minute, and that is in tune too. [`measure-music.py`](../../tools/film/measure-music.py) does it. Numbers throw away what is bad. What is good, only an ear can say.

To ask for another one, `node tools/film/music.ts --plan` says what it would ask for and what it costs. It needs the same key as [the sounds of the map](../architecture/decisions/0023-recordings-over-the-sound-made-on-the-spot.md).

## What is heard in the shots

A trailer with only music is a music video. So there is a foghorn when the lamp is lit, a slab that falls with the first cut, a whale that breathes, somebody who welds, a goal, a firework and two swords: [`effects.ts`](../../tools/film/effects.ts) says which ones. **They are few, and always under the music.** They are the same recordings that the map plays. The beginning has none: only the band, far away.

**Each one is tied to the name of its shot**, and not to a second of the film. If a shot moves, is shorter or is not in the film for phones, its sound goes with it.

[`mix-sound.ts`](../../tools/film/mix-sound.ts) puts them in. It measures how loud the music is in that moment and leaves each one so many decibels under it, and then it leaves the whole at −15 LUFS and under −2 dBTP: compressing it puts some back, and after that there has to be one left. What comes out is **one file for each film**, and both who edits and who changes the sound of what is published put it on as it is. Before, each of them measured it on its own.

Being under the music is not the same as not being heard. What counts is the part of the sound where the band has nothing: a blow is heard with very little, and the sea, that is a bit of everything, was not there at all until it was louder.

## The captions

The big words are in Spanish in the picture. Who reads in Galician or in English has them in the captions. **They are off until somebody asks for them**, in the three languages, with the button of the player. They also say what is heard, if it matters, and what the music does. [`captions.ts`](../../tools/film/captions.ts) writes them from the same lists as the film, so they cannot say something else: `mise run film:captions`.

**One thing at a time.** The words and the blows are when they are. A note about the music waits for the first gap, and if there is none it is not said. What translates the big words goes at the top of the picture: at the bottom it was on top of them.

## Before it goes out

- [x] No flash that WCAG 2.3.1 forbids: `bloodshot qa` finds none, in the wide film and in the tall one.
- [x] Its music.
- [x] Borja has listened to the three, and chose this one. [B]
- [x] And to what is heard in the shots: he likes it all, except for a pencil at the beginning, and it is out. [B]
- [ ] He listens to the piece played whole, with headphones.
- [x] −15 LUFS, and never above −1 dBTP.
- [x] No fact that the site does not say.
- [x] Nobody and nowhere that waits for consent. The set closes the door to the layers that are only on one computer.
- [x] No logo in the foreground. The signs of the companies are seen from far, as on the map.

## What it taught us

- The end of the entrance went back too fast, and the white walls of the coast were flashes. Now it takes a second more, on the site too.
- The flames of the tractor trembled too fast. Now they burn slower.
- **What goes on in the background is in the film too.** In the one for phones the speedboat went through the Nautilus, and nobody had looked: the wide film was right, and it was another take. The fault was of the map, where the two of them did not know about each other. Each film is looked at whole, and not only the first one.
- A light that goes past the camera fills the picture and goes out at once: a flash that nobody drew. The tractor now disappears some metres before the camera, and it is better cinema too.
- **A take with another shape is stretched, and nobody says so.** The chat of the film for phones was filmed as tall as a phone and shown as tall as the film: its letters were flat for two versions, and the checks looked for flashes. `edit.ts` asks each take for its size now.
- A page can be photographed before it is painted. Chrome has to be told to finish: `--run-all-compositor-stages-before-draw`.
- **A camera at the height of a knee finds what a view never shows.** A car that went over somebody on the road, and others that turned through the wall of the hillfort. Both are fixed on the site.
- **A page needs one take, and not three shots.** The opening was cut from the home page three times, each from a different place, and the words were left in halves. Now the camera starts on the name and never stops: what is on the screen is always whole.
- **What the browser moves by itself does not know that there is a film.** The way from a page to the next one is of the browser. While the pieces of the map arrive, it has to be held too, or it is over before the next frame.
