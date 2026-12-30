# The design system

**How everything on the website looks, and the rules that nobody skips.** Borja asked for it on 29 December 2026, and for it to be always followed. [B] What each page does is in [Experience](experience.md), and how we write in [Content and voice](content-and-voice.md).

- [The idea](#the-idea) · [The values](#the-values) · [The page](#the-page) · [Any screen](#any-screen) · [Lines and marks](#lines-and-marks) · [What is pointed at](#what-is-pointed-at) · [Pieces](#pieces) · [Movement](#movement) · [The picture under the light](#the-picture-under-the-light) · [Before saying it is done](#before-saying-it-is-done) · [Who watches it](#who-watches-it)

## The idea

**A plan drawn in ink on white paper, and one light.** From that comes everything else:

1. **Ink and paper.** Two colours, and lines instead of boxes. If something needs a box to be seen, something else is wrong.
2. **Yellow is the light.** It says _look here_ or _this is the one_. Never decoration, and never a border.
3. **One edge.** On a sheet everything begins at the same line: sign, title, text, tables, code and pictures.
4. **One distance.** What is between two boxes is the same in every direction.
5. **Nothing moves by itself, and nothing pushes.** Pointing at something changes how it looks, not where it is.
6. **Few things, few times.** Two marks on a page are worth more than ten.
7. **By hand, but not careless.** What is drawn by hand is whole, and in its place.
8. **The same on any screen.** The proportions are of the design, and not of the laptop where it was made.

## The values

They are in [`global.css`](../../apps/web/src/shared/styles/global.css), and nowhere else.

### Colours

| Name             | By day           | By night  | For                                               |
| ---------------- | ---------------- | --------- | ------------------------------------------------- |
| `--paper`        | `#f1f5fb`        | `#0e2b7c` | The background, which is the sheet of the drawing |
| `--paper-raised` | `#fff`           | `#143591` | What is on top of it: a sheet, a panel, a field   |
| `--ink`          | `#15389b`        | `#f3f7ff` | Titles, links, borders and signs                  |
| `--text`         | `#0e2256`        | `#f3f7ff` | What is read                                      |
| `--text-soft`    | `#46578c`        | `#c3d2fb` | What goes with it: a date, a caption              |
| `--line`         | Ink, almost gone | The same  | What separates                                    |
| `--sun`          | `#ffcd2e`        | The same  | The light. With `--on-sun` over it                |

A new colour is not added: it is one of these, or a mix of two with `color-mix`. The ones of a drawing (Jen, the parchment, the map) belong to the drawing. The four of her feathers, `--plume-…`, are only for what she says while she says it.

### Letters

**Piazzolla 900** (`--display`) for titles, and **Bricolage Grotesque** (`--body`) for everything else.

| Name   | Pixels | For                                                               |
| ------ | ------ | ----------------------------------------------------------------- |
| `--t1` | 14     | A label, the foot, a button inside something                      |
| `--t2` | 15     | A date, a caption, a note                                         |
| `--t3` | 16     | A list, the bar                                                   |
| `--t4` | 17     | The usual one                                                     |
| `--t5` | 20     | The title of something in a list, and what is written on a button |
| `--t6` | 24     | A name                                                            |
| `--t7` | 28     | Each part of a text                                               |

A title of a page and the text of an article grow with the screen, with `clamp()`. A line of text has about 68 letters (`--measure`), whatever the screen.

### Spaces, corners and times

| Spaces | `--s1` | `--s2` | `--s3` | `--s4` | `--s5` | `--s6` | `--s7` | `--s8` |
| ------ | ------ | ------ | ------ | ------ | ------ | ------ | ------ | ------ |
| Pixels | 4      | 8      | 12     | 16     | 24     | 32     | 48     | 72     |

**What is inside goes closer than what is outside**: a title to its text less than a part to the next one.

| Corners | `--r1` 4 | `--r2` 6         | `--r3` 8           | `--r4` 12        |
| ------- | -------- | ---------------- | ------------------ | ---------------- |
| For     | A mark   | A piece of paper | Something to press | A panel, the bar |

A change of colour takes 0.25 s. Something that comes and goes, 0.35 s. Over half a second there has to be a reason, and it is written in [Experience](experience.md#transitions).

## The page

```
        ┌ name ─────────────────────────── languages ┐      ← --gutter over and under them
 margin │ ┌ sheet ─────────────────┐ ┌ its parts ──┐ │ margin
        │ │ edge │  text  │ edge   │ │             │ │
        │ └────────────────────────┘ └─────────────┘ │
        └──────────── --page, in the middle ─────────┘
```

| What              | How                                                                                                                                       |
| ----------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| The whole         | `--page`: sheet, gutter and list. **It stays together and in the middle**, and what a big screen leaves is at both sides, for the drawing |
| The top           | The name begins where the sheet does, and the languages end where the list does                                                           |
| The gutter        | `--gutter`, 24 on a computer and 12 on a phone: over the languages, under them, and between the sheet and its list                        |
| The sheet         | The text and two equal edges. There is one size, and no option to ask for another                                                         |
| The list of parts | 332 wide, which is where its lines fit whole. A line goes down as one reads. Only if the page has several                                 |
| The drawing       | Under the list, and at both sides. The light goes to what is being read, and never under a text                                           |

It is one component, [`ReadingPage`](../../apps/web/src/shared/ui/ReadingPage.tsx). A new page uses it and has all of this without asking for anything: `parts` for its list and `ReadingText` for a long text. **A page that looks different is a page that does not use it.**

**Over the title of an article** there is one line, as in a newspaper: the sign of its buoy, the date and the minutes. It was hanging in the margin, and there it was of nobody.

## Any screen

**The styles are written in the pixels of a laptop, and the build turns them into proportions** ([`in-proportion.ts`](../../apps/web/build/in-proportion.ts)). They are parts of one letter, the one of `html`, which is 16 pixels up to a screen of 1470 and grows with it from there on. So a 4K screen, or a laptop with the page made smaller, shows the same composition, and not a small page lost in the middle.

| Screen                          | What happens                                                                                                              |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| Up to 760                       | A phone: one column, 20 at each side, the bar with five drawings, panels that come from below                             |
| Up to 1080                      | A tablet: one column in the middle, without the list                                                                      |
| Up to 1470                      | A computer: the page is as wide as the screen, with its margins                                                           |
| From there on                   | Everything grows together, more slowly than the screen: 78% of it at 1920, 71% at 2560, 66% at 3840                       |
| Wide and not high               | It grows with the height too, or there would be three lines on the screen                                                 |
| A phone lying down, or very low | The bar and the panels of a phone, lower. The name in one line, and the way in always over the bar. The drawing gives way |
| A phone with a notch            | The map and the drawing go to the edges. What is read or pressed keeps out of it: `--notch-start`, `--notch-end`          |

### The plan

**It is the map, drawn.** [`draw-plan.ts`](../../tools/world/src/draw-plan.ts) looks at the pieces of the map from the camera of its photograph and draws what a hand would draw, so what the light shows is exactly what was under it. When the map changes, `mise run world:plan` draws it again, in five seconds.

- **A sketch, and not a tracing.** The shape of a house has a line, and its tiles have none. Where ten lines would be a stain, one is drawn.
- **The weight says what matters.** The coast and what ends a shape have more ink and a thicker line; what is inside, or far away, less. The lines of depth are the faintest. The eight inks are in [`draw-lines.ts`](../../apps/web/src/blueprint/draw-lines.ts).
- **It is seen without looking for it, and it never fights with a text.** Try it by day and by night, on a phone too, before changing an ink.
- **Two names are always read**: Inditex and Plexus. Whole, with the edge of their board, and with nothing of what is behind: [`signs.ts`](../../tools/world/src/plan/signs.ts). When the board was missing and its letters were in pieces, the sign seemed to jump to another place as soon as the light went over it.
- **The pen uncovers the plan, it does not paint it.** What is seen while it draws has the ink that it will have at the end. Painting stretch over stretch left a drawing that was darker, and that got lighter at once when the hand stopped.

**What is at both sides of a page on a big screen is the plan**, that goes on. At the left there is open sea, with who works on it: boats of six trades, mussel rafts and the lines of depth. They are the boats of the map, seen from the camera of the plan and drawn with its same strokes, so they draw themselves with the rest. Borja did not like the first try, a nautical chart with its rose of the winds: it was well drawn, and it was not of this drawing. It weighs 4 KB, and only a screen with room at the sides downloads it.

- **Write pixels, as always.** One or two stay as they are: a line of 1.4 pixels is a blurred line.
- **Inside a drawing a pixel is of the drawing.** It already grows whole. Its strokes and hinges are known by their name, and any other measure needs a comment: `/* In the units of the drawing */`. When this was not so, the head of Jen came off.
- **What is measured in code** and compared with something written there multiplies it by [`proportion()`](../../apps/web/src/shared/stage/proportion.ts).
- **The name of the home page grows with the height**, little by little, and leaves over it as much air as there is under the button. With a jump at 860 pixels, on a laptop of 14 inches it was stuck to the top.
- **On paper** there is only what is read, in ink and on white, whatever the theme was. Each piece says in its own styles what it does there: the bar, the languages, the drawing and the lists of parts go away.
- **With very little height**, which is a phone lying down, one with its keyboard out or a page four times bigger, what stands on top of something goes inside of it.
- **What gets to the edges of a phone is of the page**, and not fixed: the map, the veil behind a window, [`veil.ts`](../../apps/web/src/shared/ui/veil.ts), and what a sheet has under it. An iPhone cuts the rest, or paints it with one colour.
- **What a phone is** has one definition, for the styles and for the code: `(width <= 760px), (height <= 520px)`, in [`on-phone.ts`](../../apps/web/src/shared/ui/on-phone.ts). Lying down it was a computer in Safari and a stretched phone in Chrome.
- **Jumps**: 760 and 1080 for the page. Before adding another one, let things wrap, or use `clamp()`.
- **What has the focus is never under the bar**: `scroll-padding` on the page.
- **A name is not translated**: `translate="no"` on _Borja Paz_ and on every program, or a browser reads _Borja Peace_.
- An address or the name of a file has no spaces. `overflow-wrap: anywhere`, or it leaves a small phone.

## Lines and marks

A line under some words says something, so the same one cannot say two things, nor two say the same:

| What it is                             | What it says                                           | How                                                                                                                                                                                                    |
| -------------------------------------- | ------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| A straight line **in ink**             | It leads somewhere                                     | `--link-line`, `--link-gap`. Also on the parchment and in what Jen says                                                                                                                                |
| A straight line **in yellow**          | This one is chosen                                     | `--chosen-line`, `--chosen-gap`: the language, the topic of the articles                                                                                                                               |
| A stroke of a **felt pen**             | Here begins another part                               | Under each `h2` of a sheet, from its first letter to the last one                                                                                                                                      |
| Under the **light**                    | Remember these two or three words                      | `:light[…]`. What a visitor selects looks the same                                                                                                                                                     |
| A **circle** made by hand              | Notice this number, or these two words                 | `:circle[…]` in a text, and [`Circled`](../../apps/web/src/shared/ui/Circled.tsx) on the pages that are not Markdown. One in each part, two or three in a page. It takes the comma that comes after it |
| Its own letter, on **tinted paper**    | It is written like this: a command, a file, an address | A `code` in a text. Never in bold too. A list of commands is a table, and not a sentence                                                                                                               |
| A line of ink made by hand, in the bar | You are here                                           | Only in the bar                                                                                                                                                                                        |
| A small **tab** with a number          | Somebody said it, and this is who                      | One card for all of them, next to its number                                                                                                                                                           |

**They are always whole.** Nothing is half drawn because of where the page is. One was, and it looked like a mistake.

## What is pointed at

**Its sign lights up, and its title shows the line of a link.** In a list of articles the sign is the drawing, and in a list of years, the year. Class `pointed` for the title.

- No box, no other background, nothing that steps aside. There was one, and the date ended out of it.
- The same with the keyboard, and `:focus-visible` puts its line of ink around.
- With a finger nobody points: what matters is never only there.

## Pieces

| Piece                        | Rules                                                                                                                                                                                                                      |
| ---------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **The main button**          | A brush stroke with a window onto the coloured map. One on each screen, and it is the last thing of its section                                                                                                            |
| **The quiet one**            | A link next to it. On a phone it goes with the text that it talks about, over the button                                                                                                                                   |
| **A sheet**                  | Border of pottery at the top, white paper, ink around                                                                                                                                                                      |
| **A source**                 | A card without decoration under its number, inside the screen, with no arrow. It opens by pointing, with the keyboard and with a finger, and a finger only closes what a finger opened. Escape sends it away (WCAG 1.4.13) |
| **A box in a text**          | A stroke at its side, in ink for what is said by the way and in yellow for what can go wrong                                                                                                                               |
| **Big numbers**              | Three or four, side by side, between two lines                                                                                                                                                                             |
| **Jen**                      | On the bar, at the end that covers least. Her window is a sheet too, with a smaller pottery and the list of the articles, and closes when the screen is going to change side                                               |
| **An instrument of the map** | White, on the corner that it has. It folds                                                                                                                                                                                 |

## Movement

- It says where something comes from. If it says nothing, there is none.
- What is read never moves on its own.
- With less movement asked for, everything is in its place from the start.
- Changing side, everything that is over the page goes first: the screen is for the change.

## The picture under the light

It is a photograph of the map, taken by Blender from the same camera as the drawing. **Each screen gets the one that it can show**, and no more:

| What                     | Pixels for each unit of the sheet | Who downloads it                                                                  | Weight                   |
| ------------------------ | --------------------------------- | --------------------------------------------------------------------------------- | ------------------------ |
| The whole country        | 1.5                               | Everybody, when the page is quiet                                                 | 370 KB, and 220 the east |
| The country in 16 pieces | 3.2                               | A screen that shows more than that, and only the pieces where the light **stops** | 25 to 130 KB each        |
| A close-up               | 5                                 | Who reads about that place                                                        | 25 to 90 KB              |
| A close-up, in big       | 8.7                               | The same, on a big screen of double density                                       | 60 to 200 KB             |

A phone never asks for the pieces, nor does who saves data or has a slow connection. Which ones are needed is decided in [`tiles.ts`](../../apps/web/src/blueprint/domain/tiles.ts), and nine are kept at most.

## Before saying it is done

1. By day and by night.
2. At 320, 390, 760, 1080, 1470, 1920, 2560 and 3840 pixels, and a phone lying down.
3. With the page made smaller (50%) and bigger (200%).
4. In the three languages: Galician is the longest one.
5. With a mouse, with the keyboard and with a finger.
6. **Next to a page that was right**, one beside the other. What a shared piece breaks is seen there.

## Who watches it

| What                                                                             | Where                                                                             |
| -------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| Letters, corners, colours and jumps are of the system                            | [`design-system.test.ts`](../../apps/web/src/shared/styles/design-system.test.ts) |
| Nothing is cut, out of the screen nor over something else, on twelve screens     | [`any-screen.spec.ts`](../../apps/web/e2e/any-screen.spec.ts)                     |
| The page begins and ends where its top does, with one distance and in the middle | [`reading.spec.ts`](../../apps/web/e2e/reading.spec.ts)                           |
| Pointing at something moves nothing                                              | [`any-screen.spec.ts`](../../apps/web/e2e/any-screen.spec.ts)                     |
| Measures become proportions, and drawings do not                                 | [`in-proportion.test.ts`](../../apps/web/build/in-proportion.test.ts)             |

If a rule gets in the way of something good, the rule changes here first, and then everywhere.
