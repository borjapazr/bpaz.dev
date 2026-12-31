---
title: I wanted a blog and got Galicia
summary: Nineteen sketches, a tiny country written in Python, a magpie that answers back and a trailer. How this website was made, with what, and what went wrong on the way.
published: 2026-12-28
topic: web
emblem: windows
---

I wanted a blog. An ordinary one, with its articles and its white background.

The first sketch was a lighthouse that picked out texts in the dark. I liked it, and I made the mistake of asking what was around it. Out of that question came a sea, a coast, a cathedral, a woman who sells turnip greens and, some days later, a granary that stands up and walks.

This is how it was made, with the tools, the sums and the failures. :light[The failures are the best part.]

<figure><img src="/articles/how-this-site-was-made/home.avif" alt="The blueprint of the home page, with a circle of light where the lighthouse and the coast are in full colour" width="1400" height="875" loading="lazy" decoding="async"><figcaption>The home page. The lines are the map, drawn. Where the light of the lighthouse falls, it is the real one.</figcaption></figure>

## Two websites in one

The decision that put everything in order came with the sixth sketch: there are two websites here. One is ordinary, opens at once and can be read even without JavaScript. The other is the map, and it does not start until you go in. While you read this, if your network has room to spare, its first pieces are arriving behind it all, without a sound. An automatic test makes sure that they bother nobody.

Inside the map there is an older rule: the land says who I am, and the sea is what I write. Each buoy that floats by the lighthouse is an article. This one has its own.

## Throwing nineteen websites away

