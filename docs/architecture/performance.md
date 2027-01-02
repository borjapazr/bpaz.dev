# Performance

Performance is the first requirement. [B] The site has to run on almost any modern computer and be usable on a slow network.

## Budgets

| What                           | Limit                  | Today                                                                                                                                                          | Checked by                                      |
| ------------------------------ | ---------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------- |
| What it takes to read any page | 300 KB                 | 290 KB the longest article: HTML, styles, code and letters                                                                                                     | `apps/web/build/check-pages.ts`, in every build |
| World, to start moving         | 0.8 MB                 | 0.66 MB. It was 1.4                                                                                                                                            | `world/layers.test.ts`                          |
| World, open and complete       | 3.1 MB                 | 3.0 MB. It was 5.6                                                                                                                                             | `world/layers.test.ts`                          |
| World, all of it from near     | 5.75 MB                | 5.7 MB, for who goes everywhere                                                                                                                                | `world/layers.test.ts`                          |
| Reading runs any 3D            | Never                  | Never. Its files come [ahead](#before-anybody-asks), behind everything else                                                                                    | `e2e/journeys.spec.ts`                          |
| Frame in the world             | 16 ms, laptop          | 60 fps, worst frame 17 ms, on an Apple M5                                                                                                                      | By hand: CI has no graphics card                |
| Frame in the world             | 33 ms, phone           | Fluid on an iPhone 14 Pro, in Safari and in Chrome [B]. It draws sixty times a second when somebody moves it, thirty when nobody does and twenty after a while | By hand, on a real one                          |
| First paint, local server      | 0.1 s after connecting | 60 to 80 ms                                                                                                                                                    | By hand                                         |

Measured on 31 December 2026. **Still to be tried:** a laptop with integrated graphics and a real Android.

## Loading by layers

[B] Each stage is useful by itself and the next one never blocks it.

| Stage             | What arrives                                             | Travels      | What you can do           |
| ----------------- | -------------------------------------------------------- | ------------ | ------------------------- |
| 1. Page           | HTML with all its text, styles                           | 12 KB        | Read                      |
| 2. Identity       | Letters and code                                         | 265 KB       | Everything on the website |
| 3. Drawing        | The strokes, and then the coloured picture for the light | 435 KB       | Play with the light       |
| 4. World, base    | Ground, rivers, land around and roads. Three.js          | 0.66 MB      | Move around the map       |
| 5. World, by area | Letters, and then town by town, as each one is from afar | 3.0 MB       | See all of it             |
| 6. World, near    | Each town with every window, when somebody gets close    | up to 5.6 MB | Look closely              |

**A page brings its own text and no other.** Each article, in each language, is a file that comes when somebody opens it. What Jen needs to look for something comes when her window opens, and the texts of the places, with the map. For some days all of that was in the code of every page, 350 KB, because one import from `@bpaz/content` brought the whole package: its modules say now that they have no side effects, and the build weighs every page.

**The picture under the light is of the size of the screen.** The whole country comes first, light and enough for a phone. A screen that can show more asks for the pieces where the light stops, from 25 to 130 KB each. See [the design system](../design/system.md#the-picture-under-the-light).

**The drawing is also cut in pieces.** The first sheet goes from the open sea to the cathedral. The one with Vigo and the antenna, 263 KB, only travels when somebody looks that way, and the close-up of a building, from 22 to 76 KB, when a text talks about it. On a phone, behind a page that covers everything, no picture travels at all.

The last three stages only exist on the page of the world. Order, weight and the way each layer arrives are in [`world/layers.ts`](../../apps/web/src/world/layers.ts). A new layer is one more line there.

- **A layer that fails is asked for again, and then leaves a gap in the map.** Never a broken page.
- **On a phone they gather behind the drawing** and are seen all at once, because building and moving at the same time makes it stumble. After ten seconds nobody waits any longer: the map opens with what there is, and the rest lands while they look.
- **While one layer goes to the graphics card, the next two are travelling.**
- **Pieces come down softly from above; the ground never moves.** With reduced motion they just appear.
- **The buoys come right after the last layer**, 23 KB, because they are the articles. A map that stands still has them too.
- **Who moves comes when the map is complete**, some 215 KB: cars, boats, cows, neighbours and Mr. Mars. The budget is 230, with the six fishing boats.
- **A thing with flat faces does not say where each one looks.** The card can find out, with `flatShading`, and then two faces that share a corner share its point too. The six boats went from 274 KB to 74, and the galleon has four times more triangles than before and weighs the same. The ones that do it are the `faceted` of [`optimise.ts`](../../tools/world/src/optimise.ts).
- **What the map hides comes last of all**, some 120 KB between the sea and the night, when there is nothing else on its way. Nothing of it is drawn until it comes.
- **The sound weighs nothing until it can be heard.** Its code travels with the first press on the map. Each recording comes when its place is near enough, some 200 KB in Opus, and all of them together are 9.8 MB; if one does not arrive, the browser makes it with no file.
- **What is only there a week a year travels that week.** Each festival is a file of 3 to 33 KB, and nobody downloads the bonfires in December.
- **The drawing is 2D.** The home page of the sketch needed Three.js. This one draws the strokes on a canvas and uses a picture taken from the same camera, so the front page has no 3D at all.

### Before anybody asks

While somebody reads, the files that the map needs to open come to the cache of the browser: its code and the first layers. They are only brought, and nothing of them runs. See [0028](decisions/0028-the-map-brought-ahead.md).

- **After everything else**: when the page is complete, its pictures are here and nothing has moved for a moment. One after another, and the browser is told that they do not matter.
- **As much as it takes to open**: a phone brings less than a computer.
- **Never from who saves data**, nor on a slow network: if the first file takes too long, there is no second one.

| On 4G, from the page to the map | Before | Now    |
| ------------------------------- | ------ | ------ |
| A phone, until it can be moved  | 3.34 s | 2.24 s |
| A computer, the same            | 1.95 s | 0.80 s |
| A computer, complete            | 4.83 s | 2.07 s |

### What is brought is let go

A sound weighs on the way and thirty times more once it is open. All of them together would be 453 MB. The ones that nobody has heard for twelve seconds are let go, and what is only passed by is not asked for: [`earshot.ts`](../../apps/web/src/world/domain/earshot.ts). Walking over twenty places left 205 MB for ever, and now it is 96 and goes down.

**In a hand, the music of a secret travels when it is pressed**, while the camera flies there. Before, looking at the map from above brought four pieces that nobody had asked for. A sound is only asked for when it is really heard, and not guessed behind the rest.

## With each network

`pnpm measure:networks`, on a phone half as fast as this computer. From the home page, after reading it for four seconds. 31 December 2026.

| Network                                   | The first page | The map is seen           | What travels until then | Sounds, after six places |
| ----------------------------------------- | -------------- | ------------------------- | ----------------------- | ------------------------ |
| Fibre and 5G                              | 1.2 s          | 1.7 s                     | 4.4 MB                  | 2.8 MB                   |
| 4G, good                                  | 1.3 s          | 2.9 s                     | 4.4 MB                  | 2.8 MB                   |
| 4G, bad                                   | 1.6 s          | 8.8 s                     | 4.4 MB                  | 2.8 MB                   |
| 3G                                        | 2.1 s          | 14.2 s. All of it at 21   | 4.4 MB                  | 1.0 MB                   |
| **A train that loses it for six seconds** | 1.7 s          | **10.5 s. It never came** | 4.4 MB                  | 2.8 MB                   |

No sound travels before the map is whole. Each place has between two hundred kilobytes and one megabyte, and the browser keeps them for the next time. The towns that are themselves from afar cost the bad networks almost a second, and the sounds in Opus give back two megabytes on the way.

## What Lighthouse says

On the built site, on this computer, 1 January 2027. A phone is the slow one that Lighthouse pretends to have. With the extensions of a browser it says other things, that are of them: it has to be a clean window.

| Page                                            | On a phone        | On a computer |
| ----------------------------------------------- | ----------------- | ------------- |
| Home, in the three languages                    | 100               | 100           |
| Writing, about, connect, privacy, both articles | 100               | 100           |
| How it is made                                  | 99                | 100           |
| **A place of the map**                          | **99. It was 42** | 100           |
| **The map, the first time that somebody comes** | **65 to 73**      | 100           |

**The map is marked down for its welcome.** The largest text there is the one that asks if it is your first time, and it comes with the map and not before, on purpose: until then it has nothing to say. On this computer that is after a second. On the phone of Lighthouse, that waits for the whole map, after 22 to 32. What is seen meanwhile is the sign with its bar, from the first moment.

Everything else, accessibility, good practices, search and agents, is 100 on all of them. The first text is there at 1.2 seconds on that phone, nothing moves afterwards, and the page is stopped for a tenth of a second at most.

**What it still says, and why it stays.** None of it takes points away. Measured one by one on the home page, as a phone:

| What it says                    | What was tried                                                                                                     | What was done |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------ | ------------- |
| Nine style sheets stop the page | All of them in one: 1.35 s, the same as before, and every page brings the styles of the map                        | They stay     |
| The same                        | Written inside the page: 1.23 s. But each page weighs 9 KB more, they come again as files, and it is an experiment | They stay     |
| Code that is not used, 65 KB    | Nothing yet: what there is in the main file has not been looked at                                                 | It stays      |
| The one that counts the visits  | It is of Cloudflare, and it says for how long it is kept                                                           | It stays      |

**A picture that goes with every page has a name for each version.** The button and the picture of the trailer were asked for again each day. Now they are with the code, in `shared/ui/pictures`, and what the drawing uses says its version in its address, as the map does: all of them are kept for a year. The picture of the trailer comes in two sizes.

**What Lighthouse does not press.** On a phone four times slower than this computer, each press is answered in 56 to 88 milliseconds: the theme, Jen, a question to her, the card, the clock, a place, the map. Up to 200 is taken as good.

**What is pressed early is not lost.** A page can be read before its code arrives: a quarter of a second before on a good 4G, two seconds on a bad one, and four to six on 3G. A link always works, because the browser knows what to do with it. Jen, the theme and the field of the questions did not: whoever pressed them pressed for nothing, what was half written was wiped out, and a question that was sent made the page come again without it. A few lines that travel with the page keep the last thing that was done and do it again as soon as there is somebody to answer: [`early-press.ts`](../../apps/web/src/shared/stage/early-press.ts).

**The text of a place is there from the first moment.** The card came in with a fade, and a browser does not count as painted what begins transparent: on a slow phone the first paragraph was taken as read at 25.8 seconds, and it is at 1.2. It was the page that people share. Now it only fades when it goes from one place to another.

**React draws nothing while somebody moves.** Pointing, reading or getting nearer are none of its business, and while the map is built only the number is drawn again: [0026](decisions/0026-react-doctor-inside-the-linter.md). `pnpm measure:renders` fails when it does.

**Nothing stops the page for more than a few milliseconds while the map arrives.** On a slow phone it was stopped for 0.8 seconds in all, and now it is 0.1: the map went from 79 to 99, and a place from 81 to 98. There were four causes, and none was the one that one would have said:

- **The first drawing waited for the card to learn how to draw.** Asking for a program that is still being compiled stops everything until it is done. Now all of them are asked for at once, they are made aside, and nobody draws before that: `isWarm` in [`opening.ts`](../../apps/web/src/world/scene/opening.ts).
- **Pictures went to the card whole.** The one of the ground stopped the page for a quarter of a second, and the signs of each town, that come when the map is already open, for forty milliseconds in the middle of a drawing: that was the stumble of getting near a town. All of them go before they are seen, the large ones in strips, three in each frame, each one in its turn: [`picture.ts`](../../apps/web/src/world/scene/land/picture.ts).
- **Long sums in one go**: when each corner gets its colour, and when each wall lands. They stop every seven milliseconds to let the page breathe: [`turns.ts`](../../apps/web/src/world/scene/turns.ts).
- **Several heavy things in the same frame.** One in each.

## How the world is drawn

1. **Straight to the screen.** No intermediate buffers and no effects over the whole image. See [0003](decisions/0003-webgl2-without-post-processing.md).
2. **Light per vertex.** With models like these it looks the same and costs a fraction.
3. **One shadow map, drawn once.** The sun only moves when the theme changes.
4. **Night is not more lights.** Windows glow by themselves, and what they light around them is one picture, seen from above: see below.
5. **Everything that does not move is merged** by layer and material. Trees and grass are instances, and each one is drawn with [the faces that it deserves](#each-thing-with-the-faces-that-it-deserves).
6. **The page does not stop while a layer arrives.** Each one goes to the graphics card in its own turn, with its shaders already made. So do the buoys, the crops, the festival and the traffic that come after the last one.
7. **Sharpness gives way, never the map, and only while it helps.** In motion it gives dots away if that makes it faster, and gives them back if it does not. Still, it is always as sharp as it can be: [`sharpness.ts`](../../apps/web/src/world/domain/sharpness.ts).
8. **A machine with no graphics card draws only what changes.** Twice a second while layers arrive, and then only when something moves, with no flights. After each drawing the page has as much time for itself as the drawing took, so it always answers: folding the card there went from 4.3 seconds to 0.1. **One that only had a bad moment goes on moving**, and forgets it after 24 frames on time. A phone that stumbled once, while everybody arrived, was taken for one of the others: nothing that lives on the map moved again. The rules are in [`world/domain/pace.ts`](../../apps/web/src/world/domain/pace.ts). And a key counts though it goes down and up between two of those drawings: [`held-keys.ts`](../../apps/web/src/world/domain/held-keys.ts).
9. **Complete means drawn.** The first picture with every piece and its shadows takes one frame with a graphics card and six seconds without it. The map says that it is complete after that picture, never before.

10. **A phone rests.** With nobody moving the map it draws thirty times a second and not sixty, twenty after a while, and the first touch wakes it up. The sea, the cars and the birds look the same, and the processor goes from 13 to 7 % on an M5. Neither does it follow the screens that ask for a hundred and twenty.
11. **What is shared remembers.** The grain of the stone or the lights of the cars are the same in every visit, and Three.js leaves in each of them a note of every renderer that has used it. Each visit left its whole map behind, with its canvas and its page. [`let-go.ts`](../../apps/web/src/world/scene/let-go.ts) takes the notes away and gives the graphics card back.

12. **A card is not asked for more than it can do.** It takes each drawing at once and does it later, so a slow one seems quick until its queue is full, and then the page waits for all of it. With a mark after each drawing it is known when it has been done, without making anybody wait: with three of them waiting, nothing new is asked for. Without a graphics card, opening the map on a secret took more than a minute, and now it is fourteen seconds: [`backlog.ts`](../../apps/web/src/world/scene/backlog.ts).

13. **It fits in a phone.** What it takes, and what happens when it does not fit, is [below](#what-it-takes-of-a-phone).

| In memory after going in and out | First time | Third time, before | Third time, now |
| -------------------------------- | ---------- | ------------------ | --------------- |
| Graphics contexts                | 2          | 4                  | 2               |
| Shader programs                  | 129        | 389                | 129             |
| Nodes of the page                | 652        | 2,299              | 652             |

The second card is the one of the map, that waits for the next visit. And Chrome remembers the last 128 programs of each card, though they have been deleted.

## What it takes of a phone

iOS draws the whole page in one process and closes it when it takes too much: people have measured it at [some 300 MB](https://andersonmancini.dev/blog/endurance-racing-iphone-gpu-memory) when somebody else needs the room. On the iPhone of Borja half of the map went black, then it stopped, and then it was gone. `pnpm measure:memory` weighs that process in the engine of Safari, and closes it to see if the map comes back.

| Before, 31 December 2026. Now, 2 January 2027 | A phone, before | A phone, now            | A tablet, before | A tablet, now | A computer, before | A computer, now   |
| --------------------------------------------- | --------------- | ----------------------- | ---------------- | ------------- | ------------------ | ----------------- |
| Going down the home page while it is drawn    | 426 MB          | 302 to 323 MB           | 602 MB           | 455 to 485 MB | –                  | 529 to 570 MB     |
| The home page, still                          | –               | 200 MB                  | –                | 314 to 327 MB | –                  | 364 to 372 MB     |
| The map, open and still                       | 921 MB          | 408 MB                  | 897 MB           | 496 to 499 MB | 1,800 MB           | 992 to 1,171 MB   |
| In Santiago, Vigo and Arteixo                 | 930 MB          | 416 to 427 MB           | 942 to 990 MB    | 570 to 613 MB | –                  | 1,007 to 1,118 MB |
| At night, with the lights of the windows      | –               | 374 MB                  | –                | 549 to 567 MB | –                  | 1,144 to 1,229 MB |
| On the home page, after one visit             | –               | 249 MB                  | –                | 389 MB        | –                  | 484 to 555 MB     |
| **And after six**                             | 894, with three | **248 MB**              | –                | **429 MB**    | –                  | **529 to 551 MB** |
| The most, going in and out                    | 2,202 MB        | 624 MB                  | –                | 1,110 MB      | –                  | 1,765 MB          |
| Reading, with no map                          | 163 MB          | 103 MB                  | –                | –             | –                  | –                 |
| When the process is closed                    | Never back      | Back in a second or two | Never back       | The same      | –                  | The same          |
| And then it takes                             | –               | 260 MB                  | –                | 305 MB        | –                  | 371 MB            |

**Always at noon, and the night apart.** The map has the hour of Galicia, and with the hour changes what is open: weighed before dawn, a computer took ninety megabytes more of pictures than after breakfast, and it looked like something that had got worse.

What was taking it, from more to less:

- **Each visit left 320 MB in Safari**, which gives nothing back by itself: [`card-accounts.ts`](../../apps/web/src/shared/stage/card-accounts.ts) writes down everything that is asked of the card and deletes it in the end.
- **And then fifty more, with nothing on them.** A card goes with its canvas, and Safari does not tidy up while something moves on the page. There was a new canvas in each visit, and with eight of them the map took 808 MB. Now it is always the same one, that waits empty and of one dot: [`canvases.ts`](../../apps/web/src/world/ui/canvases.ts).
- **A tablet with the map of a computer.** It was asked how wide it is, and not how much there is to spend. In a hand, towns come when they are near and go when they are left behind, with the pictures and the shadows of a phone. Side by side on an iPad, nobody tells one from the other.
- **189 MB of pictures that were on the card already**, open in JavaScript. They are closed when they are handed over: [`picture.ts`](../../apps/web/src/world/scene/land/picture.ts).
- **The lights of the night, at noon**: half of all the pictures. They stay closed until it gets dark: [`night-lights.ts`](../../apps/web/src/world/scene/materials/night-lights.ts).
- **The signs of a town, with four times more points than a phone can show.** There they are opened at half of their size.
- **The drawing of the pages, under the map**: 80 MB. It rests while nobody sees it.
- **The same drawing, copied in each frame**: whoever went down the home page in its first three seconds had 165 copies of it. Two hidden papers, that are always the same, do what they did: [`draw-lines.ts`](../../apps/web/src/blueprint/draw-lines.ts).
- **Jen, who was drawn again sixty times a second**: 50 MB on every page, and the battery. Now each part of her is a sheet that moves.
- **Corners that carried twenty-five numbers**, when twelve say the same: [`extend-material.ts`](../../apps/web/src/world/scene/materials/extend-material.ts).
- **A paper for the shadows with eight bytes for each dot.** With three it is the same shadow: [`open-scene.ts`](../../apps/web/src/world/scene/open-scene.ts).

**On a phone and on a tablet nobody builds the map in front of the visitor.** It was the visit that took the most, just when there is least room, and it is the first one:

| The first visit on a phone                      | With the entrance | Straight to the square |
| ----------------------------------------------- | ----------------- | ---------------------- |
| Until it can be moved, for who does not skip it | 12 to 14 s        | 1.3 s                  |
| The most that it takes                          | 653 to 696 MB     | 522 MB                 |
| Once it is still                                | 562 to 623 MB     | 470 MB                 |

**What stays for some seconds is not a leak.** Safari keeps what has just been closed, up to a hundred megabytes on a tablet, in case somebody asks for the same. In ten or fifteen seconds it is gone, so that is what `pnpm measure:memory` waits before it says anything. For a time it only waited on the home page, and the map was weighed at five seconds: on a computer it was sometimes 990 MB and sometimes 1,340, of the same map. The most that it ever takes has its own limit, and it is looked at all the time.

**Why the pictures are not [KTX2](https://www.khronos.org/ktx/)**, which the card reads without opening: they would take a quarter of the room there. The ones of the towns are 32 million points that travel in 1.2 MB, 0.3 bits each. KTX2 needs from one to eight, and a program of its own to be read. The map would travel several times more to save a part of the 112 MB that they take of a phone.

**What cannot be asked for has another way.** With no room to cut a picture in strips it goes whole, and with none to make it smaller it stays as it is. Before, the map waited for ever, or a town was missing.

If in spite of all that the phone takes the card away, the map begins again where it was, asking for less: [0029](decisions/0029-a-map-that-begins-again.md). How to add something without spending all this again is in [Working on the map](../contributing/map.md#memory-which-is-what-a-phone-does-not-have).

## Each thing with the faces that it deserves

The map had two million triangles in every picture, and a phone stumbled. Drawing it with a tenth of the dots took exactly the same time, so the dots were not the reason. All of it was geometry, and most of it was smaller than one dot.

- **A town has two versions.** The one from afar has about a third of the triangles, and it is the one that opens the map. The one with every window comes when somebody gets near, one town at a time. On a computer all of them come, once the map is open and nobody is waiting. It is seen from nearer than 57 metres in a hand and 120 on a computer: [`two-versions.ts`](../../apps/web/src/world/scene/land/two-versions.ts).
- **A big picture is opened in another thread.** `createImageBitmap` is done aside in Chrome, and where everything else happens in Safari: the ground, with its twenty-two million points, left the page still for 326 ms just when the map had opened. With [`open-aside.ts`](../../apps/web/src/world/scene/land/open-aside.ts) the longest one is of 65, and while everything arrives Safari loses 136 ms where it lost 697.
- **From afar, a town is made lighter thing by thing.** A tile is a card, a chimney is a box and a letter keeps all its corners: [`lighten.ts`](../../tools/world/src/lighten.ts). For a time all of a town went at once through the same number, and it was in the units of the piece, that travels shrunk: seven centimetres were a metre and a half, and the letters of a company were splinters. Now no point is more than four and a half centimetres out of its place **on the map**, and what is left takes the colour of what there was round it.
- **A tree, a lamp or a bush has two shapes.** The round one is for when it is under thirty dots tall. What is out of the screen is not drawn, and what is thinner than half a dot either. Each one chooses for itself, and the sums are only done when the camera moves: [`levels.ts`](../../apps/web/src/world/domain/levels.ts) has the rule and [`many.ts`](../../apps/web/src/world/scene/land/many.ts) the drawing.
- **Its shadow does not change with it.** The one of the ground is drawn once, with everybody inside.
- **In a hand the ground keeps its small picture**, that has more dots than the screen of a phone anyway.

`tools/world/src/from-afar.ts` makes the versions from afar out of the finished pieces, so nobody has to model anything twice. It never moves a point of a town more than four and a half centimetres, which are two dots from where the change happens.

| One picture, on a phone screen, on an M5 | Triangles before | Now  | Milliseconds before | Now        |
| ---------------------------------------- | ---------------- | ---- | ------------------- | ---------- |
| The whole country                        | 1,993k           | 680k | 12.6                | 5 to 7     |
| Frades, from near                        | 1,407k           | 765k | 9.1                 | 2.1 to 2.6 |

**What a phone pays for is each thing that is asked for, and not each face.** On an iPhone 14 Pro the card had time to spare and its processor did not: some 0.065 milliseconds for each drawing. So what goes together is drawn together:

- **The signs, the posters and the fronts of a town are on one sheet**, and all that is painted with the palette is one mesh: [`one-sheet.ts`](../../tools/world/src/one-sheet.ts). Vigo went from 36 drawings to 15, and to 8 from afar.
- **Everybody with joints is one drawing.** Each part goes on moving as before, and only says where it is: [`company.ts`](../../apps/web/src/world/scene/life/company.ts).
- **What has the same program goes together**: [`drawing-order.ts`](../../apps/web/src/world/scene/drawing-order.ts). And nothing is asked for what has no copies on the screen, or for who is too far to be a dot.

| From the square, on a phone | Before | Now |
| --------------------------- | ------ | --- |
| Drawings in each picture    | 169    | 131 |
| Orders to the card          | 1,430  | 847 |
| Changes of program          | 147    | 67  |

`pnpm measure`, on 31 December 2026. All of them at sixty drawings a second on an M5, turning round the place:

| One picture       | Orders, on a phone | Triangles | Orders, on a computer | Triangles |
| ----------------- | ------------------ | --------- | --------------------- | --------- |
| The whole country | 108                | 680k      | 216                   | 1,178k    |
| Frades            | 116                | 765k      | 181                   | 1,221k    |
| Santiago          | 126                | 657k      | 154                   | 787k      |
| Vigo              | 102                | 563k      | 144                   | 777k      |
| Arteixo           | 82                 | 522k      | 90                    | 525k      |
| The fiesta        | 115                | 691k      | 172                   | 1,143k    |

**It was looked at twice from each place, before and after, one picture over the other.** If somebody can tell them apart, the rule is wrong, and not their eyes. While `pnpm dev` is running, `filmSet.drawn()` in the console says who is on the screen and with how many triangles.

## Light that costs nothing

Blender works out, once, how much sky each point of the map sees. The website only multiplies by that number: `scene/materials/baked-light.ts`. It is what makes houses touch the ground, and a frame costs the same as before. See [0019](decisions/0019-models-as-code-and-baked-light.md).

**The lamps work in the same way.** `tools/world/src/light-streets.ts` looks for everything that shines in the pieces, some fifteen thousand lights, and draws once what each one gives to the ground: a lantern all around, and a window or a sign only to what it has in front. The website reads that picture, 15 KB, wherever something is: streets, walls, cars and people. At night a frame of the general view goes from 4.0 to 4.5 ms at Retina resolution, and by day nothing is read. A new street lamp in a piece lights its street by itself.

With the quays, the squares and the current of the rivers, the same view takes 4.5 ms by day and 5.1 at night: half a millisecond more than before them.

The same goes for the shore: a small picture says how far each spot of the sea is from land, and the water gets lighter and breaks in foam with one more reading.

## How pieces lose weight

`tools/world` packs what comes out of Blender or of the sketch:

| Step                               | Saves                                                                                |
| ---------------------------------- | ------------------------------------------------------------------------------------ |
| Merge, weld, simplify              | Triangles nobody can see: under two millimetres of the model                         |
| Positions in 16 bits, normals in 8 | Half of each piece. **The data of the road markings stays exact**, or they disappear |
| Meshopt                            | Another half, and the browser unpacks it in milliseconds                             |
| AVIF for the ground                | 392 KB instead of 815 in WebP, with the same look                                    |
| Brotli, when building              | Almost half of what is left. `apps/web/build/compress-world.ts`                      |

## How it is measured

`pnpm build && pnpm preview:phone`, and in another terminal `pnpm measure`: what it takes to open the map, what each place draws, how many times in a second, and what is left in memory after four visits. **It fails if each visit leaves something.** Orders to the card, triangles and kilobytes are the same on any computer. Milliseconds are not, so they are compared with the version before, one after the other and with nothing else running.

`pnpm measure:memory` says what it takes in Safari, and **fails over its limit**. Chrome and Safari do not let go of things in the same way, so both are looked at.

What a phone does can only be said by a phone. The simulated ones are of the size of a phone and as quick as this computer: before a version that touches the map goes out, it is tried on a real one, with `pnpm preview:phone`.

## Checklist for any change to the world

- [ ] `pnpm test` agrees with the new weights
- [ ] Nothing is created inside the loop
- [ ] No new light, pass or effect over the whole screen
- [ ] Measured at Retina resolution against the previous version, one after the other
- [ ] By day and by night, on a computer and on a phone
