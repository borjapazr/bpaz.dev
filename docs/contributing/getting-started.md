# Getting started

## What you need

| Tool    | Version      | How                                                              |
| ------- | ------------ | ---------------------------------------------------------------- |
| Node.js | 24           | `.node-version` says it to fnm, nvm, mise and Volta              |
| pnpm    | 12           | `corepack enable`. **pnpm 10 cannot start it by itself**         |
| Chrome  | Any recent   | Only for `pnpm pictures`                                         |
| Blender | 5.1 or later | Only to model. See [Agent tooling](agent-tooling.md#mcp-servers) |

## First time

```sh
git clone https://github.com/borjapazr/bpaz.dev.git
cd bpaz.dev
corepack enable
pnpm install          # also installs the Git hooks and prepares the articles
pnpm dev              # website on http://localhost:3000, assistant on 3001
```

If `pnpm --version` does not say 12, another tool such as asdf goes first in your `PATH`. Write `corepack pnpm` instead of `pnpm` and everything works the same, hooks included.

Drafts are visible in `pnpm dev` and never in what gets published. Jen works without a key: she searches. To give her a model, copy `apps/assistant/.env.example` to `apps/assistant/.env` and fill it in.

If you work with private material, create `.private-patterns` with one expression per line. The guard uses it to stop your own private data. It never goes into Git.

## Every day

| Command           | Does                                                       |
| ----------------- | ---------------------------------------------------------- |
| `pnpm dev`        | Everything running, with changes at once                   |
| `pnpm check`      | What CI checks, except the browser. A few seconds          |
| `pnpm build`      | The site as it will be published                           |
| `pnpm start`      | Serves what was built                                      |
| `pnpm test:e2e`   | Builds and runs the journeys. A bit over a minute          |
| `pnpm test:watch` | Rules, while you write them                                |
| `pnpm lint:fix`   | Fixes what can be fixed alone                              |
| `pnpm pictures`   | Takes the pictures of the README and of shared links again |

The first time that you run the journeys: `pnpm exec playwright install chromium webkit`.

## A change, from start to end

1. Find its requirement in [Requirements](../product/requirements/README.md), or add it.
2. A branch: `feat/web-15-rss`, `fix/nav-08-back-button`, `docs/…`.
3. Conventional commits in English: `feat(writing): add the feed (WEB-15)`. The hook checks the format.
4. Look at it by day and by night, on a computer and on a phone.
5. A lesson learnt goes to [Lessons](lessons.md). A decision that is hard to undo gets [its record](../architecture/decisions/README.md).
6. Pull request. CI has to be green.

## Recipes

**A new article.** Create `packages/content/articles/<slug>/es.md` with `title`, `summary`, `published`, `topic`, `emblem` and `draft: true`. It appears in `pnpm dev` as it is written. Remove `draft` to publish it. `gl.md` and `en.md` can come later: until then, the page says that it is only in Spanish.

**A new place on the map.** Add its id in `contracts/place-id.ts`. From there, the compiler asks for everything else: its text in three languages and its position and views in `map-data`.

**A new piece of the world.** Export it as GLB, pass it through `pnpm --filter @bpaz/world-tools optimise <in> <out>`, put it in `apps/web/public/world` and add its line in `apps/web/src/world/layers.ts`. The test says its weight.

**A new thing that Jen can do.** Add the action in `contracts/action.ts` with a description. The compiler points at the places that have to handle it.
