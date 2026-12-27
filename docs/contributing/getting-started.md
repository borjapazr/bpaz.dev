# Getting started

## What you need

Only [mise](https://mise.jdx.dev). It brings the exact Node.js, pnpm and linters of this project, checks them against `mise.lock` and keeps them apart from the ones you already have.

```sh
brew install mise                  # or https://mise.jdx.dev/installing-mise.html
echo 'eval "$(mise activate zsh)"' >> ~/.zshrc
```

The second line is optional. With it, entering the folder is enough. Without it, write `mise exec --` before each command. **It lives in peace with asdf**: here the versions of `mise.toml` win, and outside nothing changes.

Two more things, only if you are going to need them: Chrome for `pnpm pictures` and `pnpm banner`, and [Blender](../design/blender.md) 5.3 to model.

## First time

```sh
git clone https://github.com/borjapazr/bpaz.dev.git && cd bpaz.dev
mise trust                         # you have read mise.toml and it is fine
mise run setup                     # tools, packages, hooks and test browsers
mise exec -- pnpm dev              # website on :3000, assistant on :3001
```

Drafts are visible in `pnpm dev` and never in what gets published. Jen works without a key: she searches. To hear her talk, `pnpm dev:claude` uses the Claude Code of your computer. To give her a model of her own, copy `apps/assistant/.env.example` to `apps/assistant/.env` and fill it in.

If you work with private material, create `.private-patterns` with one expression per line. The guard uses it to stop your own private data. It never goes into Git.

## Every day

| Command           | Does                                                                            |
| ----------------- | ------------------------------------------------------------------------------- |
| `pnpm dev`        | Everything running, with changes at once                                        |
| `pnpm dev:claude` | The same, and Jen talks with the Claude Code of your computer                   |
| `pnpm check`      | What CI checks, except the browser. Two seconds, and nothing if nothing changed |
| `pnpm build`      | The site as it will be published                                                |
| `pnpm start`      | Serves what was built                                                           |
| `pnpm test:e2e`   | Builds and runs the journeys. A bit over a minute                               |
| `pnpm test:watch` | Rules, while you write them                                                     |
| `pnpm lint:fix`   | Fixes what can be fixed alone                                                   |
| `pnpm pictures`   | Takes the pictures of the README again                                          |
| `pnpm banner`     | Makes its banner again, and the picture of shared links                         |

### Jen, from the inside

| Command       | Does                                                                                     |
| ------------- | ---------------------------------------------------------------------------------------- |
| `pnpm studio` | Opens Mastra Studio on http://localhost:4111: talk to her, see what she searches and why |
| `pnpm evals`  | Her exam, with the real model. With `-- --claude`, with the one of your computer         |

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
