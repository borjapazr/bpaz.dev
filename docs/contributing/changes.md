# How each thing is changed

What to touch, what to look at and what has already gone wrong, for each kind of change. The long version of each mistake is in [Lessons](lessons.md). An article has [its own guide](articles.md), and so does [the map](map.md).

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
| `meta`, at the top of `packages/content/src/site/{es,gl,en}.ts`           | What a search engine shows of each page      |

- **The three languages at once.** The compiler does not let one be missing, and [`one-language.test.ts`](../../packages/content/src/one-language.test.ts) looks for words of another.
- After it, `pnpm --filter @bpaz/content build`: the articles are read from what it leaves.
- **Jen knows it on the spot**, because she reads the same texts. If somebody would ask for it with other words, they go in `search/other-words.ts`.
- What a page says about the site changes when the site does: weights, number of tests, how something works.
- **The title of a page is not its heading.** It is read far from here, next to nine others: it says what the page is about, in sixty letters with his name, that is put by itself where both fit ([`page-head.ts`](../../apps/web/src/shared/i18n/page-head.ts)). A test says which one is too long, or the same as another.
- **What is kept in the browser is told in the page of privacy**, one by one. A test knows who writes there.

## A page, or a piece of one

- **Read [the design system](../design/system.md) first.** Seven letters, eight spaces, four corners, two jumps of width. Adding one more is almost never the answer.
- **Write the pixels of a laptop.** The build makes them grow with the screen.
- **What answers to the mouse or to the scroll never changes its size.** Its ink, or its place with `translate`.
- **What may be long wraps.** `1fr` is never narrower than its longest word: `minmax(0, 1fr)`, or `repeat(auto-fill, minmax(…, 1fr))`.
- **On a phone lying down there are three hundred pixels of height.** What stands on top of something needs its own room there.
- **Safari on a phone draws under its own bar.** What reaches the bottom goes on below the end of the screen, and nothing important is there.

```sh
pnpm build && pnpm preview:phone    # and in another terminal:
pnpm sweep:pages                    # 50 pages, by day and by night, on 12 screens: half a minute
pnpm sweep:map                      # everything that opens over the map, on 10 screens: four minutes and a half
```

Both say what is cut, what is over something else, what is too small for a finger and what the browser complains about. They have to say zero.

## Anything on the map

[**Working on the map**](map.md) is its guide: a place, a house, somebody who lives there, a secret, a sound, a festival, a picture or a way of being painted, with what each one costs, how it is tried on a phone and what to look at when something goes wrong.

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
