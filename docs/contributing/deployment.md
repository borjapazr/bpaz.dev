# Deployment

**Nothing has been deployed yet.** bpaz.dev still shows the previous page, and the image is in the registry since 28 December 2026. These are the steps for the day Borja says so.

```
Cloudflare ── Caddy ── app:3000 ─┬─ the website   pages, drawing and world
                                 └─ Jen           /api and /.well-known
```

**One image has everything**: `ghcr.io/borjapazr/bpaz.dev`. It opens one port, is told what it needs with variables and works with none of them. It carries Node.js and three folders: no shell, no package manager and no `node_modules`. Why one: [0024](../architecture/decisions/0024-one-image-with-everything.md).

What is needed for it is in [`infra/`](../../infra): `Dockerfile`, `start.mjs`, `compose.yaml` and `Caddyfile`. CI builds it on every pull request, starts it without permission to write or to do anything special, asks the website and Jen for something, and goes through its pages with a browser.

## The first day, step by step

All together, so that nothing is left behind. Each line is explained further down.

| #   | What                                                                                                | It is right when                                           | Who             |
| --- | --------------------------------------------------------------------------------------------------- | ---------------------------------------------------------- | --------------- |
| 1   | A key for Jen in the console of Claude, with a **monthly limit**                                    | It is kept somewhere safe, and in no chat                  | Borja           |
| 2   | [`pnpm release`](#a-new-version)                                                                    | `1.0.0` is in GitHub, with its image                       | When he says so |
| 3   | The server: Docker, a firewall with 22, 80 and 443, SSH only with keys                              | `docker run --rm hello-world` says hello                   | Both            |
| 4   | [The files](#publish) in the server, and the `.env` with the version and the key                    | `docker compose config` does not complain                  | Both            |
| 5   | Cloudflare: `bpaz.dev` and `www` to the server, **with the cloud in grey** for now                  | `dig +short bpaz.dev` gives the address of the server      | Borja           |
| 6   | `docker compose up --detach --wait`                                                                 | `https://bpaz.dev` opens, with a certificate made by Caddy | Both            |
| 7   | [Cloudflare](#cloudflare): the cloud in orange, SSL in **Full (strict)**, and the rest of its table | `curl -sI https://bpaz.dev/es` says `server: cloudflare`   | Borja           |
| 8   | The firewall of the server: 80 and 443 **only from Cloudflare**                                     | The address of the server, by itself, does not answer      | Both            |
| 9   | [Check it](#check-it), and on a phone                                                               | Everything there says what it has to                       | Both            |
| 10  | The variable `SITE` in GitHub                                                                       | The check of Monday, started by hand, is green             | Both            |
| 11  | [So that it is found](#so-that-it-is-found)                                                         | Google says that it has read the map of the site           | Borja           |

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

There is one volume, `/data`, with the counters of the day. It can be lost. Everything else is in the image: pages, map, trailer and [recordings](#the-recordings-of-the-map).

## Before the first time

- [ ] The [open questions](../product/open-questions.md#before-publishing) that block it have an answer
- [ ] Tried on a real phone, on a real Safari and on a laptop without its own graphics card
- [ ] A Hetzner server with Docker, a firewall with only 80, 443 and SSH, and SSH only with keys
- [ ] In Cloudflare: SSL in "Full (strict)", and the firewall of the server accepting web traffic **only from Cloudflare**
- [ ] In Cloudflare: **Web Analytics** for `bpaz.dev`, with [its settings](#cloudflare)
- [ ] In Cloudflare: the [rate rule](#cloudflare) for `/api/`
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

And in its `Caddyfile`, what [ours](../../infra/Caddyfile) has: the options of the top, with [what it does not write](#what-has-happened), and the block of `bpaz.dev`, with `localhost:3000` where it says `app:3000`. The two lines that begin with `lb_try` are the ones that make people wait while a version changes. The port is only for that computer. **Whoever is in front has to write `X-Visitor-Address`**: the limits of Jen believe it.

What goes wrong there, tried on 31 December 2026 with a Caddy that already had other sites:

- **A piece with security headers for every site writes over the ones of this one**, and nothing is seen: the page is the same with less protection. `header ?Content-Security-Policy "…"` only writes it where there is none. One line for each header: several in the same block are written all or none.
- **The address of a visitor has to come from `CF-Connecting-IP`**, with `client_ip_headers` and `trusted_proxies_strict`, as in ours. The usual one, `X-Forwarded-For`, begins with what the visitor wants to say.
- **`www` falls in the block of `*.bpaz.dev`** if there is one, and there somebody has to send it on.
- **`denied` when bringing the image**, that is public, is an old session of that server in `ghcr.io`. `DOCKER_CONFIG=$(mktemp -d) docker pull …` asks as nobody, and touches nothing.

## Cloudflare

The free plan is enough, and no key of it goes anywhere: neither in the code nor in the variables of the server. The domain is already there. It can be done by hand or by an agent, with [its MCP server](agent-tooling.md#cloudflare). The only thing in the code is a permission in [`headers.ts`](../../apps/web/src/shared/headers.ts).

| Where                      | What                                                                                             | Why                                                                                                                                                                                             |
| -------------------------- | ------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| DNS                        | `bpaz.dev` and `www` to the new server, **proxied** (the orange cloud)                           | Without it there is neither protection nor analytics                                                                                                                                            |
| SSL/TLS                    | **Full (strict)**, once Caddy has its certificate                                                | Also the way to the server is encrypted, and checked. Before the certificate it would be an error                                                                                               |
| Caching, Browser Cache TTL | **Respect Existing Headers**. With other sites in the zone, [a rule](#only-for-this-site)        | If not, it makes longer what the site asks for                                                                                                                                                  |
| Caching, once              | Purge everything on the day of the change                                                        | Nothing of the old page may be left                                                                                                                                                             |
| Web Analytics              | Add `bpaz.dev` and choose **Enable**, not "excluding visitor data in the EU"                     | By default the visits from Europe are not counted, and most of them will be from here                                                                                                           |
| Caching, one rule          | What begins with `/world/`, **eligible for cache**, with the times of the origin                 | It does not know what a `.glb` is, and asks the server for the map in every visit. Near the visitor each piece comes in less than half of the time                                              |
| Security, rate limiting    | One rule: path begins with `/api/`, **more than 50 calls in 10 seconds** from one address, block | The free plan has [one rule](https://developers.cloudflare.com/waf/rate-limiting-rules/), of ten seconds. The assistant has its own limits: this one stops a flood before it gets to the server |
| Bots                       | Agents and search allowed                                                                        | This site wants them. A new domain has them allowed, but have a look                                                                                                                            |
| Speed                      | Rocket Loader **off**                                                                            | It changes the scripts of the page, and our security policy would stop it                                                                                                                       |

**All of this is for the whole zone**, and so for every subdomain. The rule of the free plan cannot look at the name of the site: if another one has an `/api/` too, write `/api/agent` in it, which is the one that costs money.

And what must not be there:

- **A rule that caches everything.** The same address is HTML for people and Markdown for agents, and only the server knows who asks. By default Cloudflare keeps neither pages nor JSON, and that is right. **A cache rule makes what it matches eligible, even if it only talks about browsers**: ours was for the whole site and the pages began to be kept. In `curl -sI https://bpaz.dev/es`, `cf-cache-status` has to say `DYNAMIC`.
- **Any rule that caches `/api/*`.** What Jen says is of whoever asks.

### Only for this site

How it is since 31 December 2026: the zone has other sites, and none of them has noticed. Everything asks for `http.host eq "bpaz.dev"`, except where the free plan cannot.

- **Browsers:** a cache rule with `browser_ttl` as the origin says, only for its files, by their extension.
- **The map:** the rule of `/world/`.
- **Visits:** the analytics are of the whole zone, and to count those from the EU only here, a configuration rule turns them off for `http.host ne "bpaz.dev"` in its twenty-seven countries. The field that says "from the EU" is not in the free plan, and the country is.
- **Jen:** the rule of `/api/agent`, that nobody else has.
- **The purge** is by host.

Cloudflare writes its counter in the pages by itself. It cannot if they say `no-transform`, so the pages do not say it. What [the privacy page](../../packages/content/src/privacy) tells is true while this is so: whoever changes it changes the page too.

**The words of Jen arrive one by one, and nothing has to be turned on.** Cloudflare lets answers through as they come: keeping them until the end is an option of its Enterprise plan, and it is off. It does not pack `text/event-stream`, and hers also say `no-transform`. If nothing at all arrives in 125 seconds it gives up, and she gives up at 30. To see it:

```sh
curl -N https://bpaz.dev/api/agent -H 'content-type: application/json' -d @question.json   # line by line, not all at once
```

## The recordings of the map

They are in the repository, in [`apps/web/public/sounds`](../../apps/web/public/sounds), and in the image: nothing has to be copied to the server. Borja decided it on 28 December 2026. They were made with ElevenLabs for this site, and [they are not under the MIT licence](../../README.md#-licence-and-credits) of the code. `node tools/sound/record.ts` asks for a new one and leaves it there.

## Go back

The previous number in `VERSION`, and once more:

```sh
docker compose up --detach --wait
```

## Check it

```sh
curl https://bpaz.dev                      # the profile, as JSON
curl https://bpaz.dev/api/health           # {"status":"ok","model":…}
curl -sI https://bpaz.dev/es | head -20    # the security headers
curl -sI https://bpaz.dev/sitemap.xml      # 200, and application/xml
```

And open it on a phone. Then, in _Settings → Secrets and variables → Actions → Variables_ of the repository, `SITE` with `https://bpaz.dev`: [every Monday](../architecture/testing.md#every-monday) a browser will go through it.

## What has happened

The website, Jen and Caddy write in the journal of the server. It is on its disk, it survives a restart and every new version, and it throws its oldest pages away by itself. The first day, to say how much it can keep:

```sh
sudo mkdir -p /etc/systemd/journald.conf.d
sudo tee /etc/systemd/journald.conf.d/bpaz.conf > /dev/null <<'END'
[Journal]
Storage=persistent
SystemMaxUse=500M
MaxRetentionSec=3month
END
sudo systemctl restart systemd-journald
```

| To see                                                             | In the server                                                              |
| ------------------------------------------------------------------ | -------------------------------------------------------------------------- |
| What is happening now                                              | `docker compose logs --follow`                                             |
| The website and Jen, also of the versions before this one          | `journalctl CONTAINER_NAME=bpaz-dev-app-1 --since yesterday`               |
| Whoever is in front: certificates, and a site that does not answer | `journalctl CONTAINER_NAME=bpaz-dev-caddy-1 --since yesterday`             |
| The same in a file, to take it somewhere else                      | `journalctl CONTAINER_NAME=bpaz-dev-app-1 --since '1 week ago' > bpaz.log` |
| How much it takes                                                  | `journalctl --disk-usage`                                                  |

**It says what has failed and never to whom.** There is no line for each visit, and no address, browser or question gets there: [the privacy page](../../packages/content/src/privacy) promises it. Caddy writes all that by itself with each error, and our [`Caddyfile`](../../infra/Caddyfile) takes it out. Whoever uses another one has to do the same, and whoever writes a new line has to think of it before.

| Line                                                 | What it means                                                                                     |
| ---------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| `The model failed: …`                                | Jen has answered with her search. With `credit` or `api-key` in it, look at the console of Claude |
| `The website has failed: GET /es, …`                 | A page that has not been served, and why. `Jen has failed` is the same for her                    |
| `The website has fallen (…), and everything stops`   | One of the two has died. Docker starts both again by itself                                       |
| `There is no forecast, and the map makes its own up` | Open-Meteo has not answered. It is asked again in five minutes, and nobody notices                |

A computer without that journal, such as a Mac, needs `LOG_DRIVER=local` in its `.env`.

## So that it is found

Once, when it is on the air, and in this order.

### 1. Google

1. Open [Search Console](https://search.google.com/search-console) and add a property of type **Domain**: `bpaz.dev`. It is the one that counts `www`, `http` and every language together.
2. It asks for a record in the DNS. If Cloudflare is in its list, it does it by itself after signing in. If not: in Cloudflare, _DNS → Records → Add_, type `TXT`, name `@`, and the text that starts with `google-site-verification=`. Then **Verify**. It may take from minutes to a couple of days, and [the record stays for ever](https://support.google.com/webmasters/answer/9008080).
3. _Sitemaps_: write `https://bpaz.dev/sitemap.xml` and send it. It has to say **Success**, and the 144 pages of today.
4. _URL inspection_, at the top: paste each of these and press **Request indexing**. The rest will be found from them.

   ```text
   https://bpaz.dev/es
   https://bpaz.dev/gl
   https://bpaz.dev/en
   https://bpaz.dev/es/about
   https://bpaz.dev/es/writing/how-this-site-was-made
   https://bpaz.dev/es/writing/abliterated-models
   ```

5. A week later, look at _Pages_: what has got in, and what has not and why. That the pages in Galician take longer is normal. _Performance_ says for which words people find it.

### 2. Bing, and those who read from it

1. [Bing Webmaster Tools](https://www.bing.com/webmasters): sign in and choose to **import from Google Search Console**. Nothing has to be verified again. See in _Sitemaps_ that ours is there.
2. Tell it which pages there are, without waiting for it to come. The same when there is a new article:

   ```sh
   node tools/search/tell-search-engines.ts          # what it would say
   node tools/search/tell-search-engines.ts --send   # and says it
   ```

   It uses [IndexNow](https://www.indexnow.org). Cloudflare has something like it, Crawler Hints, and [it is no use here](https://developers.cloudflare.com/cache/advanced-configuration/crawler-hints/): it only tells of what it keeps in its cache, and our pages are not there.

### 3. See it as others see it

| Where                                                              | What with                              | What has to come out                                                  |
| ------------------------------------------------------------------ | -------------------------------------- | --------------------------------------------------------------------- |
| [Rich results](https://search.google.com/test/rich-results)        | An article, and `/es/about`            | Article, breadcrumbs and profile page, with no errors                 |
| [PageSpeed Insights](https://pagespeed.web.dev)                    | `/es`, an article and `/es/world/vigo` | [Close to these](../architecture/performance.md#what-lighthouse-says) |
| [Is it agent ready](https://isitagentready.com)                    | `https://bpaz.dev`                     | What it does not find, and why                                        |
| [LinkedIn Post Inspector](https://www.linkedin.com/post-inspector) | `/es` and an article                   | The picture and the title. It also makes it forget the old page       |
| [SSL Labs](https://www.ssllabs.com/ssltest)                        | `bpaz.dev`                             | A or better                                                           |
| Claude or ChatGPT, as a connector                                  | `https://bpaz.dev/api/mcp`             | "Show me the lighthouse on the map of bpaz" gives a card              |

### 4. Say that it is yours

Put `https://bpaz.dev` on the profiles of GitHub, LinkedIn and X. The site says that those profiles are his, and search engines believe it when they say it too. In GitHub, also in the _About_ of the repository.

## Details that matter

- **Caddy writes the address of the visitor**, taking it from Cloudflare and from nobody else. Without that, everybody would share the same limit, or anybody could skip it.
- **Files with a hash in their name are kept for a year, and the ones of the world too**: their address says which version they are. Nothing has to be purged.
- **The only thing with memory is `/data`**, with counters of the day. It can be lost.

## Later

- A deployment in one step from GitHub, with the approval of Borja for each one (`OPS-01`)
- A notice if the site goes down
