# Working on the map

How the 3D map is made, how each kind of thing is added to it and what each one costs. What is on it, and why, is in [World](../design/world.md). The numbers and how they came to be are in [Performance](../architecture/performance.md).

**The four things that cannot be forgotten:**

1. **The rule goes in `domain`, with its test.** Where somebody is at each moment is a function of time. The scene only puts them there.
2. **Nothing is created inside the loop.** Objects, lights and materials are there from the beginning, hidden.
3. **What comes has to go.** Safari gives nothing back by itself, and a phone closes what takes too much.
4. **What is not seen is not paid for.** Not drawn, not moved, not in memory.

## How it is put together

| In `apps/web/src/world`                                             | Has                                                                             |
| ------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| `domain/`                                                           | The rules, as pure functions. It does not know the canvas, React or the network |
| [`scene/run-world.ts`](../../apps/web/src/world/scene/run-world.ts) | Joins everything and has the only loop                                          |
| `scene/land/`                                                       | The land: how it arrives, its pictures, its height, and what repeats on it      |
| `scene/materials/`                                                  | How each thing is painted: granite, tiles, moss, the lights of the night        |
| `scene/sky/`                                                        | The sky, the sea, the hour, the weather and what falls from above               |
| `scene/camera/`                                                     | Where it is looked at from: the hand, the films, what is pressed, what is seen  |
| `scene/life/`, `scene/festivals/`                                   | Who lives on the map, and who comes some days                                   |
| [`layers.ts`](../../apps/web/src/world/layers.ts)                   | Every file of the land, in its order and with its weight                        |
| `sound/`                                                            | What is heard and from where                                                    |
| `ui/`                                                               | The card, the compass, the clock. React, that never draws the map               |

A visit goes through these moments, and each thing has its own:

| Moment       | What happens                                                                                                                           | Where                                |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------ |
| 1. Opens     | The canvas of always, its card and an empty scene. The accounts of the card begin                                                      | `open-scene.ts`, `card-accounts.ts`  |
| 2. Gathers   | The land comes by layers, each one with its shaders made and its pictures on the card before it is seen. In a hand, behind the drawing | `land/arrival.ts`, `land/picture.ts` |
| 3. Rehearses | It is drawn for nobody, to know what it costs here                                                                                     | `opening.ts`, `domain/rehearsal.ts`  |
| 4. Complete  | Somebody is looking. Who lives there arrives, one after another                                                                        | `life/inhabitants.ts`                |
| 5. Goes on   | Towns come whole when somebody gets near, and in a hand they go when they are left behind                                              | `land/two-versions.ts`               |
| 6. Leaves    | Everything is given back                                                                                                               | `let-go.ts`                          |

Each turn of the loop does the same, in this order: the sky, the view, what is big and, if it is worth drawing, who lives there, the camera, what is chosen to be drawn, and the drawing.

## To begin

```sh
pnpm dev                                                  # http://localhost:3000/es/world
/es/world/horreo?moment=night&weather=rain                # any place, at any hour and with any weather
```

- `moment` is `sunrise`, `midday`, `sunset` or `night`. `weather` is in [`weather.ts`](../../packages/contracts/src/weather.ts).
- In the console, `filmSet.drawn()` says who is on the screen and with how many triangles.
- **A piece that is only on your computer** goes in `.private/world/own.glb`, that Git does not see. It lands on the map by itself and nobody else sees it: it is how a model is tried before it has a place. **Never in `public/world`**: what is there is published.
- **The numbers are of the built site, and never of this one.** While working, each thing is mounted twice and nothing is packed.

## To add something

### A place with a card

