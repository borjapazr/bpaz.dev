# Providers

Who is behind the site, what it needs from each one, and how each one is changed. **None of them is for ever**: [0031](../architecture/decisions/0031-no-provider-is-for-ever.md).

- To put it on the air, or to make a new version: [Deployment](deployment.md).
- What is set up today in front of it: [Cloudflare](cloudflare.md).

## Who does each thing today

| What                         | Today                                      | What knows about it here                                                                                                                                                       | Without it                                            |
| ---------------------------- | ------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------- |
| A computer with containers   | A Hetzner server, with Docker              | Nothing. [`compose.yaml`](../../infra/compose.yaml) is for any computer with Docker                                                                                            | There is no site                                      |
| Certificates, and the door   | Caddy                                      | [`Caddyfile`](../../infra/Caddyfile)                                                                                                                                           | Another one [does the same](#another-door)            |
| DNS                          | Cloudflare                                 | Nothing                                                                                                                                                                        | Any other                                             |
| Cache and protection, before | Cloudflare                                 | Its addresses, at the top of the `Caddyfile`                                                                                                                                   | It works the same. The map comes slower from far away |
| Counting visits              | Cloudflare Web Analytics                   | Its permission in [`headers.ts`](../../apps/web/src/shared/headers.ts), and two sentences in [the page of privacy](../../packages/content/src/privacy), in the three languages | Nobody counts                                         |
| The image                    | The registry of GitHub                     | Its name in `compose.yaml` and in the workflows                                                                                                                                | `docker compose up --build`, from the repository      |
| Checks and versions          | GitHub Actions                             | [`.github/workflows`](../../.github/workflows). What they run is `pnpm check`, `pnpm build` and `pnpm test:e2e`, which work anywhere                                           | By hand, with the same orders                         |
| The words of Jen             | Claude, by its API                         | `JEN_MODEL`, a variable: `provider/name`. See [0008](../architecture/decisions/0008-small-model-behind-a-port.md)                                                              | She answers with her search                           |
| The weather                  | Open-Meteo                                 | One file: [0027](../architecture/decisions/0027-real-weather-asked-once-for-everybody.md)                                                                                      | The map makes its own up                              |
| The sounds and the music     | ElevenLabs, only on the day they were made | `tools/sound/elevenlabs.ts`                                                                                                                                                    | Nothing: they are in the repository                   |

## What it asks of whoever runs it

Any place that runs a container is good: a server, a computer at home or a platform. It needs:

- **The image** `ghcr.io/borjapazr/bpaz.dev`, for Intel or ARM, and **one port**, the one of `PORT`, 3000 if nobody says another.
- **Half a gigabyte of memory.** It is given 640 MB, and it took 283 while it was being asked for everything in this page.
- **One of it, and only one.** What Jen can spend in a day is counted in a file, and two of them would count twice. A platform that starts more when there are many people has to be told that the most is one.
- **Nothing else.** It works with no variable, with no permission to write outside `/tmp`, with no user of its own in the system and with everything taken away from it. [The variables](deployment.md#the-variables) are for Jen to talk.
- If it can be, **a folder that stays**, in `/data`. It only has the counters of the day: if it is lost, Jen begins to count again.
- **To know if it is well**, `GET /api/health`. To stop it, `SIGTERM` and five seconds: whoever is inside is answered first.

## What it asks of whoever is in front

Somebody has to put the certificate, and whoever it is stands between the site and its visitors. This is what it has to do, whatever its name is:

| It has to                                                                 | Because                                                                                                                                                                        | How it is seen       |
| ------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------- |
| **Write `X-Visitor-Address`** with the address of the visitor, always     | The limits of Jen are for each visitor, and they believe that header. If it only lets it through, whoever invents one has no limits. If nobody writes it, all are the same one | `--knock`            |
| Let answers through **as they come**                                      | The words of Jen arrive one by one. Her answers say `no-transform` and `x-accel-buffering: no`                                                                                 | `--ask`              |
| Compress the pages                                                        | The files come compressed already, and the pages do not                                                                                                                        | `pnpm check:host`    |
| Lead `http` and `www` to `https://bpaz.dev`, with the rest of the address | There is only one address for each thing                                                                                                                                       | `pnpm check:host`    |
| Say `Strict-Transport-Security`                                           | Only whoever has the certificate can promise it                                                                                                                                | `pnpm check:host`    |
| Make people wait for a moment if nobody is behind                         | While a version changes there is a second with nobody. It is better than an error                                                                                              | Changing the version |
| Write in its logs what has failed, and never to whom                      | The page of privacy says so                                                                                                                                                    | Reading them         |

And what it must not do:

| It must not                                                            | Because                                                                                                                      |
| ---------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| **Keep the pages**, nor anything of `/api`                             | The same address is HTML for a person and Markdown for an agent, and a new version has to be seen at once                    |
| Write its own security headers over the ones of the site               | The page would look the same, with less protection                                                                           |
| Change for how long things are kept                                    | The site says it for each one. What is kept for a year carries its version in its address, so it never has to be thrown away |
| Put scripts of its own in the pages, except the one that counts visits | The policy of the site stops them                                                                                            |

**What can be kept near the visitor**, and it is worth it: everything that says `immutable`. The map, `/world/`, is what is noticed the most.

**Nothing has to be thrown away after a new version.** What changes without changing its name carries its version in the address that the site uses: the map, the drawing, the trailer and the pictures of shared links.

## Look at it from outside

```sh
pnpm check:host                                  # the one on the air, in two seconds
pnpm check:host --ask --knock                    # also the words of Jen, and that nobody skips her limits
pnpm check:host https://bpaz.dev --at 203.0.113.7   # another server, before the name leads to it
pnpm check:host http://localhost:3100            # the one of this computer, with nobody in front
```

It names no provider: what it asks is in [`what-is-asked.ts`](../../tools/host/what-is-asked.ts). **After each deployment, and on the day of a move.**

## Another door

[Ours](../../infra/Caddyfile) is for Caddy. With **nginx**, inside its `server` with `ssl`. Tried on 2 January 2027 with the published image behind it: `pnpm check:host --knock` finds nothing wrong.

```nginx
gzip on;
gzip_proxied any;
gzip_types text/css text/javascript application/javascript application/json application/xml
  application/rss+xml application/manifest+json image/svg+xml model/gltf-binary text/markdown text/plain;
client_max_body_size 64k;
add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;

location / {
  proxy_pass http://127.0.0.1:3000;
  proxy_http_version 1.1;
  proxy_set_header Host $host;
  proxy_set_header X-Forwarded-Proto $scheme;
  # Always written here. With somebody else in front, `set_real_ip_from` and `real_ip_header` say who it is
  proxy_set_header X-Visitor-Address $remote_addr;
}
```

Another one is good if it can write the address of the visitor in a header with the name that it is told. The ones that only know how to write `X-Real-IP` need one of these two behind them.

If there is **somebody else before the door**, as Cloudflare is today, the door only believes what it says of the visitor if it comes from its addresses: in the `Caddyfile`, `trusted_proxies` and `client_ip_headers`. Changing it is those two lines.

## The day of a move

1. **The new place**, with the same version and the same variables. Nobody goes there yet.
2. `pnpm check:host https://bpaz.dev --at <its address>`. Everything has to be right. A certificate that is only given once the name leads there is the only thing that can wait.
3. **Every record of the DNS**, also the ones that are only text: Google knows that the site is his by one of them. The day before, their time to live goes down to five minutes.
4. The name to the new place. `pnpm check:host --ask --knock`, now with no address.
5. The old one stays on for two days: there are people who still have the address of before.
6. **If whoever is in front changes**: the two lines of the `Caddyfile`, the permission in `headers.ts` if it also counts visits, and the two sentences of the page of privacy, in the three languages. What is set up today and why is in [Cloudflare](cloudflare.md): each line of its table is something to look for in the new one.
7. What is left: the variable `SITE` of GitHub does not change, search engines do not notice, and the keys of who is no longer used are taken away.
