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
- [ ] A key for Jen with a monthly limit, if she is going to talk

If the server already has a Caddy, use its own: copy the block of `bpaz.dev` and the options at the top of our `Caddyfile`, and start only `web` and `assistant`.

## Publish

```sh
git clone https://github.com/borjapazr/bpaz.dev.git && cd bpaz.dev/infra
cp .env.example .env     # the key and the limits of Jen. chmod 600
docker compose up --detach --build --wait
```

Later, the same without the first two lines, after `git pull`.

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
- **Files with a hash in their name are cached for a year; the ones of the world, for a day.** If a piece of the world changes, purge `/world/*` in Cloudflare.
- **The only thing with memory is the volume `assistant-data`**, with counters of the day. It can be lost.

## Later

- Images from CI to `ghcr.io` and a deployment in one step, with the approval of Borja for each one (`OPS-01`)
- A notice if the site goes down
