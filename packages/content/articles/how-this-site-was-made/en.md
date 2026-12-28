---
title: I wanted a blog and got Galicia
summary: Nineteen sketches, a tiny country written in Python, a magpie that answers back and a trailer. How this website was made, with what, and what went wrong on the way.
published: 2026-12-28
topic: web
emblem: windows
---

I wanted a blog. An ordinary one, with its articles and its white background.

The first sketch was a lighthouse that picked out texts in the dark. I liked it, and I made the mistake of asking what was around it. Out of that question came a sea, a coast, a cathedral, a woman who sells turnip greens and, some days later, a granary that stands up and walks.

This is how it was made, with the tools, the sums and the failures. The failures are the best part.

<figure><img src="/articles/how-this-site-was-made/home.avif" alt="The blueprint of the home page, with a circle of light where the lighthouse and the coast are in full colour" width="1400" height="875" loading="lazy" decoding="async"><figcaption>The home page. The lines are the map, drawn. Where the light of the lighthouse falls, it is the real one.</figcaption></figure>

## Two websites in one

The decision that put everything in order came with the sixth sketch: there are **two websites** here. One is ordinary, opens at once and can be read even without JavaScript. The other is the map, and it is only downloaded if you go in. While you read this, not one triangle of Galicia has reached your device, and an automatic test makes sure of it.

Inside the map there is an older rule: the land says who I am, and the sea is what I write. Each buoy that floats by the lighthouse is an article. This one has its own.

## Throwing nineteen websites away

Before the first real line there were nineteen trial versions, made fast and meant for the bin. I said what I wanted, often out loud. **Claude** turned it into a page that could be opened and touched. I looked at it and said what was wrong.

That left 188 comments, each one with its number. Many of them are requirements of the project today.

Three habits stayed from those days:

- **Argue about something that moves.** "Make the camera smoother" means nothing until there is a camera.
- **Write down what you love, too.** There is a list of things nobody may touch: the letters on the hill, the light of the home page, the dog. It has saved more than any test.
- **Always compare with the version before.** Fixing one thing and breaking two without noticing is very easy.

## So an AI made it?

The code is written by an agent, **Claude Code**, and a good part of the texts are born there too and corrected afterwards. The idea, the decisions and the fussiness are mine. It would be odd to tell how this was made and leave that out.

Working like this moves the effort somewhere else. Writing code is almost free. What costs is knowing what you want, explaining it without leaving gaps and checking that you got what you asked for. It is a lot like leading a team, except that this colleague starts every morning with no memory at all.

That is why the repository is full of things that are not code:

- **An `AGENTS.md`** of one page, with the commands, where everything goes and what is never done.
- **Twenty-three architecture decisions**, with their reasons and what was turned down.
- **A notebook of lessons.** Each mistake that teaches something is written down in the same change that fixes it. It is getting close to two hundred, and it is one of the first things the agent reads when it arrives.
- **Small changes.** More than eighty, one after another, each with its explanation.

And since a machine does the writing, other machines keep watch. There are more than a thousand tests. There are rules for format, for types and for the borders between modules. A guard looks for private data before every change, because the repository is public. At the end, a real browser goes round the site as a visitor would: on a computer, on a phone and with the engine of Safari.

## The repository from inside

It is a monorepo, with pnpm and Turborepo:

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

One idea holds up the rest: **each action is defined only once**. Going to a place, opening an article or turning the map to night is the same piece for a button, for an address, for the assistant and for whatever agent you have in your browser.

| For what                 | With what                                            |
| ------------------------ | ---------------------------------------------------- |
| The website              | TanStack Start, React 19, TypeScript and Vite        |
| The map                  | Three.js, with its own shaders                       |
| The pieces and the light | Blender, driven by Python                            |
| Jen                      | Mastra, on a Hono server, and SQLite                 |
| The sound and the music  | ElevenLabs                                           |
| The trailer              | A film set of our own, Bloodshot and FFmpeg          |
| The tests                | Vitest and Playwright                                |
| Keeping it tidy          | Oxlint, Oxfmt, lefthook, knip and dependency-cruiser |
| The same for everybody   | mise and pnpm                                        |
| Putting it online        | Docker, Caddy and GitHub Actions                     |

Two obsessions I recommend. Every tool comes from a single file, so a new computer is ready with one command. And no version is installed until it has been out for seven days: in May 2026 somebody slipped malicious code into 42 TanStack packages, and they were taken down within hours. Being a week late is sometimes the best defence.

## A country written in Python

The coast, the rivers, the hills and the roads come from OpenStreetMap and Terrain Tiles. Distances cheat so that everything fits. Bearings do not.

Nobody has modelled anything with a mouse. Each piece is a program: the pier, the cave, the cathedral, or Copita, who is a dog. They are written in Python and Blender builds them, so Git shows what has changed in a stone just as it does in a function.

