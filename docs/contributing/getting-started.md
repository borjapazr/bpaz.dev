# Getting started

## What you need

Only [mise](https://mise.jdx.dev). It brings the exact Node.js, pnpm and linters of this project, checks them against `mise.lock` and keeps them apart from the ones you already have.

```sh
brew install mise                  # or https://mise.jdx.dev/installing-mise.html
echo 'eval "$(mise activate zsh)"' >> ~/.zshrc
```

The second line is optional. With it, entering the folder is enough. Without it, write `mise exec --` before each command. **It lives in peace with asdf**: here the versions of `mise.toml` win, and outside nothing changes.

Two more things, only if you are going to need them: Chrome, that is one of the seven browsers of `pnpm test:e2e` and takes the pictures of `pnpm pictures` and `pnpm banner`, and [Blender](../design/blender.md) 5.3 to model.

**Nothing is asked for to work on the website**: no key and no variable. [`.env.example`](../../.env.example) explains the ones there are, such as where Blender is or the key of who makes the sounds.

## First time

```sh
git clone --filter=blob:none https://github.com/borjapazr/bpaz.dev.git && cd bpaz.dev
mise trust                         # you have read mise.toml and it is fine
mise run setup                     # tools, packages, hooks and test browsers
mise exec -- pnpm dev              # website on :3000, assistant on :3001
```

`--filter=blob:none` brings every commit, and of the pictures, films and models only the ones of today: the ones of the past come if somebody looks at them. Without it, it is almost five times bigger.

Drafts are visible in `pnpm dev` and never in what gets published. Jen works without a key: she searches. To hear her talk, `pnpm dev:claude` uses the Claude Code of your computer. To give her a model of her own, copy `apps/assistant/.env.example` to `apps/assistant/.env` and fill it in.

If you work with private material, create `.private-patterns` with one expression per line. The guard uses it to stop your own private data, also inside of models, pictures and sounds. It never goes into Git. **What is seen in a picture the guard cannot know**: it names each new one when it is committed, and it is opened and looked at before it is pushed.

## Two commands, and when each one

- **`pnpm` is to work with the code**: to start it, to check it, to build it and to measure it. It is what CI runs, and it is in `package.json`.
- **`mise run` is to get ready and to make what is not code**: the tools of this computer, [the map](../../art/README.md), [the sounds](../../tools/README.md#sounds) and [the trailer](../design/trailer.md). Nobody needs it to work on the website. `mise tasks` says all of them, and they are in `mise.toml`.

Whatever you run with either of them uses the versions of `mise.toml`.

## Every day

| Command            | Does                                                                                                                                                                  |
| ------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm dev`         | Everything running, with changes at once                                                                                                                              |
| `pnpm dev:claude`  | The same, and Jen talks with the Claude Code of your computer                                                                                                         |
| `pnpm check`       | What CI checks, except the browser. Two seconds, and nothing if nothing changed                                                                                       |
| `pnpm build`       | The site as it will be published                                                                                                                                      |
| `pnpm start`       | Serves what was built                                                                                                                                                 |
| `pnpm test:e2e`    | Builds and runs the journeys in the seven browsers, two at a time. Twenty minutes: for one of them, `pnpm --filter @bpaz/web exec playwright test --project computer` |
| `pnpm test:watch`  | Rules, while you write them                                                                                                                                           |
| `pnpm lint:fix`    | Fixes what can be fixed alone                                                                                                                                         |
| `pnpm sweep:pages` | Every page on every screen, looking for what is cut or over something else. With `pnpm preview:phone` in another terminal                                             |
| `pnpm sweep:map`   | The same, with everything that opens over the map                                                                                                                     |
| `pnpm measure`     | What the map costs, place by place, and if a visit leaves something in memory                                                                                         |
| `pnpm pictures`    | Takes the pictures of the README again                                                                                                                                |
| `pnpm banner`      | Makes its banner again, and the picture of shared links                                                                                                               |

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

[How each thing is changed](changes.md) says what to touch, what to look at and what has already gone wrong, for a text, a page, a place, a piece of the world, something that moves, a secret, a sound or something that Jen can do. A new article has [its own guide](articles.md).
