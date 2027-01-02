# 0031. No provider is for ever

**Status:** Accepted [B] · **Date:** 2 January 2027

## Context

Today the site is on a Hetzner server with Docker and Caddy, and Cloudflare is in front of it. Both are a good choice for now, and none of them is a part of the site: prices, rules and needs change. Borja asked for it to be able to live anywhere, and for that to be written down before the day that it is needed.

Looked at on that day, the code knew about them in four places: the permission of the counter of visits in `headers.ts`, the addresses of Cloudflare in the `Caddyfile`, and two sentences of the page of privacy. What was missing was to say it, and a way to know if another place is good enough.

## Decision

- **What the site needs is written as a contract, with no names**: [an image, a port, some variables](../../contributing/providers.md#what-it-asks-of-whoever-runs-it), and [what whoever is in front has to do and not to do](../../contributing/providers.md#what-it-asks-of-whoever-is-in-front). Whoever fulfils it can have the site.
- **The contract can be asked from outside**: `pnpm check:host <address>`. It names no provider, and it is the same after each deployment and on the day of a move.
- **Everything particular of one provider is in a document of its own or in one file**, and the table of [who does what](../../contributing/providers.md#who-does-each-thing-today) says what has to be touched to change it.
- **No feature of the site is built on something that only one of them has**: no functions at the edge, no storage, no queues, no images made by the one in front. What does not fit in the container does not go in.

## Consequences

- To move is to start the image somewhere else, look at it with `--at` before anybody goes there, and change the DNS.
- Some things that a provider gives for free are not used. Each one would be a reason not to leave.
- It is one container, and only one: the counters of Jen are in a file. Another way to grow would need another place for them, and it is [behind a port](0006-sqlite-with-one-file.md).

## Alternatives

**The site on the platform of whoever is in front**, with its pages and its functions: less to look after, and a site that only works there. **Infrastructure written as code for each provider**: for one server and eight settings it is more to keep than what it describes, and it would be the code of one of them.
