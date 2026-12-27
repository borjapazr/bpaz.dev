---
title: How this site was made
summary: Nineteen sketches, a Galicia in 3D, a magpie that answers and an agent that writes code. The tools, the repository from the inside, and what went wrong.
published: 2026-12-27
topic: web
emblem: windows
draft: true
---

I wanted a blog. The first sketch was a lighthouse that lit up articles in the dark. I liked it, and asked what was around it. Everything else came out of that question: a sea, a coast, a cathedral, a woman selling grelos by the road and, while we were at it, the whole of Galicia.

<figure><img src="/articles/how-this-site-was-made/home.avif" alt="The blueprint of the home page, with a circle of light showing the lighthouse and the coast in full colour" width="1400" height="875" loading="lazy" decoding="async"><figcaption>The home page. The lines are the map as a drawing and, where the light of the lighthouse falls, the real map.</figcaption></figure>

## Two sites in one

The most important rule comes from the sixth sketch: there are **two sites in one** here. The normal one is fast, can be read without JavaScript and weighs about 240 KB a page. The other is the map, and it is only downloaded if you go in. While you read this, not one triangle has reached your device, and an automatic test keeps an eye on it.

The land says who I am and the sea, what I write. Each buoy floating by the lighthouse is an article. This one has its own.

## Nineteen sketches before the first line

Before starting there were nineteen trial versions, made quickly and to be thrown away. I said what I wanted, often out loud. Claude drew it on a page that could be opened and touched, and I said what was wrong. There were 188 comments, every one with its number.

Three habits from those days have lasted:

- **Show it, do not explain it.** Each decision was taken looking at something that moved.
- **Write down what you love too.** There is a list of what must not be touched, and it has saved more than any test.
- **No version may be worse than the one before.** Each sketch was compared with the last one, effect by effect.

## Who writes the code

The idea and the decisions are mine. The code is written by an agent, **Claude Code**, and many of the texts are born there too and corrected afterwards. It would be odd to tell how this was made and keep quiet about that part.

Working like this moves the effort somewhere else. Writing is no longer the expensive part: what is expensive is explaining well what you want and checking what you get. That is why the repository is full of things that are not code:

- **An `AGENTS.md`** of one page, with the commands, where everything goes and what is never done.
- **Twenty-two architecture decisions**, with their reasons and with what was turned down.
- **A notebook of lessons.** Every mistake that teaches something is written down in the same change that fixes it. There are over a hundred.
- **Small changes.** Some thirty, one after another, each with its explanation.

And since a machine does the writing, other machines review it: format, rules, types, borders between modules, unused code, private data and over six hundred tests. Then a real browser goes through the site as a visitor would, on a computer, on a phone and with the engine of Safari.

## The repository from the inside

It is a monorepo, with pnpm and Turborepo:

```text title="bpaz.dev"
apps/
  web/          the site and the map: TanStack Start
  assistant/    Jen: Mastra and Hono
packages/
  contracts/    languages, places and shared actions
  content/      the texts, the articles and the search
  map-data/     where each place is and how it is seen
art/            the pieces of the map, for Blender
tools/          prepares files, and never goes online
infra/          Docker and Caddy
docs/           product, design, architecture and lessons
```

Inside each application there is no folder of components and another of services, but **vertical slices**: `home`, `writing`, `world`, `assistant`. Everything about one thing is together, and no slice can import another. The domain, on top of that, depends on nothing from outside. It is not a recommendation: if somebody jumps the fence, the check fails.

And one idea holds up the rest: **each action is defined once**. Going to a place, opening an article or turning the map to night are the same piece for a button, for an address, for Jen and for somebody else’s agent. That is why everything she can do, you can do with the mouse.

## The tools

| What for                 | With what                                            |
| ------------------------ | ---------------------------------------------------- |
| The site                 | TanStack Start, React 19, TypeScript and Vite        |
| The map                  | Three.js, with its own shaders                       |
| The pieces and the light | Blender, driven with Python                          |
| Jen                      | Mastra, on top of a Hono server and SQLite           |
| Tests                    | Vitest and Playwright                                |
| Order                    | Oxlint, Oxfmt, lefthook, knip and dependency-cruiser |
| The same for everybody   | mise and pnpm                                        |
| Publishing it            | Docker, Caddy and GitHub Actions                     |

Two quirks that I recommend. Every tool comes from a single file, so a new computer is ready with one command. And no version is installed until it has been out for seven days: in May 2026 somebody slipped malicious code into 42 TanStack packages, and they were taken down within hours. Sometimes the best defence is being late.

## A country made of open data

The coast, the rivers, the relief and the roads come from OpenStreetMap and Terrain Tiles. Distances cheat so that everything fits. Bearings do not.

The pieces are programs. The quay, the cave or Copita, who is a dog, are written in Python and built by Blender, so Git shows what has changed in a stone just as it does in a function. Blender works out the light too: how much sky each corner of Galicia sees. That travels inside each point, and the site only has to multiply.

<figure><img src="/articles/how-this-site-was-made/night.avif" alt="Santiago at night, with its cathedral lit up, the square and a building with green letters" width="1400" height="788" loading="lazy" decoding="async"><figcaption>At night, every lamp and every window lights what it has in front. It is worked out once and fits in a 15 KB picture.</figcaption></figure>

That is nearly the whole recipe for speed: **do beforehand, and only once, everything that does not depend on who is looking**. There are no effects over the image and no second passes. In the sketch, a night frame went from 27 milliseconds to 4.2 when it was made again with that idea. The map comes by layers, and with 1.5 MB you can already walk around while the rest lands.

## A drawing made of map

The blueprint on the home page is not a separate illustration. It is eleven thousand strokes taken from the edges of the map itself, from the same camera, in 79 KB. That is why, when the light of the lighthouse goes by, the colour falls right on top of the lines.

## A magpie that shows her sources

Jen is a magpie because magpies keep what shines. Inside, she is an agent made with Mastra, and she has a rule that nobody asks of her nicely: the code checks it. If she does not name a source that she has really been given, her answer does not go out. And if there is no model, or the budget of the day runs out, she still finds things with a good old search.

Other people’s agents are welcome too. Every page has its Markdown version, and questions can be asked through MCP and A2A.

## What went wrong

It is my favourite part of the repository. A selection:

- **The Inditex campus was turned ninety degrees** for several versions. Nobody saw it until it was put next to the real plan.
- **The server was not using the pages it had ready.** There were seventy-five, made with great care. It drew them again on every visit, and from the outside everything seemed fine.
- **Copita ran with her legs out of place.** For a whole day. She was too fast for anybody to notice.
- **The Nautilus hardly ever came out.** It shared its way with a trawler, and a simulation said that it found room 4% of the time.
- **Hundreds of test browsers left the computer with no memory.** Checking has a cost too.

<figure><img src="/articles/how-this-site-was-made/octopus.avif" alt="A giant red octopus comes out of the sea in front of the lighthouse" width="1400" height="788" loading="lazy" decoding="async"><figcaption>One of the thirteen secrets of the map. If the sea boils in front of the lighthouse, it is not the water.</figcaption></figure>

## What I take from this

1. **Cheap code does not make judgement cheap.** Deciding what is not done is still half of the work.
2. **A limit that a machine checks is worth more than ten promises.** The weight of the site, the fences between modules and the sources of Jen each have their test.
3. **What is not written down is lost.** An agent starts every day from scratch, and only knows what the repository tells it. With people it is much the same, only it takes longer to notice.

The code is on [GitHub](https://github.com/borjapazr/bpaz.dev), with its decisions and its mistakes. And the door to the rest is on [the map](/en/world).
