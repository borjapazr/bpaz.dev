---
title: 'Blood: the language Anomaly made in a hurry'
summary: What Blood is, who makes it, how it differs from Rust, Go and Zig, what is built with it and what it lacks. With Bloodshot, the studio that edits the trailer of this site.
published: 2027-01-02
topic: systems
emblem: cursor
draft: true
---

The first Blood compiler took twelve hours. AI agents wrote it and, a couple of weeks later, it had almost ground to a halt under all the code that those same agents kept piling on top. So it was written again from scratch, this time in the language they had just invented.[^interview]

Since 22 December anybody can download it. In eleven days it has gathered more than 35,000 stars on GitHub, almost four thousand open issues and arguments for every taste.[^repo] Here are, one by one, three things that these days are told as one: what there is, what its makers promise and what everybody else has measured.

:::warning
**All of this is from 2 January 2027.** Blood puts out a version almost every day, and some number in this article will be old by the time you read it. Each one comes with its source and its date.
:::

## What it is

A general-purpose language. It compiles to native programs for Mac and Linux, for Windows still as an experiment, and to [WebAssembly](https://developer.mozilla.org/en-US/docs/WebAssembly), which is what a browser runs. Its motto is "a stupidly fast language for building anything". A few lines below, a warning says that it is early pre-alpha and that, until version 1.0, what you write today may not compile tomorrow.[^readme]

**Kit Langton** leads it, from Anomaly, the company that makes [OpenCode](https://opencode.ai). He announced it on 7 November as his favourite parts of ten other languages, from Haskell to Swift, stirred gently together.[^announce] The code is open, under the MIT licence, and more than five thousand of its commits carry his name.[^repo]

A whole program fits on a napkin:

```rust title="main.blood"
namespace lighthouse

fn lamp_is_on() -> bool needs { std.sys.Clock } {
    let hour = std.sys.Clock.now() / 3_600_000_000_000 % 24
    hour < 7 || hour >= 20
}

test "it is on at midnight" {
    provide { std.sys.Clock.Fixed } {
        assert lamp_is_on()
    }
}

pub fn main() needs { std.sys.Stdio, std.sys.Clock } fails { std.sys.IoError } {
    std.sys.Stdio.write_out("${lamp_is_on()}\n")?
}
```

It is a lighthouse that looks at the time and says whether it should be on. If you come from Rust, almost all of it will ring a bell. What will not is that `needs`, and it is half of the fun. We will get to it.

:::note
**Mind the name.** There is [another Blood](https://github.com/jkindrix/blood) on GitHub, by somebody else, written in Rust and with nothing to do with this one. There are also fan sites that look official. The real ones are [blood-lang.org](https://blood-lang.org) and [github.com/anomalyco](https://github.com/anomalyco).
:::

## The queue at the supermarket

Why does anybody need another language? Langton's answer is that writing code is no longer the slow part. An agent writes fast and then waits: for the build, for the tests, for its work to be merged with everybody else's. Add more agents and what grows is the queue.[^interview]

The way out is borrowed from [Unison](https://www.unison-lang.org), a language that is quite a bit older. Each function is kept with a fingerprint of what it means. If nothing that a test uses has a new fingerprint, its result cannot have changed either, so :light[it does not run again]. With the lighthouse above, the first `blood test` takes a second. The next one, :circle[53 milliseconds], because it does not run it: it remembers.[^ours]

Anomaly says that in its own 3.6 million lines, checking a change in one of them takes about two tenths of a second.[^readme] JP Caparas, who writes at Sulat, put the idea next to the original and made the same changes in both languages. They tied in almost everything. When a function got a new name, Unison ran no test again and Blood ran two.[^interview]

## How it differs from Rust, Go and Zig

The question that sets the languages of this neighbourhood apart is who cleans up the memory once nobody uses it.

| Language  | Who takes care of it                                    | What it asks of you                              |
| --------- | ------------------------------------------------------- | ------------------------------------------------ |
| **Rust**  | The compiler, with rules about who owns what            | Writing, at times, how long each reference lives |
| **Go**    | A garbage collector, while everything runs              | Some of the processor and some of the memory     |
| **Zig**   | You                                                     | Not getting it wrong                             |
| **Blood** | The compiler, without writing down how long things live | Trusting a checker that still lets mistakes by   |

That last box is not ill will: its own security page says so.[^security] The other three rows come from the documentation of each language.[^memory]

The second difference is that `needs`. Each function says in its first line what it touches of the world outside: the clock, the files, the network. `fails` says how it can go wrong. In the other three you get that through discipline, handing the clock over as one more parameter and trusting that nobody calls it behind your back. Here the compiler keeps watch. Take the `needs` away from the lighthouse and it does not build, and what it answers can be understood:

```text title="blood check"
this call needs `std.sys.Clock`, which the enclosing definition does not hold
 --> main.blood:4:16
  hint: add `needs { std.sys.Clock }` after the return type
```

In exchange, a test can pull a switch. `provide` hands the lighthouse a clock that stopped at midnight, and the lighthouse never finds out.

The third one is what comes in the box. An example from its front page: a function that counts how many pages you need to show some rows, 25 at a time, and a test that says "all the rows have to fit" without giving a single number. Blood brings the numbers. It failed with 535 rows and, instead of stopping there, went on trying with fewer until it found the silliest case there is: one row, zero pages.[^ours]

None of this is new on its own. What is rare is finding it all together, and in a language that wants to play in the same league as Rust.[^tests]

## Is it that fast?

It depends on who holds the stopwatch, and on what they time.

- **Searching text, almost always.** `bgrep`, its version of [ripgrep](https://github.com/BurntSushi/ripgrep), went through the Linux source with the same results and about 10% faster on everyday searches. On a far-fetched one, 27 times faster. On another it lost.[^bgrep]
- **On small things, no.** Just starting took it 37 milliseconds, and ripgrep starts in one. With a 50 MB file ripgrep won; with one of 472, Blood did.[^bitdoze]
- **Checking, yes. Building, no.** In a project of a million lines, after touching one, it tells you about your mistakes in 0.08 seconds, and Rust in half a second. But to get a program that you can open it takes 9.5 seconds, and Rust 0.7. These are Anomaly's own numbers, with a version from before the launch.[^benchmarks]
- **Sometimes the credit belongs to somebody else.** Caparas asked six models to move a very fast Rust library to Blood. Two of them beat the original, and the best one doubled it. Then he asked them to take those two designs back to Rust, and there they ran as fast or faster. Most of the gain was in the design.[^tests]

Credit where it is due: they also publish the ones they lose. In their own benchmarks, Blood is behind in 10 out of 41.[^benchmarks] And it is worth listening to somebody who knows. The author of ripgrep saw the numbers of the launch and answered that anyone can make a faster ripgrep on tests that short: just fix it to one thread.[^hn]

## What is already built with it

A lot for so few days, and almost all of it in-house. The easiest things to try are the terminal tools, because you can use them without writing a line of Blood:

| Tool            | What it does                     | It is like  |
| --------------- | -------------------------------- | ----------- |
| `bgrep`         | Searches text in whole folders   | ripgrep     |
| `bfd`           | Finds files by name              | fd          |
| `bjq`           | Filters and groups JSON          | jq          |
| `bdu`           | Says what is filling the disk    | du          |
| `bbat`          | Shows a file in colour           | bat         |
| `bawk2`, `bsed` | Cut and change text, the old way | awk and sed |

There are well over a dozen more.[^apps] Then come the programs with a repository of their own, all by Anomaly:

- **[Switchblade](https://github.com/anomalyco/switchblade)** is a launcher: press a key and open, search or ask.
- **[Crypt](https://github.com/anomalyco/crypt)** is an email client that boasts of having no AI inside. Coming from them, that is quite something.
- **[Thorn](https://github.com/anomalyco/thorn)** installs tools, each version in its own folder.
- **[blood-sound](https://github.com/anomalyco/blood-sound)** makes music and instruments without a single recording.
- **BLOOM** is Doom. There is always one.

And inside Blood itself there are libraries to draw windows, talk to databases or serve websites. What there is not is a central store of packages like the one of Rust or the one of JavaScript. A package that you download cannot touch your files or the network until you let it.[^security] Outside the house, the showiest thing is [Bloodpress](https://news.sulat.com/2026/12/24/kit-langton-blood-interview/), a WordPress that an agent rewrote whole for Caparas.

## Bloodshot, films without a mouse

Of everything they have made, what breaks the mould the most is a film studio. In **[Bloodshot](https://github.com/anomalyco/bloodshot)** a film is a program. You model in 3D, you light it, you animate letters, you cut and you mix the sound, all in code and in the same file. Out of the compiler comes a program, and that program :light[is the film]: ask it for a frame and it gives it to you, always the same one.[^bloodshot]

To see it without getting lost, one of two seconds. A lantern in the dark, a click, and it is on. This piece decides how much light there is at each moment:

```rust title="lantern.blood"
// 120 beats a minute: beat 2 falls on the first second
priv fn clock() -> bloodshot.BeatGrid { bloodshot.BeatGrid.new(120.0) }

// from 0 to 1 in 80 milliseconds, from that beat on
let on = l.warmth * bloodshot.ramp(sample.t_ns, clock().beat_ns(2), bloodshot.ms(80))

// the glass goes from off to on
block(mut v, "glass", ui.Rect.new(450.0, 160.0, 60.0, 84.0), 6.0, bloodshot.mix_color(GLASS, LIGHT, on))
```

And this one, the sound, which hangs from the same beat:

```rust title="lantern.blood"
let track = audio.sfx.Track.new(beat.beat_ns(4), 48000u32)
track.add_harmonic_tick(beat.beat_s(2), 660.0, 0.0, -10.0)
```

There is the whole idea. Nobody lined up the light and the click by hand: they read the same clock. Change the tempo and both of them move.

<figure class="pair"><div><strong>Before the click</strong><img src="/articles/blood-programming-language/lantern-off.avif" alt="A lantern that is off, drawn with four grey rectangles on the dark blue of the night" width="1240" height="698" loading="lazy" decoding="async" /></div><div><strong>After</strong><img src="/articles/blood-programming-language/lantern-on.avif" alt="The same lantern with its glass lit and six circles of yellow light around it" width="1240" height="698" loading="lazy" decoding="async" /></div><figcaption>Two frames of the film. From one to the other there are eight, and a click that cannot be heard here.</figcaption></figure>

The whole film is [63 lines](/articles/blood-programming-language/lantern.blood). With that file, a Mac with Apple Silicon and a while, you can make it yourself:

```sh
git clone --branch v0.1.1 https://github.com/anomalyco/bloodshot && cd bloodshot
./scripts/bloodshot setup
curl -o src/examples/flagship/lantern.blood https://bpaz.dev/articles/blood-programming-language/lantern.blood
./scripts/bloodshot render lantern
```

Compiling it for the first time took 43 seconds; after a change, four. Going over its 120 frames, in case something leaves the picture or flickers, 7 milliseconds, because it does not draw them: it works them out.[^ours] That check is meant for agents, who have no eyes but are always in a hurry.

:::figures

- **63** lines, the whole film
- **43 s** to compile it the first time
- **7 ms** to go over its 120 frames

:::

[The trailer of this site](/en/making) is edited with Bloodshot too. It does not draw the shots: they are filmed on the map, frame by frame, and Bloodshot cuts them, puts the titles, the grain and the colour on, and adds the sound. One thing had to give: it opens thirty-two videos at once at most, and there were more shots than that, so first they are all joined into one. And its flash detector was good for more than planned. It found a camera that moved too fast near the coast, and that was fixed on the site as well. It is all [in the repository](https://github.com/borjapazr/bpaz.dev/blob/main/docs/design/trailer.md).

The bad part? That it is at version 0.1, that they warn it will change a lot and that 3D, at a good speed, wants a Mac with Apple Silicon. And that moving a shot by half a second is editing a file, and not dragging a box. It is made for those who like the first one better.

## Who Anomaly is

Two people who met in their first week at the University of Waterloo, **Jay V** and **Frank Wang**. In 2021 they went through Y Combinator with [SST](https://github.com/anomalyco/sst), a tool to build applications in the cloud. Then came **Dax Raad** and **Adam Elmore**. They also sell [coffee from the terminal](https://www.terminal.shop), and it is literal: you connect over SSH and order a bag. The first year it was more than a hundred thousand dollars of coffee.[^tfn]

In 2025 they brought out **OpenCode**, an open coding agent that works with whichever model you like, and today it is one of the most popular projects on GitHub, with almost 239,000 stars.[^orgs] A family has been growing around it:

- **[OpenTUI](https://github.com/anomalyco/opentui)**, to make interfaces for the terminal.
- **[models.dev](https://github.com/anomalyco/models.dev)**, an open catalogue of AI models.
- **[OpenAuth](https://github.com/anomalyco/openauth)**, to sign in.
- **[Hex](https://github.com/anomalyco/hex)**, Langton's app to dictate to your computer, and **[Rune](https://github.com/anomalyco/rune)**, which draws its windows. Both of them, for now, in Rust.

They live from giving access to models: credits that you spend as you go and a subscription, [Go](https://opencode.ai/docs/go/), from 10 dollars a month. In July they counted some 160,000 subscribers.[^aie] Their [home page](https://anoma.ly) does not even mention it. It shows a trivia game and a ride by bike across Antarctica.

## What they want with this

What they have said:

- **That it is meant to be used.** "This isn't an experimental project we're throwing out there", Dax Raad wrote on the day of the launch. Everything they build, from services to video games, will be in Blood.[^tests]
- **That it will be soon.** Langton wants most of the company's software rewritten in six months, counted from November.[^announce]
- **That it is a change of habits.** "We don't read the code, we don't write the code, give or take", he says in an interview. If it is the agent who learns, a language can afford to be stranger, and to lean less on libraries made by others.[^interview]

What they have not said, or at least is in none of these sources: when 1.0 will come, whether they plan to make money with the language and why it is called that.

What can be deduced, and this is only deducing: a language in which agents wait less suits a company that sells tools for agents very well. And it suits it that others use it, because each of those four thousand issues is a test that it did not have to do at home.

## What it leaves for everybody else

Even if Blood came to nothing, there are things that can be copied already:

1. **A test bench in plain sight.** Ideas that had spent years in minority languages, together and with a lot of people trying to break them.
2. **A compiler that explains what to do.** A message that says what is missing and where to put it is useful to a machine, and to a person on a Friday afternoon.
3. **The habit of showing defeats.** A table of what you lose is worth more than another one of what you win.
4. **The question.** When whoever writes never gets tired, which part of the work is in the way? You do not have to change languages to look at it. Timing your tests is enough.

## What can go wrong

- **Memory is not all safe yet.** Its checker "still accepts some unsafe programs". It is the main promise, and it is not kept so far.[^security]
- **Nobody from outside has gone over the cryptography.** They ask you themselves not to use it in production and to put one of the usual servers in front.[^security]
- **You have to trust a file.** Blood is compiled with Blood, so to start from nothing you need a program of theirs that weighs 49 MB. On Hacker News they asked for another way on the first day.[^hn]
- **You can copy it, but not help.** The code is open, and even so they take no changes from outside. Only issues.[^readme]
- **It depends on a single company.** And almost two out of three commits are by the same person.[^repo]
- **The announcement went further than the data.** "Faster than Rust" is a very short sentence for everything you have read above. They were told so on the first day too, and with less patience.[^hn]

> A language is written in twelve hours. Trust is not.

## So, do I try it?

For a small tool, a game or a rainy Saturday, yes. It is installed with one line and the compiler explains itself well. For something that other people depend on, not yet. Those who have tried it and those who make it agree on that.[^tests] Rust, Go and Zig are where they were.

If you only want to take one thing with you, take the question of the queue. Time your tests, see which ones run again when nothing has changed, and start there. You need no new language for that.

[^interview]: JP Caparas, [Seven takeaways from Kit Langton's interview on Blood](https://news.sulat.com/2026/12/24/kit-langton-blood-interview/), 24 December 2026, about the interview by Joel Hooks. Langton tells about the two weeks on X on 22 December, quoted by [the same site](https://news.sulat.com/2026/12/23/blood-compiler/).

[^repo]: [anomalyco/blood](https://github.com/anomalyco/blood) on GitHub, seen on 2 January 2027: 35,861 stars, 3,865 open issues and changes, and 5,180 of its 7,983 commits by Kit Langton.

[^readme]: Anomaly, [the front page of Blood](https://github.com/anomalyco/blood#readme), 2 January 2027.

[^announce]: JP Caparas, [Blood programming language ships its first program](https://news.sulat.com/2026/12/11/blood-language/), 11 December 2026, quoting Langton. The ten: Unison, Haskell, Scala, Rust, Zig, TypeScript, Koka, Elm, Swift and Lean.

[^ours]: Run for this article on 2 January 2027 on a Mac with Apple Silicon, with Blood 0.0.23 and Bloodshot 0.1.1. The example of the pages is from the front page of Blood.

[^security]: Anomaly, [the security policy of Blood](https://github.com/anomalyco/blood/blob/dev/.github/SECURITY.md), 2 January 2027.

[^memory]: [The Rust book](https://doc.rust-lang.org/book/ch04-00-understanding-ownership.html), [the guide to the garbage collector of Go](https://go.dev/doc/gc-guide) and [the reference of Zig](https://ziglang.org/documentation/master/#Lifetime-and-Ownership), 2 January 2027.

[^bgrep]: JP Caparas, [Blood programming language ships its first program](https://news.sulat.com/2026/12/11/blood-language/), with bgrep 0.1.5 and ripgrep 16, 11 December 2026.

[^bitdoze]: Bitdoze, [Blood programming language](https://www.bitdoze.com/blood-programming-language/), with bgrep 0.1.9 and ripgrep 15.1, 24 December 2026.

[^tests]: JP Caparas, [Testing Blood, the new language from OpenCode's makers](https://news.sulat.com/2026/12/23/blood-compiler/), with Blood 0.0.19, 23 December 2026. It also quotes what Langton and Raad posted.

[^benchmarks]: Anomaly, [the benchmarks of Blood](https://github.com/anomalyco/blood-benchmarks), with version 0.0.17. They call them exploratory themselves.

[^hn]: Thread on [Hacker News](https://news.ycombinator.com/item?id=51013015) from 22 December 2026. The voices are burntsushi, who is the author of ripgrep, stabbles and emnudge.

[^apps]: Anomaly, [the folder of apps of Blood](https://github.com/anomalyco/blood/tree/dev/apps), 2 January 2027.

[^bloodshot]: Anomaly, [the front page of Bloodshot](https://github.com/anomalyco/bloodshot#readme), 2 January 2027.

[^tfn]: Akansha Dimri, [OpenCode: the background story](https://techfundingnews.com/opencode-the-background-story-on-the-most-popular-open-source-coding-agent-in-the-world/), Tech Funding News, 13 January 2026.

[^aie]: [The profile of OpenCode at AI Engineer](https://ai.engineer/orgs/opencode), reviewed on 28 August 2026. It collects what the company said.

[^orgs]: [The repositories of Anomaly](https://github.com/anomalyco), 2 January 2027.
