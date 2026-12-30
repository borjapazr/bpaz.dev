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
5. A pull request: `feat(writing): <what it is about>`. It is a new version by itself: see [deployment](deployment.md#a-new-version).
6. Once it is on the air, [tell the search engines](deployment.md#2-bing-and-those-who-read-from-it).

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
| `title`     | From 3 to 90 letters. With quotes if it has a colon                                                                                                                             |
| `summary`   | One sentence, from 20 to 180 letters. It is what Google, LinkedIn and the list of articles show, so it has to say something by itself                                           |
| `published` | The day it goes out. It decides the order, and how worn the paint of its buoy is. A date that has not come does not hide anything: that is what `draft` is for                  |
| `topic`     | `ai`, `architecture`, `systems` or `web`. A new one goes in [`article.ts`](../../packages/content/src/articles/article.ts), and the compiler asks for its name in each language |
| `emblem`    | The sign of its buoy: `lamp`, `graph`, `windows`, `hexagon`, `rack` or `cursor`                                                                                                 |
| `draft`     | It is seen while working, and it is never published                                                                                                                             |

A field that is wrong, or that does not exist, stops the build and says which one.

## How it is written

- **As he speaks.** Short sentences, one idea in each, and a bit of humour where it does not get in the way. No exclamation marks, no emoji. The rest is in [Content and voice](../design/content-and-voice.md).
- **Every fact has its source**, with a footnote: `se colaron en julio[^hf]` and, at the end, `[^hf]: Who, [title](https://…), date`. They come out numbered, and the source is seen by pointing at the number. **Nothing about Borja is invented**: if there is no source, it is not said.
- **The first paragraph is bigger**, so it has nothing special inside: no marks, no picture.
- **Titles are `##`.** They make the index at the side, and it follows what is being read. There is no `#`: that is the title.
- **One language in each file.** The same article, not a translation word by word: examples and jokes can be others.
- **What is worth looking at**, few times and two or three words at a time: `:light[…]`, `:circle[…]`, `:::figures`, `:::note`, `:::warning` and `> …`. [What each one is for](../design/content-and-voice.md#what-makes-a-text-worth-looking-at).

**Code** goes with its language and a title, that is the line on top with a button to copy it:

````markdown
```ts title="hours.ts"
const now = galicianTime(new Date());
```
````

**A table** scrolls inside its own box on a phone. With more than four columns nobody reads it there.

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
- A **drawing** goes in the text as SVG, inside its `<figure>`, and takes its ink from the page, so it is right by night too. Look at how `abliterated-models` does it.
- One of the map: `node tools/film/shoot.ts --proof <shot>` puts the camera wherever it is told.

To make one from anything else:

```sh
node -e 'import("sharp").then(({ default: open }) => open("in.png").resize(1400).avif({ quality: 58, effort: 7 }).toFile("out.avif"))'
```

## What comes by itself

- Its page in each language, already written, with its title, its description, its data for search engines and the links to the other languages.
- Its line in the list, in the front page and in [the page about how the site is made](../../apps/web/src/making), and what to read afterwards.
- The feed of each language, the map of the site and its version in Markdown: `/es/writing/<slug>.md`.
- Its buoy next to the lighthouse, with its emblem. The others drift away a place.
- Jen has read it: she answers with it and quotes it. So do the assistants of other people, by MCP, and those who follow events are told.

## What does not

| What                       | Because                                                                                                                                                                                                                      |
| -------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The picture to be shared   | `pnpm banner` draws it with a browser. Without it the build stops: before, nobody was told, and the link came out with a hole                                                                                                |
| The thirteenth article     | There are twelve places in the sea. The oldest one would have no buoy: one more line in `fartherBuoys`, in [`map-data`](../../packages/map-data/src/index.ts), away from the routes of the boats. Its test says if it is not |
| Questions for Jen about it | The ones that she offers on the page of an article are for any article. If this one deserves its own, they are in `packages/content/src/site`                                                                                |

## What to keep in mind

- **300 KB is what it can take to read a page**, with everything. The longest one has 285. Each picture is apart, because it only travels when it is going to be seen, but it counts for who pays for their data: under 60 KB each.
- **Paste no text from a document.** It brings curly spaces and quotes that nobody sees and that search does not find.
- **Read it aloud, and then on a phone.** What is long in the mouth is long in the hand.
- **Look at it at 320 pixels.** A word that cannot be cut, such as an address, makes the page wider than the screen. A journey looks for it, but only in the articles that it knows: add yours to `any-screen.spec.ts` if it has something unusual.
- **A link that dies takes some of the text with it.** Quote who says it, and not only where.
- **What an article says about the site is true on the day it goes out.** When something changes, the article changes too, in the same commit: `how-this-site-was-made` talks about weights, tests and decisions.