Before the first real line there were nineteen trial versions, made fast and meant for the bin. I said what I wanted, often out loud. **[Claude](https://claude.com/product/overview)** turned it into a page that could be opened and touched. I looked at it and said what was wrong.

That left :circle[188 comments], each one with its number. Many of them are requirements of the project today.

Three habits stayed from those days:

- **Argue about something that moves.** "Make the camera smoother" means nothing until there is a camera.
- **Write down what you love, too.** There is a list of things nobody may touch: the letters on the hill, the light of the home page, the dog. It has saved more than any test.
- **Always compare with the version before.** Fixing one thing and breaking two without noticing is very easy.

## So an AI made it?

The code is written by an agent, **[Claude Code](https://code.claude.com/docs/en/overview)**, and a good part of the texts are born there too and corrected afterwards. The idea, the decisions and the fussiness are mine. It would be odd to tell how this was made and leave that out.

Working like this moves the effort somewhere else. Writing code is almost free. What costs is :light[knowing what you want], explaining it without leaving gaps and checking that you got what you asked for. It is a lot like leading a team, except that this colleague starts every morning with no memory at all.

That is why the repository is full of things that are not code:

- **An [`AGENTS.md`](https://agents.md)** of one page, with the commands, where everything goes and what is never done.
- **Almost thirty architecture decisions**, with their reasons and what was turned down.
- **A notebook of lessons.** Each mistake that teaches something is written down in the same change that fixes it. There are more than four hundred, and it is one of the first things the agent reads when it arrives.
- **Small changes.** More than a hundred, one after another, each with its explanation.

And since a machine does the writing, other machines keep watch. There are more than a thousand tests. There are rules for format, for types and for the borders between modules. A guard looks for private data before every change, because the repository is public. At the end, a real browser goes round the site as a visitor would: in seven different browsers and devices, and also with a bad signal.

:::figures

- **19** sketches for the bin
- **188** comments, each with its number
- **1,000+** automatic tests
- **7** browsers and devices

:::

## The repository from inside

It is a monorepo, with [pnpm](https://pnpm.io) and [Turborepo](https://turborepo.dev/docs):

```text title="bpaz.dev"
apps/
  web/          the website and the map: TanStack Start, React
  assistant/    Jen: Mastra and Hono
packages/
  contracts/    languages, places and actions for everybody
  content/      the texts, the articles and the search
  map-data/     where each place is and how to look at it
art/            the pieces of the map, for Blender
tools/          the filming, the sounds and the pieces
infra/          Docker and Caddy
docs/           product, design, architecture and lessons
```

Folders are named after what a visitor can do: `home`, `writing`, `world`, `assistant`. Everything about one thing lives together, and none of them may import another. If somebody jumps the fence, the check fails and that is the end of the argument.

One idea holds up the rest: each action is defined :light[only once]. Going to a place, opening an article or turning the map to night is the same piece for a button, for an address, for the assistant and for whatever agent you have in your browser.

| For what                 | With what                                                                                                                                                                                                                                 |
| ------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The website              | [TanStack Start](https://tanstack.com/start/latest/docs/framework/react/overview), [React 19](https://react.dev), [TypeScript](https://www.typescriptlang.org/docs/) and [Vite](https://vite.dev/guide/)                                  |
| The map                  | [Three.js](https://threejs.org/docs/), with its own shaders                                                                                                                                                                               |
| The pieces and the light | [Blender](https://docs.blender.org/api/current/), driven by [Python](https://docs.python.org/3/)                                                                                                                                          |
| Jen                      | [Mastra](https://mastra.ai/docs), on a [Hono](https://hono.dev/docs) server, and [SQLite](https://sqlite.org/docs.html)                                                                                                                   |
| The sound and the music  | [ElevenLabs](https://elevenlabs.io/docs)                                                                                                                                                                                                  |
| The trailer              | A film set of our own, [Bloodshot](https://github.com/anomalyco/bloodshot) and [FFmpeg](https://ffmpeg.org/documentation.html)                                                                                                            |
| The tests                | [Vitest](https://vitest.dev/guide/) and [Playwright](https://playwright.dev/docs/intro)                                                                                                                                                   |
| Keeping it tidy          | [Oxlint](https://oxc.rs/docs/guide/usage/linter), [Oxfmt](https://oxc.rs/docs/guide/usage/formatter), [lefthook](https://lefthook.dev), [knip](https://knip.dev) and [dependency-cruiser](https://github.com/sverweij/dependency-cruiser) |
| The same for everybody   | [mise](https://mise.jdx.dev) and [pnpm](https://pnpm.io)                                                                                                                                                                                  |
| Putting it online        | [Docker](https://docs.docker.com), [Caddy](https://caddyserver.com/docs/), [GitHub Actions](https://docs.github.com/en/actions) and [semantic-release](https://semantic-release.org)                                                      |

:::note

**Two obsessions I recommend.** Every tool comes from a single file, so a new computer is ready with one command. And no version is installed until it has been out for seven days: in May 2026 somebody slipped malicious code into 42 TanStack packages, and they were taken down within hours. Being a week late is sometimes the best defence.

:::

## A country written in Python

The coast, the rivers, the hills and the roads come from [OpenStreetMap](https://www.openstreetmap.org/about) and [Terrain Tiles](https://registry.opendata.aws/terrain-tiles/). Distances cheat so that everything fits. Bearings do not.

The sky is not made up either. The time is the one in Galicia, and the weather is what Santiago has, hour by hour, according to [Open-Meteo](https://open-meteo.com/). If it rains there, the cows get wet here.

Nobody has modelled anything with a mouse. Each piece is a program: the pier, the cave, the cathedral, or Copita, who is a dog. They are written in [Python](https://docs.python.org/3/) and [Blender](https://docs.blender.org/api/current/) builds them, so [Git](https://git-scm.com/doc) shows what has changed in a stone just as it does in a function.

Blender also does one very long sum: how much sky each corner of the map can see. The result travels inside every point, and your computer only has to multiply. That is the trick behind almost everything else: **do beforehand, and only once, whatever does not depend on who is looking**. In the sketches, a frame at night went from 27 milliseconds to :circle[4.2] when it was made again with that idea.

<figure><img src="/articles/how-this-site-was-made/night.avif" alt="Santiago at night, with the cathedral lit up, the square and a building with green letters" width="1400" height="788" loading="lazy" decoding="async"><figcaption>At night each street lamp and each window lights what is in front of it. It is worked out once, and fits in a picture of 15 KB.</figcaption></figure>

The drawing of the home page comes from the same place. It is made of thousands of strokes taken from the edges of the map itself, seen from the same camera. That is why, when the light goes by, the colour lands exactly on the lines.

## A magpie that shows her sources

Magpies keep whatever shines. Jen keeps what I have written, and you can ask her about it.

Inside she is an agent made with [Mastra](https://mastra.ai/docs). She has one rule that nobody asks her nicely to follow, because a model may not listen: if she does not name a source that she was really given, the code does not let her answer out. And if there is no model, or the budget of the day runs out, she still finds things with an old-fashioned search.

She has hands as well. Tell her "take me to Santiago and make it night" and she moves the map. Ask for a clue and she shows you where to look.

## Writing for those with no eyes

People come to this website, and so do search engines and, more and more, agents that read on somebody's behalf. The same thing helps all three: that each page says what it is.

Every one has its title, its description, its picture to share and its data in the order of [schema.org](https://schema.org), in the three languages and linked to each other. They are all written beforehand, so they arrive whole. And if you add `.md` to an address, you get it as clean text, with no drawings.

For agents there is one more door, **[WebMCP](https://webmachinelearning.github.io/webmcp/)**. It is a recent proposal that lets a page tell the browser what it can do. If yours understands it, your assistant can search here, open an article or wander round the map without guessing where each button is. They are the same actions that Jen uses, and the same that you use with the mouse.

And if yours does not live in a browser, it can ask Jen directly. She understands the languages that machines already speak: [MCP](https://modelcontextprotocol.io) to lend her tools to another assistant, [A2A](https://a2a-protocol.org) to talk from agent to agent, and [AG-UI](https://docs.ag-ui.com) to answer word by word on a screen. What she draws, such as a list of places or my career, she describes with [A2UI](https://a2ui.org), and each screen paints it in its own way.

## The trailer

With the map almost finished, it was time to show it. The way big video games do: a silence, a blow, and a cut on every bar.

<figure><a href="/en/making"><img src="/articles/how-this-site-was-made/trailer.avif" alt="Four friends ride their bikes across the full moon, with a magpie flying ahead" width="1400" height="788" loading="lazy" decoding="async"></a><figcaption>A frame of the trailer. The whole of it is on the page about how the site is made.</figcaption></figure>

It was filmed on the website itself. A program plays the part of the film set: it stops the clock of the page, sets up a camera with its lens and its pulse, and takes the frames one by one. Each frame blends twelve instants, so that movement looks as it does in the cinema. The script is a [TypeScript](https://www.typescriptlang.org/docs/) file with thirty shots, and it is edited by **[Bloodshot](https://github.com/anomalyco/bloodshot)**, a video studio that is driven by code.

The music was composed by a model from [ElevenLabs](https://elevenlabs.io/docs), out of a score written in words: sound far away here, everybody in here, let it breathe here. The first time it played twenty-two seconds, and a program repeated them until they took a minute. It was on the beat, and it sounded like a machine. So the second time it listened to those twenty-two seconds and played the whole piece, part by part and with the whole band. Now the program places it, by whole bars, so that each blow falls on its shot, and puts a bass that gallops under it: the one of the band was too well behaved.

The sounds of the map come from the same house: the sea, the gulls, the bagpipe and the welding. They were ordered one by one, each with its length and its volume. Each hidden scene has a tune of its own too, ordered by bars so that its blows fall on what is seen: the hórreo puts a leg down on every beat.

And looking at the website frame by frame was good for more than showing off. Filming the home page turned up a flicker of a single frame that had been there for days: the drawing was wiped and painted again each time the page changed its height. To the eye it was a discomfort without a name. In the film it was a blank frame.

## Fitting in a phone

A laptop can take almost anything. A phone has a battery, gets warm and, if a page asks for too much, closes it with no explanation. There is a whole country in here, and at first it did not fit.

**The first thing was to stop guessing.** The map stuttered, and we blamed the pixels. Drawn with a tenth of them, it took exactly as long. It was the triangles: two million in each picture, almost all of them smaller than a dot. There were trees with all their leaves that, from where anybody was looking, were ten pixels tall. Now each town has two versions, one from afar and one from near, and each tree picks its own. Fewer than :circle[seven hundred thousand] are left, and the picture is the same.

**The second, memory.** On my iPhone the map went black, then it stood still, and then it was gone. An iPhone draws each page in a process of its own, and closes it when it takes too much. Weighed with the engine of Safari, ours went over two gigabytes by the fourth visit. There was a bit of everything inside:

- **The same picture in three places.** On the graphics card, open in memory, and again in the lights of the night, which were loaded at noon.
- **A new canvas for each visit.** Everything was given back on the way out, and fifty megabytes still stayed: Safari does not tidy up while something moves on the page, and here something always does. Now one canvas serves every visit, and the sixth weighs the same as the first.
- **A drawing that photocopied itself.** If you scrolled down the home page while it was being drawn, it made 165 copies of itself in three seconds.
- **A very expensive magpie.** Jen's eye changed colour little by little, and for that detail the phone drew all of her sixty times a second, on every page. Now she is made of paper cut-outs, and what moves is the paper.

:::figures

- **2.2 GB** the most it ever took
- **0.6 GB** the most it takes now
- **−66%** triangles in each picture

:::

Something had to be given up too. On a computer, the first time you go in, five agents build Galicia in front of you, piece by piece. On a phone that was twelve seconds of waiting and a hundred and fifty megabytes more, just in the visit when there is least room. There you now go straight to the square of Frades, and I wave at you.

And since a phone promises nothing, there is a plan for the day it fails. If the system takes the graphics card away from the map, the map comes back by itself in a couple of seconds, to the same place and with less luggage.

Why so much work for something that nobody will see? Precisely for that. :light[When a website runs well, nobody remembers the website.] They remember the hórreo.

## What went wrong

A selection. The whole notebook is in the repository.

- **The Inditex campus was turned ninety degrees** for several versions. Nobody saw it until it was put next to the real plan.
- **The server was not using the pages it had ready.** There were seventy-five of them, made with great care. It drew them again on every visit, and from outside all seemed well.
- **Copita ran for a whole day with her legs in the wrong place.** She was going too fast for anybody to notice.
- **The Nautilus hardly ever came up.** It shared its route with a trawler, and a simulation said that it found room 4% of the time.
- **One test was testing nothing.** It watched the borders between modules and was always green, because what it looked for did not exist. Since then, every new guard has to bite once before anybody trusts it.
- **A car parked under a cow.** Cars did stop for the herd, but they only knew about the one in the middle. It showed in the trailer, and now they know all three.
- **With the newest browser, the site came out blank.** We asked it for something that the papers said it had, and it did not. The tests used another version. Now they also go through the browser that everybody has.
- **The birds never left.** Each sound of the map takes eleven megabytes once it is open, and nobody was closing them. Whoever walked all over it ended up with four hundred megabytes of gulls, bells and cars that they could no longer hear.

<figure><img src="/articles/how-this-site-was-made/octopus.avif" alt="A giant red octopus comes out of the sea in front of the lighthouse" width="1400" height="788" loading="lazy" decoding="async"><figcaption>One of the secrets of the map. If the sea boils in front of the lighthouse, it is not the water.</figcaption></figure>

## What I take with me

**Deciding what not to do is still half of the work.** Cheap code makes it worse: everything seems possible, and almost all of it is too much.

**A limit checked by a machine is worth more than ten promises.** The weight of the site, the fences between modules and the sources of Jen each have their own test.

**What is not written down is lost.** An agent starts each day from zero and only knows what the repository tells it. Something similar happens with people, only you notice later.

The code is on [GitHub](https://github.com/borjapazr/bpaz.dev), with its decisions and its mistakes. And the woman with the turnip greens is on [the map](/en/world). :circle[Two euros].
