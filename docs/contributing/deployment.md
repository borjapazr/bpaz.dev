# Deployment

**Nothing has been deployed yet.** bpaz.dev still shows the previous page. These are the steps for the day Borja says so.

```
Cloudflare ── Caddy ─┬─ web       pages, drawing and world       port 3000, inside only
                     └─ assistant  Jen and her limits             port 3001, inside only
```

Everything is in [`infra/`](../../infra): one `Dockerfile` for two images, `compose.yaml` and `Caddyfile`. The images only carry Node.js and one program: no shell, no package manager and no `node_modules`. CI builds both on every pull request and checks that they start without permission to write or to do anything special.

## Before the first time

- [ ] The [open questions](../product/open-questions.md#before-publishing) that block it have an answer
- [ ] Tried on a real phone, on a real Safari and on a laptop without its own graphics card
- [ ] A Hetzner server with Docker, a firewall with only 80, 443 and SSH, and SSH only with keys
- [ ] In Cloudflare: SSL in "Full (strict)", and the firewall of the server accepting web traffic **only from Cloudflare**
- [ ] In Cloudflare: **Web Analytics** for `bpaz.dev`, with [its settings](#cloudflare)
- [ ] A key for Jen with a monthly limit, if she is going to talk

If the server already has a Caddy, use its own: copy the block of `bpaz.dev` and the options at the top of our `Caddyfile`, and start only `web` and `assistant`.

## Publish

```sh
git clone https://github.com/borjapazr/bpaz.dev.git && cd bpaz.dev/infra
cp .env.example .env     # the key and the limits of Jen. chmod 600
docker compose up --detach --build --wait
```

Later, the same without the first two lines, after `git pull`.

## Cloudflare

The free plan is enough, and no key of it goes anywhere: neither in the code nor in the variables of the server. The domain is already there. The only thing in the code is a permission in [`headers.ts`](../../apps/web/src/shared/headers.ts).

| Where                      | What                                                                         | Why                                                                                               |
| -------------------------- | ---------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| DNS                        | `bpaz.dev` and `www` to the new server, **proxied** (the orange cloud)       | Without it there is neither protection nor analytics                                              |
| SSL/TLS                    | **Full (strict)**, once Caddy has its certificate                            | Also the way to the server is encrypted, and checked. Before the certificate it would be an error |
| Caching, Browser Cache TTL | **Respect Existing Headers**                                                 | If not, it makes longer what the site asks for                                                    |
| Caching, once              | Purge everything on the day of the change                                    | Nothing of the old page may be left                                                               |
| Web Analytics              | Add `bpaz.dev` and choose **Enable**, not "excluding visitor data in the EU" | By default the visits from Europe are not counted, and most of them will be from here             |
| Bots                       | Agents and search allowed                                                    | This site wants them. A new domain has them allowed, but have a look                              |
| Speed                      | Rocket Loader **off**                                                        | It changes the scripts of the page, and our security policy would stop it                         |

And what must not be there:

- **A rule that caches everything.** The same address is HTML for people and Markdown for agents, and only the server knows who asks. By default Cloudflare keeps neither pages nor JSON, and that is right.
- **Any rule for `/api/*`.** What Jen says is of whoever asks.

Cloudflare writes its counter in the pages by itself. It cannot if they say `no-transform`, so the pages do not say it. What [the privacy page](../../packages/content/src/privacy) tells is true while this is so: whoever changes it changes the page too.

**The words of Jen arrive one by one, and nothing has to be turned on.** Cloudflare lets answers through as they come: keeping them until the end is an option of its Enterprise plan, and it is off. It does not pack `text/event-stream`, and hers also say `no-transform`. If nothing at all arrives in 125 seconds it gives up, and she gives up at 30. To see it:

```sh
curl -N https://bpaz.dev/api/agent -H 'content-type: application/json' -d @question.json   # line by line, not all at once
```

## The recordings of the map

Their licence does not let anybody hand them out, so they are not in the repository nor in the images. They go to the server on their own, and Caddy serves them. Without them everything sounds too: the browser makes it.

```sh
rsync --archive --delete --exclude takes .private/sounds/ <server>:bpaz.dev/infra/sounds/
```

## Go back

```sh
git checkout <the previous version>
docker compose up --detach --build --wait
```

## Check it

```sh
curl https://bpaz.dev                      # the profile, as JSON
curl https://bpaz.dev/api/health           # {"status":"ok","model":…}
curl -sI https://bpaz.dev/es | head -20    # the security headers
```

And open it on a phone.

## Details that matter

- **Caddy writes the address of the visitor**, taking it from Cloudflare and from nobody else. Without that, everybody would share the same limit, or anybody could skip it.
- **Files with a hash in their name are kept for a year, and the ones of the world too**: their address says which version they are. Nothing has to be purged.
- **The only thing with memory is the volume `assistant-data`**, with counters of the day. It can be lost.

## Later

- Images from CI to `ghcr.io` and a deployment in one step, with the approval of Borja for each one (`OPS-01`)
- A notice if the site goes down
