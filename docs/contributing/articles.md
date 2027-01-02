# Add an article

An article is a Markdown file for each language. Everything else, from its page to its buoy in the sea, comes by itself. This is what has to be done by hand, in order, and what we have learnt about it.

## In short

```sh
mkdir packages/content/articles/my-article        # the name is its address, in English: /es/writing/my-article
$EDITOR packages/content/articles/my-article/es.md   # with `draft: true`
pnpm dev                                          # http://localhost:3000/es/writing/my-article, as it is written
```

And when it is finished:

1. `gl.md` and `en.md`, and `draft: true` out of the three.
2. `pnpm banner`, which makes the picture of each language to be shared.
3. `pnpm check` and `pnpm build`. The second one weighs the page and looks for its picture.
4. Look at it by day and by night, on a computer and on a phone.
5. A pull request: `feat(writing): <what it is about>`. It is a new version by itself: see [deployment](../operations/deployment.md#a-new-version).
6. Once it is on the air, [tell the search engines](../operations/search-engines.md#after-a-new-article).

## Its first lines

```yaml
---
title: 'Modelos abliterados: la IA que ya no sabe decir que no'
summary: Qué son los modelos sin censura, para qué se usan y por qué importan ahora.
published: 2026-12-27
topic: ai
emblem: lamp
draft: true
---
```

| Field       | What it is                                                                                                                                                                      |
| ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `title`     | From 3 to 90 letters. Google shows sixty, with his name after it if both fit. With quotes if it has a colon                                                                     |
| `summary`   | One sentence, from 20 to 180 letters. It is what Google, LinkedIn and the list of articles show, so it has to say something by itself                                           |
| `published` | The day it goes out. It decides the order, and how worn the paint of its buoy is. A date that has not come does not hide anything: that is what `draft` is for                  |
| `topic`     | `ai`, `architecture`, `systems` or `web`. A new one goes in [`article.ts`](../../packages/content/src/articles/article.ts), and the compiler asks for its name in each language |
| `emblem`    | The sign of its buoy: `lamp`, `graph`, `windows`, `hexagon`, `rack`, `cursor` or `drop`                                                                                         |
| `draft`     | It is seen while working, and it is never published                                                                                                                             |

A field that is wrong, or that does not exist, stops the build and says which one.

**A sign that is not in that list** is the same thing in four places, and the compiler only asks for the first three:

1. Its name, in `emblems`, in [`spot-id.ts`](../../packages/contracts/src/spot-id.ts).
2. Its drawing, in [`Emblem.tsx`](../../apps/web/src/shared/ui/Emblem.tsx): 48 by 48, lines, and no colour of its own.
3. The paint of its buoy, in [`buoys.ts`](../../apps/web/src/world/domain/life/buoys.ts), and if it has a good side.
4. Its shape, called `move_<name>` and with its origin in the middle, as [`drop.py`](../../art/pieces/drop.py), that [`float-buoys.ts`](../../tools/world/src/float-buoys.ts) puts with the others.

## How it is written

- **As he speaks.** Short sentences, one idea in each, and a bit of humour where it does not get in the way. No exclamation marks, no emoji. The rest is in [Content and voice](../design/content-and-voice.md).
- **Every fact has its source**, with a footnote: `se colaron en julio[^hf]` and, at the end, `[^hf]: Who, [title](https://…), date`. They come out numbered, and the source is seen by pointing at the number. **Nothing about Borja is invented**: if there is no source, it is not said.
- **The first paragraph is bigger**, so it has nothing special inside: no marks, no picture.
- **Titles are `##`.** They make the index at the side, and it follows what is being read. There is no `#`: that is the title.
- **One language in each file.** The same article, not a translation word by word: examples and jokes can be others.
- **What is worth looking at**, few times and two or three words at a time: `:light[…]`, `:circle[…]`, `:::figures`, `:::note`, `:::warning` and `> …`. [What each one is for](#what-makes-a-text-worth-looking-at).

**Code** goes with its language and a title, that is the line on top with a button to copy it:

````markdown
```ts title="hours.ts"
const now = galicianTime(new Date());
```
````

**A table** scrolls inside its own box on a phone. With more than four columns nobody reads it there.

## What makes a text worth looking at

A few things, few times each, and **two or three words at a time**: if everything is under the light, nothing is. Never in the first paragraph, which is already bigger, and never a whole sentence: that is a quote. The build stops at a name that is not here, and who reads the article as Markdown gets the words without them.

| It is written            | It is                                                                             | For                                                           |
| ------------------------ | --------------------------------------------------------------------------------- | ------------------------------------------------------------- |
| `:light[these words]`    | The marker, which is the light of the lighthouse                                  | What has to be remembered. One in a section, or none          |
| `:circle[4.2]`           | A circle made by hand                                                             | A number, or two words. One in each part, two or three in all |
| `:::figures` with a list | Big numbers, side by side. Each one is `- **188** comments`                       | Three or four numbers that the text has already explained     |
| `:::note`                | A piece of the paper of the drawing                                               | What is said by the way                                       |
| `:::warning`             | A yellow box                                                                      | What can go wrong                                             |
| `> A quote`              | Big letters                                                                       | The phrase of the whole article. One                          |
| `[^name]`                | A small number apart from the word. It says its source when somebody points at it | Every fact that comes from somewhere                          |

## Its pictures

AVIF, 1400 pixels wide, in `apps/web/public/articles/<slug>/`, and **with no words inside**: the same one is for the three languages.

```html
<figure>
  <img
    src="/articles/my-article/night.avif"
    alt="What is seen, in one sentence"
    width="1400"
    height="788"
    loading="lazy"
    decoding="async"
  />
  <figcaption>What it means, or what is not seen.</figcaption>
</figure>
```

- `width` and `height` always: without them the text jumps when the picture arrives.
- `loading="lazy"`, except if it is seen without scrolling.
- `alt` says what there is, and the caption says something else. In the language of the file.
- A **drawing** goes in the text as SVG, inside its `<figure>`, and takes its ink from the page, so it is right by night too: `yes`, `no`, `way` and the rest are in `ArticlePage.module.css`. Look at how `abliterated-models` does it.
- One of the map: `node tools/film/shoot.ts --proof <shot>` puts the camera wherever it is told.

To make one from anything else:

```sh
node -e 'import("sharp").then(({ default: open }) => open("in.png").resize(1400).avif({ quality: 58, effort: 7 }).toFile("out.avif"))'
```

## What comes by itself

- Its page in each language, already written, with its title, its description, its data for search engines and the links to the other languages.
- Its line in the list, in the front page and in [the page about how the site is made](../../apps/web/src/making), and what to read afterwards.
- The feed of each language, the map of the site and its version in Markdown: `/es/writing/<slug>.md`.
- Its buoy on the map, next to the lighthouse and with its emblem. The others drift away a place.
- Jen has read it: she answers with it and quotes it. So do the assistants of other people, by MCP, and those who follow events are told.

## What does not

| What                       | Because                                                                                                                                                                                                                      |
| -------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The picture to be shared   | `pnpm banner` draws it with a browser. Without it the build stops: before, nobody was told, and the link came out with a hole                                                                                                |
| Its buoy in the drawing    | Behind every page there is a drawing, and the light shows a picture of it: both were made before, with the buoys that there were. [How to put them in order](#its-buoy), and a test says when it has to be done              |
| The thirteenth article     | There are twelve places in the sea. The oldest one would have no buoy: one more line in `fartherBuoys`, in [`map-data`](../../packages/map-data/src/index.ts), away from the routes of the boats. Its test says if it is not |
| Questions for Jen about it | The ones that she offers on the page of an article are for any article. If this one deserves its own, they are in `packages/content/src/site`                                                                                |

## Its buoy

**The newest article is always the buoy next to the lighthouse, and each one before it is farther away.** On the map it comes by itself. In the drawing behind the pages, and in the picture that the light shows of it, the order is written in `buoysOnMap`, in [`map-data`](../../packages/map-data/src/index.ts), and [its test](../../apps/web/src/blueprint/domain/spots.test.ts) fails when there is an article more.

1. In `buoysOnMap` the signs move one place, and the new one goes first. The places stay. There are six: the ones at the end have no article yet, and the last sign of them goes away.
2. `mise run world`, if there is no `art/build` yet: three minutes. If there is, `mise run world:light` and `mise run world:plan`.
3. `mise run world:home`. What is in `art/build` is not rendered again, so delete before what has a buoy in it: `close-ups/buoy-*`, `close-ups/lighthouse`, and `0-0`, `1-0`, `0-1` and `1-1` of `tiles`. It takes some minutes and ten gigabytes of memory.
4. `pnpm banner`, and look at `/es/writing`: each article that is pointed at takes the light to its own buoy.

## What to keep in mind

- **300 KB is what it can take to read a page**, with everything. The longest one has 285. Each picture is apart, because it only travels when it is going to be seen, but it counts for who pays for their data: under 60 KB each.
- **Paste no text from a document.** It brings curly spaces and quotes that nobody sees and that search does not find.
- **Read it aloud, and then on a phone.** What is long in the mouth is long in the hand.
- **Look at it at 320 pixels.** A word that cannot be cut, such as an address, makes the page wider than the screen. A journey looks for it, but only in the articles that it knows: add yours to `any-screen.spec.ts` if it has something unusual.
- **A link that dies takes some of the text with it.** Quote who says it, and not only where.
- **What an article says about the site is true on the day it goes out.** When something changes, the article changes too, in the same commit: `how-this-site-was-made` talks about weights, tests and decisions.
