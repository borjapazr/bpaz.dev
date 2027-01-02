# Deployment

**On the air since 31 December 2026.** Here is how to put it on the air from nothing, how a new version is made and how to go back. It is written for the server of today, and the site is not tied to it: what it needs from whoever hosts it, whoever they are, is in [Providers](providers.md).

```
Cloudflare ── Caddy ── app:3000 ─┬─ the website   pages, drawing and world
                                 └─ Jen           /api and /.well-known
```

**One image has everything**: `ghcr.io/borjapazr/bpaz.dev`. It opens one port, is told what it needs with variables and works with none of them. It carries Node.js and three folders: no shell, no package manager and no `node_modules`. Why one: [0024](../architecture/decisions/0024-one-image-with-everything.md).

What is needed for it is in [`infra/`](../../infra): `Dockerfile`, `start.mjs`, `compose.yaml` and `Caddyfile`. CI builds it on every pull request, starts it without permission to write or to do anything special, asks the website and Jen for something, and goes through its pages with a browser.

## From nothing, step by step

How it was done on the first day, and how it would be done again. All together, so that nothing is left behind. Each line is explained further down.

| #   | What                                                                                                  | It is right when                                           | Who             |
| --- | ----------------------------------------------------------------------------------------------------- | ---------------------------------------------------------- | --------------- |
| 1   | A key for Jen in the console of Claude, with a **monthly limit**                                      | It is kept somewhere safe, and in no chat                  | Borja           |
| 2   | [`pnpm release`](#a-new-version)                                                                      | `1.0.0` is in GitHub, with its image                       | When he says so |
| 3   | The server: Docker, a firewall with 22, 80 and 443, SSH only with keys                                | `docker run --rm hello-world` says hello                   | Both            |
| 4   | [The files](#publish) in the server, and the `.env` with the version and the key                      | `docker compose config` does not complain                  | Both            |
| 5   | Cloudflare: `bpaz.dev` and `www` to the server, **with the cloud in grey** for now                    | `dig +short bpaz.dev` gives the address of the server      | Borja           |
| 6   | `docker compose up --detach --wait`                                                                   | `https://bpaz.dev` opens, with a certificate made by Caddy | Both            |
| 7   | [Cloudflare](cloudflare.md): the cloud in orange, SSL in **Full (strict)**, and the rest of its table | `curl -sI https://bpaz.dev/es` says `server: cloudflare`   | Borja           |
| 8   | The firewall of the server: 80 and 443 **only from Cloudflare**                                       | The address of the server, by itself, does not answer      | Both            |
| 9   | [Check it](#check-it), and on a phone                                                                 | Everything there says what it has to                       | Both            |
| 10  | The variable `SITE` in GitHub                                                                         | The check of Monday, started by hand, is green             | Both            |
| 11  | [So that it is found](search-engines.md#the-first-time)                                               | Google says that it has read the map of the site           | Borja           |

The cloud goes in grey first because Caddy asks for its certificate through the door 80, and with Cloudflare in the middle and its strict mode there would be nothing to check yet.

## The variables

None is needed for the site to work. The first two are for Jen to talk, and without them she looks in her notes.

| Variable                              | What for                                                             | If it is not there              | Secret  |
| ------------------------------------- | -------------------------------------------------------------------- | ------------------------------- | ------- |
| `JEN_MODEL`                           | Her model, as `provider/name`: `anthropic/claude-haiku-5-5`          | She searches, and does not talk |         |
| `ANTHROPIC_API_KEY`                   | The key of that provider                                             | The same                        | **Yes** |
| `JEN_DOLLARS_PER_DAY`                 | What she can spend in a day, among everybody                         | 0.35                            |         |
| `JEN_QUESTIONS_PER_DAY`               | For each visitor                                                     | 20                              |         |
| `JEN_QUESTIONS_PER_MINUTE`            | For each visitor                                                     | 4                               |         |
| `JEN_QUESTIONS_AT_ONCE`               | How many she answers at the same time, among everybody               | 6                               |         |
| `CALLS_PER_MINUTE`                    | Calls to any door of the assistant, for each visitor                 | 60                              |         |
| `CALLS_PER_MINUTE_OF_EVERYBODY`       | The same, all together                                               | 1200                            |         |
| `JEN_INPUT_PRICE`, `JEN_OUTPUT_PRICE` | Dollars for a million tokens of that model, to count what she spends | 0.10 and 0.50                   |         |
| `FORECAST`                            | With `off`, nobody is asked what the weather is like in Santiago     | It is asked, four times a day   |         |
| `PORT`                                | The door                                                             | 3000                            |         |

The keys of the sounds and the music are only for the computer where they are made, and Cloudflare needs none.

There is one volume, `/data`, with the counters of the day. It can be lost. Everything else is in the image: pages, map, trailer and recordings.

## Before the first time

- [ ] Tried on a real phone, on a real Safari and on a laptop without its own graphics card
- [ ] A Hetzner server with Docker, a firewall with only 80, 443 and SSH, and SSH only with keys
- [ ] In Cloudflare: SSL in "Full (strict)", and the firewall of the server accepting web traffic **only from Cloudflare**
- [ ] In Cloudflare: **Web Analytics** for `bpaz.dev`, with [its settings](cloudflare.md)
- [ ] In Cloudflare: the [rate rule](cloudflare.md) for `/api/`
- [ ] A key for Jen with a monthly limit, if she is going to talk. It is the last wall: whatever happens here, nobody spends more than that

## What is in the registry

| Name                     | What it is                                                   | Who puts it there                  |
| ------------------------ | ------------------------------------------------------------ | ---------------------------------- |
| `edge`                   | The last thing in `main` that has passed every check         | CI, by itself, with each change    |
| `sha-<commit>`           | The same, of one commit in particular                        | CI, by itself                      |
| `1.0.0`, `1.0`, `latest` | A version. **It is the image that was tried, with its name** | `pnpm release`, when Borja says so |

They are for Intel and ARM, with the list of what is inside and where it was made. They are public, as this repository is, and weigh about 153 MB: a server brings them without saying who it is. None of this deploys anything.

## A new version

```sh
pnpm release:next     # which one would it be, and what it brings. It changes nothing
pnpm release          # makes it
```

Nobody chooses the number. [semantic-release](https://semantic-release.org) reads the commits since the last version, as [`release.config.mjs`](../../release.config.mjs) says:

| In the commits                                      | Version           |
| --------------------------------------------------- | ----------------- |
| `fix:`, `perf:`                                     | 1.0.0 → **1.0.1** |
| `feat:`                                             | 1.0.0 → **1.1.0** |
| `feat!:`, or `BREAKING CHANGE:` in the text         | 1.0.0 → **2.0.0** |
| Only `docs:`, `test:`, `chore:`, `refactor:`, `ci:` | None              |

The first one is 1.0.0. `pnpm release` starts [`release.yml`](../../.github/workflows/release.yml), and the **Run workflow** button of [its page](https://github.com/borjapazr/bpaz.dev/actions/workflows/release.yml) does the same. It works only on `main` and only if CI has passed there. It leaves:

1. The tag and [a page with what is new](https://github.com/borjapazr/bpaz.dev/releases).
2. The image that CI made of that commit, now also called `1.0.0`, `1.0` and `latest`. Nothing is built again: what goes out is what was tried.

It deploys nothing: that is the next step, and somebody does it. If its last step fails, **Re-run failed jobs** does it again from the same tag. Why this tool: [0025](../architecture/decisions/0025-versions-that-write-themselves.md).

Both use `gh`, the program of GitHub, with its session open. `release:next` is for `main`, up to date.

## Publish

```sh
mkdir bpaz && cd bpaz
for file in compose.yaml Caddyfile .env.example; do
  curl --fail --remote-name "https://raw.githubusercontent.com/borjapazr/bpaz.dev/main/infra/$file"
done
cp .env.example .env && chmod 600 .env     # the version, the key and the limits of Jen
docker compose up --detach --wait
```

For another version, change `VERSION` in `.env` and say `docker compose up --detach --wait` again. **Nobody notices**: whoever is inside is answered before the old one goes, and whoever comes meanwhile waits less than a second. It has been tried with somebody asking for a page ten times a second. Written there, the server comes back with the same one after a restart, and the end of each page says it: whoever writes their own compose gives `VERSION` to the container too. Whoever has the whole repository can also build it, without the registry: `docker compose up --build`.

**If the server already has a Caddy**, or anything else in front, only the image is needed:

```sh
docker run --detach --name bpaz --restart unless-stopped --init --read-only --tmpfs /tmp \
  --cap-drop ALL --env-file .env --volume bpaz:/data --log-driver journald \
  --publish 127.0.0.1:3000:3000 ghcr.io/borjapazr/bpaz.dev:latest
```

And in its `Caddyfile`, what [ours](../../infra/Caddyfile) has: the options of the top, with [what it does not write](logs.md), and the block of `bpaz.dev`, with `localhost:3000` where it says `app:3000`. The two lines that begin with `lb_try` are the ones that make people wait while a version changes. The port is only for that computer. **Whoever is in front has to write `X-Visitor-Address`**: the limits of Jen believe it.

What goes wrong there, tried on 31 December 2026 with a Caddy that already had other sites:

- **A piece with security headers for every site writes over the ones of this one**, and nothing is seen: the page is the same with less protection. `header ?Content-Security-Policy "…"` only writes it where there is none. One line for each header: several in the same block are written all or none.
- **The address of a visitor has to come from `CF-Connecting-IP`**, with `client_ip_headers` and `trusted_proxies_strict`, as in ours. The usual one, `X-Forwarded-For`, begins with what the visitor wants to say.
- **`www` falls in the block of `*.bpaz.dev`** if there is one, and there somebody has to send it on.
- **`denied` when bringing the image**, that is public, is an old session of that server in `ghcr.io`. `DOCKER_CONFIG=$(mktemp -d) docker pull …` asks as nobody, and touches nothing.

## Go back

The previous number in `VERSION`, and once more:

```sh
docker compose up --detach --wait
```

## Check it

```sh
pnpm check:host --ask --knock     # everything that it needs from whoever hosts it, and Jen
curl https://bpaz.dev/version.json
```

[What it asks, and why](providers.md#look-at-it-from-outside). And open it on a phone. Then, in _Settings → Secrets and variables → Actions → Variables_ of the repository, `SITE` with `https://bpaz.dev`: [every Monday](../architecture/testing.md#every-monday) a browser will go through it.

## Details that matter

- **Caddy writes the address of the visitor**, taking it from Cloudflare and from nobody else. Without that, everybody would share the same limit, or anybody could skip it.
- **Files with a hash in their name are kept for a year, and the ones of the world, the drawing, the trailer and the shared links say which version they are in their address.** Nothing has to be purged.
- **The only thing with memory is `/data`**, with counters of the day. It can be lost.