Blender also does one very long sum: how much sky each corner of the map can see. The result travels inside every point, and your computer only has to multiply. That is the trick behind almost everything else: **do beforehand, and only once, whatever does not depend on who is looking**. In the sketches, a frame at night went from 27 milliseconds to 4.2 when it was made again with that idea.

<figure><img src="/articles/how-this-site-was-made/night.avif" alt="Santiago at night, with the cathedral lit up, the square and a building with green letters" width="1400" height="788" loading="lazy" decoding="async"><figcaption>At night each street lamp and each window lights what is in front of it. It is worked out once, and fits in a picture of 15 KB.</figcaption></figure>

The drawing of the home page comes from the same place. It is made of thousands of strokes taken from the edges of the map itself, seen from the same camera. That is why, when the light goes by, the colour lands exactly on the lines.

## A magpie that shows her sources

Magpies keep whatever shines. Jen keeps what I have written, and you can ask her about it.

Inside she is an agent made with Mastra. She has one rule that nobody asks her nicely to follow, because a model may not listen: if she does not name a source that she was really given, the code does not let her answer out. And if there is no model, or the budget of the day runs out, she still finds things with an old-fashioned search.

She has hands as well. Tell her "take me to Santiago and make it night" and she moves the map. Ask for a clue and she shows you where to look.

## Writing for those with no eyes

People come to this website, and so do search engines and, more and more, agents that read on somebody's behalf. The same thing helps all three: that each page says what it is.

Every one has its title, its description, its picture to share and its data in the order of schema.org, in the three languages and linked to each other. They are all written beforehand, so they arrive whole. And if you add `.md` to an address, you get it as clean text, with no drawings.

For agents there is one more door, **WebMCP**. It is a recent proposal that lets a page tell the browser what it can do. If yours understands it, your assistant can search here, open an article or wander round the map without guessing where each button is. They are the same actions that Jen uses, and the same that you use with the mouse.

## The trailer

With the map almost finished, it was time to show it. The way big video games do: a silence, a blow, and a cut on every bar.

<figure><a href="/en/making"><img src="/articles/how-this-site-was-made/trailer.avif" alt="Four friends ride their bikes across the full moon, with a magpie flying ahead" width="1400" height="788" loading="lazy" decoding="async"></a><figcaption>A frame of the trailer. The whole of it is on the page about how the site is made.</figcaption></figure>

It was filmed on the website itself. A program plays the part of the film set: it stops the clock of the page, sets up a camera with its lens and its pulse, and takes the frames one by one. Each frame blends twelve instants, so that movement looks as it does in the cinema. The script is a TypeScript file with thirty shots, and it is edited by **Bloodshot**, a video studio that is driven by code.

The music was composed by a model from ElevenLabs, out of a score written in words: sound far away here, everybody in here, let it breathe here. It played well, but over a minute it got lost and came in whenever it liked. So it plays twenty-two seconds, a verse and a chorus, and another program cuts them by bars and places them so that each blow falls on its shot.

The sounds of the map come from the same house: the sea, the gulls, the bagpipe and the welding. They were ordered one by one, each with its length and its volume.

And looking at the website frame by frame was good for more than showing off. Filming the home page turned up a flicker of a single frame that had been there for days: the drawing was wiped and painted again each time the page changed its height. To the eye it was a discomfort without a name. In the film it was a blank frame.

## What went wrong

A selection. The whole notebook is in the repository.

- **The Inditex campus was turned ninety degrees** for several versions. Nobody saw it until it was put next to the real plan.
- **The server was not using the pages it had ready.** There were seventy-five of them, made with great care. It drew them again on every visit, and from outside all seemed well.
- **Copita ran for a whole day with her legs in the wrong place.** She was going too fast for anybody to notice.
- **The Nautilus hardly ever came up.** It shared its route with a trawler, and a simulation said that it found room 4% of the time.
- **One test was testing nothing.** It watched the borders between modules and was always green, because what it looked for did not exist. Since then, every new guard has to bite once before anybody trusts it.
- **A car parked under a cow.** Cars did stop for the herd, but they only knew about the one in the middle. It showed in the trailer, and now they know all three.

<figure><img src="/articles/how-this-site-was-made/octopus.avif" alt="A giant red octopus comes out of the sea in front of the lighthouse" width="1400" height="788" loading="lazy" decoding="async"><figcaption>One of the secrets of the map. If the sea boils in front of the lighthouse, it is not the water.</figcaption></figure>

## What I take with me

**Deciding what not to do is still half of the work.** Cheap code makes it worse: everything seems possible, and almost all of it is too much.

**A limit checked by a machine is worth more than ten promises.** The weight of the site, the fences between modules and the sources of Jen each have their own test.

**What is not written down is lost.** An agent starts each day from zero and only knows what the repository tells it. Something similar happens with people, only you notice later.

The code is on [GitHub](https://github.com/borjapazr/bpaz.dev), with its decisions and its mistakes. And the woman with the turnip greens is on [the map](/en/world). Two euros.
