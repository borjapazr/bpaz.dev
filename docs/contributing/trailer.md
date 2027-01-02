# Working on the trailer

From nothing to the two films, and how only a part of one is changed. What it tells, its music and why is in [Trailer](../design/trailer.md). Each version stays for ever in the history, so it is made once and at the end.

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

**For another piece of music**, `node tools/film/music.ts --plan` says what it would ask for and what it costs. It needs the same key as [the sounds of the map](../architecture/decisions/0023-recordings-over-the-sound-made-on-the-spot.md).

## How each step works

1. **[`shoot.ts`](../../tools/film/shoot.ts) films the site** with the script of [`shots.ts`](../../tools/film/shots.ts). The page has a clock, a date and a chance that are ours, so the same script always gives the same film, on a fast computer and on a slow one. On the map there is an operator: a camera with its lens, its weight and its pulse, that goes wherever it wants, follows who moves and turns so fast that nothing is seen. The shutter is open for half of each frame, and what moves meanwhile is blurred: each frame is twelve pictures. `--part 1/2` films half of them, for two of these at the same time on a computer with room for both.
2. **[`edit.ts`](../../tools/film/edit.ts) edits with Bloodshot**: it writes a project with the shots, the words, the phones, a bit of contrast and of grain, and renders. Anybody can open `trailer.json` and change it by hand, and with `--project` that is all that it writes. The sound goes in as it comes.
3. **[`check.sh`](../../tools/film/check.sh)** looks for what nobody can see by looking.
4. **[`publish.ts`](../../tools/film/publish.ts)** makes what the website plays. With `--tall`, only the one for phones.

`--tall` in all of them is for the film of phones: fewer shots, and the same camera in a tall frame.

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
