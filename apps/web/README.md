# The website

Everything a visitor sees. Pages are written once, when building, and served as they are; the 3D map only runs when somebody asks for it.

```
src/
├── routes/      one file per address: loads data, sets the title, shows a page
├── home/        the front page
├── writing/     list and read articles
├── about/       career and way of working
├── making/      how the site is made
├── connect/     how to come in with an assistant, a reader or a program
├── privacy/     what happens with the data of a visitor
├── blueprint/   the drawing that draws itself, and the light that goes to what is read
├── world/       the 3D map
├── assistant/   the bar and Jen
├── agents/      the same pages, as Markdown
├── terminal/    what `curl bpaz.dev` gets
└── shared/      languages, theme, styles, headers and small pieces
```

Each folder is a slice: something a visitor can do. They do not import each other, and `pnpm boundaries` makes sure. Inside, `domain/` holds the rules as pure functions, with their tests next to them.

| Command                            | Does                                       |
| ---------------------------------- | ------------------------------------------ |
| `pnpm --filter @bpaz/web dev`      | Only the website, on http://localhost:3000 |
| `pnpm --filter @bpaz/web test:e2e` | Journeys on a computer, a phone and WebKit |

More: [architecture](../../docs/architecture/README.md), [performance](../../docs/architecture/performance.md) and [experience](../../docs/design/experience.md).
