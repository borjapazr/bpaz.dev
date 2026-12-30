# How each thing is changed

What to touch, what to look at and what has already gone wrong, for each kind of change. The long version of each mistake is in [Lessons](lessons.md). An article has [its own guide](articles.md).

## The way of any change

1. **Its requirement**, in [Requirements](../product/requirements/README.md): the one that there is, or a new line. Its id goes in the branch, in the test and in the commit.
2. **The rule first, in `domain`**, as a function that only knows numbers and words, with its test. The canvas, React and Node stay outside. It is what makes it possible to change it in a year without fear.
3. **What is seen is looked at**, with a picture, before saying that it is finished: by day and by night, on a computer and on a phone. If it moves, twelve pictures in a row.
4. **`pnpm check`**, two seconds. The seven browsers run in CI in six minutes: here it would be an hour.
5. **What it has taught goes in [Lessons](lessons.md), in the same commit.** A document that is no longer true, too.

**One thing in one place.** Before writing a rule, a colour or a number, look for it. A copy is right on the day that it is made.

**No patches.** If something needs an exception, first ask why the rule does not fit. What is left as an exception says its reason in one line, next to it. `pnpm unused`, `pnpm boundaries` and [`design-system.test.ts`](../../apps/web/src/shared/styles/design-system.test.ts) stop the ones that nobody explains.

## A text

| Where                                                                     | What                                         |
| ------------------------------------------------------------------------- | -------------------------------------------- |
| `packages/content/src/site/{es,gl,en}.ts`                                 | Buttons, titles and what Jen says by herself |
| `packages/content/src/places`, `secrets`, `festivals`, `visit`            | The cards of the map                         |
| `packages/content/pages`, `packages/content/src/{making,privacy,profile}` | The pages                                    |

- **The three languages at once.** The compiler does not let one be missing, and [`one-language.test.ts`](../../packages/content/src/one-language.test.ts) looks for words of another.
- After it, `pnpm --filter @bpaz/content build`: the articles are read from what it leaves.
- **Jen knows it on the spot**, because she reads the same texts. If somebody would ask for it with other words, they go in `search/other-words.ts`.
- What a page says about the site changes when the site does: weights, number of tests, how something works.

## A page, or a piece of one

- **Read [the design system](../design/system.md) first.** Seven letters, eight spaces, four corners, two jumps of width. Adding one more is almost never the answer.
- **Write the pixels of a laptop.** The build makes them grow with the screen.
- **What answers to the mouse or to the scroll never changes its size.** Its ink, or its place with `translate`.
- **What may be long wraps.** `1fr` is never narrower than its longest word: `minmax(0, 1fr)`, or `repeat(auto-fill, minmax(…, 1fr))`.
- **On a phone lying down there are three hundred pixels of height.** What stands on top of something needs its own room there.
- **Safari on a phone draws under its own bar.** What reaches the bottom goes on below the end of the screen, and nothing important is there.

```sh
pnpm build && pnpm preview:phone    # and in another terminal:
pnpm sweep:pages                    # 50 pages, by day and by night, on 11 screens: half a minute
pnpm sweep:map                      # everything that opens over the map, on 7 screens: three minutes
```

Both say what is cut, what is over something else, what is too small for a finger and what the browser complains about. They have to say zero.

## A place on the map

1. Its id, in [`place-id.ts`](../../packages/contracts/src/place-id.ts). **From there the compiler asks for everything else**: its text in three languages, its stamp, its position and how the camera looks at it.
2. Its view, in [`map-data`](../../packages/map-data/src/index.ts). One for a wide screen and another one for a tall one. The camera never goes under the ground, and what has a card in front is moved aside by itself.
3. Look at it from its address, `/es/world/<id>?moment=night&weather=rain`, on both screens.
4. Its sound, if it has one, in [`places.ts`](../../apps/web/src/world/sound/places.ts), and its test says if it can be heard from there.

## A piece of the world