1. Its id, in [`place-id.ts`](../../packages/contracts/src/place-id.ts). **From there the compiler asks for everything else**: its text in three languages, its stamp, its position and how the camera looks at it.
2. Its view, in [`map-data`](../../packages/map-data/src/index.ts). One for a wide screen and another one for a tall one. The camera never goes under the ground, and what has a card in front is moved aside by itself.
3. Where it is on the ground: `at`, its middle, and `reach`, from there to its edge. What is long has more rounds in `also`. **It is not where the camera looks.** The line that goes round what is pointed at goes round this, and pressing inside of it opens the card.
4. Look at it from its address, on both screens. And point at it from the sky: the line has all of it inside, and crosses none of it.
5. Its sound, if it has one, in [`places.ts`](../../apps/web/src/world/sound/places.ts). Its test says if it can be heard from there.

### A house, a bridge, a piece of land

1. Made in Blender, by script: [`art/README.md`](../../art/README.md). Or put right in what came from the sketch: [`tools/world/src/amend`](../../tools/world/src/amend).
2. If it is of a town, it goes in the file of that town. **A new file is a new line in [`layers.ts`](../../apps/web/src/world/layers.ts)**, a request more and a drawing more: it has to be worth it.
3. `mise run world:light`, that packs it first and then lights it and writes its weight. A new street lamp lights its street by itself. What is put right in the sketch needs `mise run world:amend` before. [Which step needs which](../../art/README.md#from-here-to-the-website).
4. `node tools/world/src/from-afar.ts` makes how it is seen from afar.
5. Measure, before and after: [what has to be run](#what-has-to-be-run).

- **What a phone pays for is each thing that is asked for**, and not each face: what goes together is one mesh and one sheet of pictures.
- **Nothing in the same plane as something else.** Two centimetres apart, or it trembles from afar.
- **Round and of one colour is not round when it travels.** What looks the same is joined, a few centimetres out of its place. A bit of shade in each face, and its shape stays.
- **What is level on a slope hangs from one side.** It is looked at from its four sides. The ground comes up to it, `levelled` and `trenches` in [`amendments.ts`](../../tools/world/src/amend/amendments.ts), or it has something under it, `footings` in [`ways.py`](../../art/pieces/ways.py).
- **Nothing that is only there sometimes comes at the beginning.** A festival travels in its week.
- **A town is as near as the box that has all of it.** One of its houses alone, in the other end of the map, would bring all of it to who is there.

### Somebody who lives there

1. **Where they are, as a function of time**, in `world/domain/life`, with its test: nobody goes through anybody, nobody leaves the road, nobody turns in one frame, and nobody comes out of nothing. What goes on a road is one more way of `routes.json`, and what floats is one more of `offshore.ts`: their tests look at all of them together.
2. Who puts them there, in `world/scene/life`. It gives back a [`Moving`](../../apps/web/src/world/scene/life/moving.ts): its objects, how it moves and how the hour changes it.
3. One line in [`inhabitants.ts`](../../apps/web/src/world/scene/life/inhabitants.ts), that brings them when the map is complete.

- **With reduced motion they have a place to be**, still, and it is looked at too. There `move` is never called: who comes when somebody is near also needs `look`, and who can be called is there as in [`portrait.ts`](../../apps/web/src/world/domain/life/portrait.ts), the best moment of their scene.
- **A face is paint**, and it loses points with `paint` in [`optimise.ts`](../../tools/world/src/optimise.ts), that looks at the colours too. What is said there of a part is all that it loses. Its portrait next to the whole one, before publishing it.
- **Whoever is not in the picture does not move**: `isInPicture`. What moves tells three.js where it is with `roams` or `staysWithin`, in [`lookout.ts`](../../apps/web/src/world/scene/camera/lookout.ts), or it vanishes at the edge of the screen.
- **An animal with hair is one skin with bones**, and not parts: where one ends is not seen. [`skeleton.py`](../../art/lib/skeleton.py) ties it, each point says in `_hair` where the tip of its hair is, and [`fur.ts`](../../apps/web/src/world/scene/materials/fur.ts) grows it in layers: 28 from near on a computer, 14 in a hand, 3 from afar. It is two drawings. See `copita.py`.
- **Whoever has joints goes in [`company.ts`](../../apps/web/src/world/scene/life/company.ts)**: all of them are one drawing.
- **What follows another one is drawn after them**, or it trembles.
- Whoever comes when somebody is near, and not before, is a [`wink`](../../apps/web/src/world/scene/life/winks.ts), or somebody [`at-the-door`](../../apps/web/src/world/scene/life/at-the-door.ts).

### A secret

1. Its id, in [`secret-id.ts`](../../packages/contracts/src/secret-id.ts), and what it says in three languages, in `packages/content/src/secrets`. **What it says never gives away another one.**
2. Its story, in `world/domain/life`; who plays it, in `world/scene/life`.
3. It is found with a press on something that can be seen. **On a phone the finger is ten times bigger**: it is tried there, and not only with a mouse.
4. Something to be heard when it begins, or nobody knows that they have found it. If it is a scene, its music: `scoreOf`, in [`stage.ts`](../../apps/web/src/world/domain/stage.ts).
5. **It begins when it is pressed.** If somebody is in its way, it is they who move: boats have [`leavesAmong`](../../apps/web/src/world/domain/life/speedboat.ts), who is under the water has `yieldsTo`, and cars have `letsPass`. What is still on its way, as its music, joins it later. And it can be pressed again as soon as its scene is over.
6. If it needs the night or a clear sky, [`needed-sky.ts`](../../apps/web/src/world/domain/needed-sky.ts) says so. Most of them do not.

### A sound

1. What it is, how long and how loud, in [`orders.ts`](../../tools/sound/orders.ts), and `node tools/sound/record.ts <name>`. The key is in `.env`, and `--plan` says what it costs before it is spent.
2. **It is listened to by a person**, on a laptop and on a phone. Numbers throw away what is bad: only an ear says what is good.
3. Where it is born and as near as what it is heard whole, in [`soundscape.ts`](../../apps/web/src/world/domain/soundscape.ts). The rest is the same for all of them, in [`listening.ts`](../../apps/web/src/world/domain/listening.ts): **what one looks at is what one hears**, it goes down as one goes away, a quarter at twice as far and nothing at three times. One leads and at most another one is behind.
4. How loud all of it comes out, together and in each place, is said by [`pnpm measure:sound`](../architecture/testing.md#sweeps). A new sound is not louder than the ones that were there.
5. **A sound takes thirty times what it weighs once it is open.** What nobody has heard for a while is let go: [`earshot.ts`](../../apps/web/src/world/domain/earshot.ts).
6. If its file does not come, something still sounds: the browser makes it.

### A festival

One file of what comes that day, in `scene/festivals`, its date in [`season.ts`](../../apps/web/src/world/domain/season.ts) and its best hour. It travels in its week, or when somebody asks for it.

### A way of being painted

Moss, wet stone, the light of a lamp: a small piece of shader that is added to the material, an [`Extension`](../../apps/web/src/world/scene/materials/extend-material.ts).

- **Do not carry the place of each point.** It is already there: `mapPlace`, where it is on the map, and `mapFace`, where it looks. Each number that a corner carries is paid for hundreds of thousands of times in each picture. That is what `shared` is for, and almost nothing needs it.
- It asks nothing of the card if it is not seen: what is only for near stops at some distance, and what is only at night, by day.
- `pow` of something that may be negative is black on some Android phones. A test reads every shader.
- **No new lights.** What shines at night is painted by [the lights of the streets](../architecture/performance.md#light-that-costs-nothing).

### A picture

**The size of a file says nothing. What counts is its points, once it is open: width × height × 4 bytes, and a third more for its smaller copies.** A sign of 40 KB can be 16 MB.

| Where it is seen from                                          | Points for each metre that make sense |
| -------------------------------------------------------------- | ------------------------------------- |
| Only from the air                                              | 10                                    |
| From the square, at fifteen metres                             | 120                                   |
| With one's nose on it: the menu of the bar, the sign of a shop | 200, and no more                      |

- The signs of a town go together on one sheet: [`one-sheet.ts`](../../tools/world/src/one-sheet.ts). On a phone it is opened at half of its size.
- **What only shines at night is another picture**, and stays closed until it gets dark: [`night-lights.ts`](../../apps/web/src/world/scene/materials/night-lights.ts). It does it by itself, if in Blender it is the emission of its material.
- **It goes to the card through [`picture.ts`](../../apps/web/src/world/scene/land/picture.ts)**, that hands it over little by little and lets go of what was open here.

## What it may take

`pnpm measure` and `pnpm measure:memory` say all of these. The full tables are in [Performance](../architecture/performance.md).

|                                             | On a phone | On a tablet | On a computer | It is checked by                    |
| ------------------------------------------- | ---------- | ----------- | ------------- | ----------------------------------- |
| Orders to the card in each picture          | 140        | 140         | 250           | `pnpm measure`, by looking          |
| Triangles in each picture                   | 750k       | 750k        | 1,250k        | `pnpm measure`, by looking          |
| What travels until it opens                 | 3.1 MB     | 3.1 MB      | 3.1 MB        | `layers.test.ts`                    |
| **Memory of what draws, with the map open** | **460 MB** | **650 MB**  | **1,290 MB**  | `pnpm measure:memory`. **It fails** |
| **The same, where it did not fit once**     | **290 MB** | **330 MB**  | **400 MB**    | `pnpm measure:memory`. **It fails** |
| **More after six visits than after one**    | **20 %**   | **20 %**    | **20 %**      | `pnpm measure:memory`. **It fails** |
| What is left on the card after leaving      | Nothing    | Nothing     | Nothing       | A journey, in the seven browsers    |

## Memory, which is what a phone does not have

**iOS draws the whole page in one process, and closes it when it takes too much.** People have measured it at [some 300 MB](https://andersonmancini.dev/blog/endurance-racing-iphone-gpu-memory) when the phone needs the room for somebody else. It is not only the map: the page, its canvases and what moves on it are in there.

What each thing takes there, measured in the engine of Safari:

| What                                                                                                    | Takes                                           | So                                                                                                                              |
| ------------------------------------------------------------------------------------------------------- | ----------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| A picture on the card                                                                                   | Its points × 5.3 bytes                          | See [above](#a-picture)                                                                                                         |
| **The same picture, open in JavaScript** (`ImageBitmap`)                                                | **As much again**, and it is lost with the card | It is closed as soon as it is handed over                                                                                       |
| A canvas of WebGL that draws, with nothing in it                                                        | 110 MB on a phone                               | One, and never two at work                                                                                                      |
| Each corner that is drawn                                                                               | Some 100 bytes for each picture                 | Fewer triangles, and corners that carry little                                                                                  |
| Something of the page that is drawn again and again: a colour that changes, a part of an SVG that turns | **50 MB**, only for being so                    | What moves is a sheet of its own: moving it whole costs nothing. See [`Magpie.tsx`](../../apps/web/src/assistant/ui/Magpie.tsx) |
| A canvas that is covered                                                                                | The same as if it were seen                     | It is made of one dot until it is seen again: `shrink`                                                                          |
| Something with a `view-transition-name`                                                                 | A picture of it, from its first dot to the last | Only what is on the screen has one                                                                                              |

**And it is given back by hand.** In Safari, letting go of a canvas gives nothing back, and `loseContext` neither. Everything that is asked of the card is written down in [`card-accounts.ts`](../../apps/web/src/shared/stage/card-accounts.ts) and deleted in the end. If something new asks the card for anything by itself, without three.js, it is written down there too: it is done on the card, and nobody has to remember.

**There is only one canvas, for every visit.** A card goes with its canvas, and Safari does not tidy up while something moves on the page: with a new canvas each time, fifty megabytes stayed behind in each visit. When somebody leaves, [`canvases.ts`](../../apps/web/src/world/ui/canvases.ts) keeps it, empty and of one dot, for the next map. So nothing may be left on it: neither a listener nor a way of drawing that the next one does not expect.

**How much there is to spend is asked with `inHand`, and never with the width of the screen.** An iPad is as wide as a laptop and has the memory of a phone. `onPhone` is for how things are laid out, and both are in [`on-phone.ts`](../../apps/web/src/shared/ui/on-phone.ts).

**What is asked for may be refused.** A phone that is full cannot open a picture, or cut it. Whatever asks for room has another way for when there is none: [`picture.ts`](../../apps/web/src/world/scene/land/picture.ts) takes it whole, and the map never waits for something that is not going to come.

## When the phone takes the card away

It will happen some day, on some phone. Then [`losses.ts`](../../apps/web/src/world/domain/losses.ts) decides:

| What has happened                                   | What is done                                                                                                         |
| --------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| It goes for the first time                          | The map begins again on a new canvas, in the same place and with the same sky, in its light version. A second or two |
| It goes again before three minutes                  | It says so, and waits for somebody to ask for it. Safari closes a page that loses it three times in half a minute    |
| It goes while the page is behind another app        | It comes back as it was, when somebody looks                                                                         |
| The whole page dies, and the browser loads it again | As if it had lost the card: it does not begin as if nothing had happened                                             |

**The light version** has fewer dots, no smoothing, small shadows and only the nearest town with all its faces. It is remembered for a day. Whatever is added has to be right in it too: `isLight`.

**Nothing is mended in place.** three.js can put back what it had on a new card, and it was tried: the open pictures are lost with the card, so half of the map came back black. Beginning again is slower by a second and always right: [0029](../architecture/decisions/0029-a-map-that-begins-again.md).

To see it, with the map open, in the console of the browser:

```js
document
  .querySelector('canvas[aria-label]')
  .getContext('webgl2')
  .getExtension('WEBGL_lose_context')
  .loseContext();
```

`pnpm measure:memory` does it for real: it kills the process that draws.

## How it is tried

### What has to be run

| If you have touched          | Run                                                        | And look at                                                                                        |
| ---------------------------- | ---------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| Anything                     | `pnpm check`                                               | What you have changed, by day and by night, on both screens                                        |
| A piece, a picture, a shader | `pnpm measure` and `pnpm measure:memory`, before and after | [`pnpm sweep:versions`](../architecture/testing.md#sweeps): every place, next to the one of `main` |
| Who lives there, or a secret | `pnpm measure:memory`                                      | Twelve pictures in a row, and with reduced motion                                                  |
| How it is loaded             | `pnpm measure:networks`                                    | With the slow network of the browser                                                               |
| Something over the map       | `pnpm sweep:map`                                           | 320 pixels, and a phone lying down                                                                 |
| A sound                      | `pnpm measure:sound`                                       | It is listened to, on a phone                                                                      |

All but the first need the built site in another terminal: `pnpm build && pnpm preview:phone`. **One version after the other, and with nothing else running**: two at once share the card, and the numbers are of nobody.

### When the map changes, its pictures change too

What is seen from the home page is not the map: it is its portrait, made beforehand from the same pieces. **If it is not made again nothing fails**, and one day the meadows are of one green in the map and of another one under the light of the lighthouse. In this order, because each step needs what the one before leaves:

| Run                                      | Makes                                                                                                 | When                                                                              |
| ---------------------------------------- | ----------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| `mise run world:light`                   | The pieces that travel, with their light                                                              | Any piece has changed                                                             |
| `mise run world:plan`                    | The drawing of every page                                                                             | A shape has changed                                                               |
| `mise run world:ground`, with `pnpm dev` | The ground from straight above, for the next step                                                     | The ground, a road or a river has changed, or the shader that paints them         |
| `mise run world:home`                    | What the light of the lighthouse reveals, the postcards of About and the button that leads to the map | Something that is seen from there has changed, and after either of the two before |
| `pnpm banner`, with the built site       | The head of the README and the pictures of shared links                                               | After `world:plan` or `world:home`                                                |

- **A part that is already in `art/build` is not rendered again.** Delete from `close-ups` and `tiles` the ones where the change is seen, or all of them if it is the ground.
- **Look at the old one over the new one before it is published**, every one of them: nothing may have moved, and the colours are the ones of the map.

### On a phone

`pnpm preview:phone` says an address for a phone on the same wifi.

**What to do with it, always the same:** go in and out of the map eight times, the last ones without waiting for it, turn it lying down and back, go to another app and come back, go to three places that are far from each other, and leave it still for a minute with a finger on its back.

- **An iPhone with a cable to a Mac** shows its console and its memory: Safari on the Mac, Develop menu, the name of the phone. It has to be allowed in the phone: Settings, Apps, Safari, Advanced, Web Inspector.
- **An Android with a cable** is in `chrome://inspect` of Chrome.
- When Safari closes the process that draws, the phone writes it down: Settings, Privacy & Security, Analytics Data, the files that begin with `JetsamEvent`.

A simulator of a phone has the screen of a phone and the card of this computer. It finds what is cut, and not what is too much.

## When something goes wrong

| What is seen                                                 | What it almost always is                                                                                                                                  |
| ------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Things are black, and others are right                       | A picture that is not on the card. It was closed before it was handed over, or it did not fit                                                             |
| Black only on some Android phones                            | `pow` of a negative number, or a `smoothstep` that goes from more to less                                                                                 |
| The map stays still and the page does not                    | `shouldDraw` says no: [`pace.ts`](../../apps/web/src/world/domain/pace.ts), and who tells it that the card is behind                                      |
| A secret says its words and nothing moves                    | `isStill`: the map took the machine for one with no graphics card. `askAgain`, in [`pace.ts`](../../apps/web/src/world/domain/pace.ts), is who decides it |
| It disappears when the phone turns                           | The canvas has another size and nobody has drawn after it                                                                                                 |
| It stumbles when a town arrives                              | A shader or a picture that goes to the card in the middle of a drawing: it has to pass through `getReady`                                                 |
| Something vanishes at the edge of the screen                 | It moves, and three.js believes that it is where it was the first time: `roams`, `staysWithin`                                                            |
| There are no shadows, or only near the middle                | The camera of the sun: whoever makes the paper of its shadows calls `updateProjectionMatrix()` too: [`sun.ts`](../../apps/web/src/world/scene/sky/sun.ts) |
| Something shines at night all over, in white                 | Its picture of the lights has not got to the card: [`night-lights.ts`](../../apps/web/src/world/scene/materials/night-lights.ts)                          |
| Two surfaces that tremble                                    | They are in the same plane                                                                                                                                |
| The phone gets hot                                           | Too many triangles, too many orders, or something of the page that is drawn again without anybody seeing it change                                        |
| It works the first time and not the eighth                   | Something is not given back. `pnpm measure` says what in Chrome, and `pnpm measure:memory` in Safari. **Both are needed**                                 |
| In one browser something wears a picture that is not its own | How it gets to the card. Firefox forgets from where a part of a picture was cut: [`picture.ts`](../../apps/web/src/world/scene/land/picture.ts)           |
| It only happens in Safari                                    | It is tried with its engine: `--project=safari` or `iphone` in the journeys. It has another idea of memory, of bars and of touch                          |

## Before saying that it is finished

- [ ] The rule is in `domain`, with its test
- [ ] By day and by night, on a computer and on a phone, from near and from the general view
- [ ] `pnpm sweep:versions` against `main`: what is different is what was meant to be, and nothing else
- [ ] With reduced motion, and in the light version
- [ ] `pnpm measure` and `pnpm measure:memory`, before and after. If something has gone up, it is said why
- [ ] The three languages, if it says something
- [ ] On a real phone, if it asks anything new of the card
- [ ] What it has taught, in [Lessons](lessons.md)
