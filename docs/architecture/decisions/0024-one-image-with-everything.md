# 0024. One image with everything

**Status:** Accepted [B] · **Date:** 28 December 2026

## Context

There were two images, one for the website and one for Jen, and a Caddy that knew which address was of whom. To put the site on a server one had to understand the three.

## Decision

One image, `ghcr.io/borjapazr/bpaz.dev`, with one port. `infra/start.mjs` starts both programs and shares out what arrives. A tag `vX.Y.Z` builds it for Intel and ARM and publishes it.

## Consequences

- Whoever has Docker has the site: an image, some variables, a volume. The Caddy in front only knows one address.
- `start.mjs` is a small door of our own, with no packages. It lets answers through as they come, or the words of Jen would arrive all at once. `pnpm preview:phone` uses it too, so what is tried is what is deployed.
- If one of the two falls, the container stops and starts again, with both. For a site of this size it is a second. If one day they need to grow apart, they are still two programs, and each one listens on its own port.
- The recordings of the map cannot be inside: their licence does not let anybody hand them out, and the image is public. They are a volume.

## Alternatives

**The two images as they were:** cleaner on paper, and it asks whoever deploys it to know how the site is inside. **Caddy inside the image too:** one thing less outside, but the server of Borja already has one, and certificates do not belong in an image.