1. Made in Blender, by script: [`art/README.md`](../../art/README.md). Or put right in the sketch: [`tools/world/src/amend`](../../tools/world/src/amend).
2. `mise run world:pack` and `mise run world:light`. The second one lights it and writes its weight in [`layers.ts`](../../apps/web/src/world/layers.ts).
3. **It has to be measured, before and after**, one version after the other and with nothing else running:

```sh
pnpm measure                        # what opening it takes, what each place draws, and if a visit leaves something behind
```

- **What a phone pays for is each thing that is asked for**, and not each face: what goes together is one mesh and one sheet of pictures.
- **Nothing in the same plane as something else.** Two centimetres apart, or it trembles from afar.
- **Nothing that is only there sometimes comes at the beginning.** A festival travels in its week.

## Something that moves

- **Where it is, is a function of time**, in `world/domain/life`, with its test: nobody goes through anybody, nobody leaves the road, nobody turns in one frame. The scene only puts it there.
- **Nothing is created inside the loop**: no objects, no lights, no materials. Everything is there from the beginning, hidden.
- **With reduced motion it has a place to be**, still, and it is looked at too.
- **Whoever is not in the picture does not move**: `isInPicture`.
- **What follows another one is drawn after them**, or it trembles.
- If it is born, it has to go: what it takes from the card is given back in `let-go.ts`, and `pnpm measure` says if it was not.

## A secret

1. Its id, in [`secret-id.ts`](../../packages/contracts/src/secret-id.ts), and what it says in three languages, in `packages/content/src/secrets`. **What it says never gives away another one.**
2. Its story, in `world/domain/life`; who plays it, in `world/scene/life`.
3. It is found with a press on something that can be seen. **On a phone the finger is ten times bigger**: it is tried there, and not only with a mouse.
4. Its sound, and something to be heard when it begins, or nobody knows that they have found it.
5. If it needs the night or a clear sky, [`needed-sky.ts`](../../apps/web/src/world/domain/needed-sky.ts) says so. Most of them do not.

## A sound

1. What it is, how long and how loud, in [`orders.ts`](../../tools/sound/orders.ts), and `node tools/sound/record.ts <name>`. The key is in `.env`, and `--plan` says what it costs before it is spent.
2. **It is listened to by a person**, on a laptop and on a phone. Numbers throw away what is bad: only an ear says what is good. A phone has no bass: what is all bass says `isDeep`, and something is drawn from it for that speaker. How loud each one comes out is measured with the ears that it is going to have, in [`loudness.ts`](../../tools/sound/loudness.ts).
3. Where it is heard and from how far, in [`soundscape.ts`](../../apps/web/src/world/domain/soundscape.ts).
4. **A sound takes thirty times what it weighs once it is open.** What nobody has heard for a while is let go: [`earshot.ts`](../../apps/web/src/world/domain/earshot.ts).
5. If its file does not come, something still sounds: the browser makes it.

## Something that Jen can do

1. The action, in [`action.ts`](../../packages/contracts/src/action.ts), with its description. The compiler points at whoever has to understand it: the page, the address, Jen, and the agents of other people.
2. If it takes somebody elsewhere, **she offers it and only a press does it**.
3. `pnpm evals` is her exam. If what she got wrong was a real question, it goes in the exam.
4. **What she says is only what the site says**, with its source. What is not there is said to be not there.

## Something that arrives from outside

A service, a feed, a price. The weather of the map is [the example](../architecture/decisions/0027-real-weather-asked-once-for-everybody.md).

- **The server asks, and not the visitor**: nobody outside finds out who is reading.
- Zod at the door, a limit of time, and what is known is kept for a while.
- **If it does not answer, everything is as it was before it existed**, and one line in the log.
- What it says about privacy, in the page of privacy.

## The trailer

[Its own document](../design/trailer.md). Each version stays for ever in the history, so it is made once and at the end. If only its music changes, nothing is filmed again.

## What everybody who deploys has to know

- **There is always somebody with the page open.** The old files are gone when the new version comes: the page finds out and starts again by itself. Try it by building with a tab open.
- **What says how it is done on the server is in [Deployment](deployment.md)**, and it is done with Borja.
