---
paths: ['apps/web/src/**/*.css', 'apps/web/src/**/*.tsx']
---

- `docs/design/system.md` is the design system. Read it before touching how something looks, and follow it: Borja asked for it.
- Letters `--t1` to `--t7`, spaces `--s1` to `--s8`, corners `--r1` to `--r4`, colours by name. No others.
- One distance between boxes (`--gutter`), one edge on a sheet, and the page together in the middle (`--page`).
- What is pointed at lights its sign and underlines its title. No boxes, no backgrounds, nothing that moves.
- Write the pixels of a laptop: the build makes them grow with the screen. Inside an SVG, say so with `/* In the units of the drawing */`.
- A page with a text uses `ReadingPage`. If it does not, there has to be a reason.
- Look at it at 320, 390, 760, 1080, 1470, 1920, 2560 and 3840 pixels, by day and by night, next to a page that was right.
- A change in a shared piece is a change in every page: look at all of them.
