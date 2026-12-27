# 0002. TanStack Start for the website

**Status:** Accepted [B], 27 December 2026 · **Date:** 26 December 2026

## Context

The site is one continuous stage. The drawing, the light, the world and Jen are on every page and stay alive when the visitor changes page, and page changes are choreographed. On top of it there is a small blog that must be plain, fast HTML.

## Decision

TanStack Start with React 19. Articles are prerendered to static HTML at build time.

## Consequences

- One React tree keeps the canvas and Jen alive between pages, and the router lets a transition finish before the page changes
- [Stable since 13 October 2026](https://tanstack.com/blog/tanstack-start-1-0). React Server Components are experimental there: we do not use them
- Self hosting with Vite goes through Nitro, [still under active development](https://tanstack.com/start/latest/docs/framework/react/guide/hosting). It is the first thing to try in phase 0
- Every page carries React and the router, about 109 KB compressed in [one published test](https://www.bitdoze.com/astro-vs-nextjs-vs-tanstack-start-which-wins-2026/). Within the 250 KB budget of an article
- In May 2026, [42 TanStack packages were published with malicious code](https://tanstack.com/blog/npm-supply-chain-compromise-postmortem) for a few hours. Exact versions, and pnpm waiting seven days before installing a new one

## Alternatives

- **Astro.** The best choice for a site that is mostly articles: no JavaScript by default. It can also [carry an island from one page to the next](https://docs.astro.build/en/guides/view-transitions/), so an earlier version of this record was wrong to say that the world would be destroyed. We do not choose it because that path is fragile for us: [Safari 18 lost the WebGL context](https://github.com/withastro/astro/issues/15727) of a carried canvas and needs a workaround, state shared between islands is wired by hand, and with Jen and the drawing on every page its main advantage shrinks. It is the plan B.
- **React Router 8.** Same model and older. Search parameters in the URL are not typed. The closest replacement if TanStack Start fails.
- **Next.js.** The most used. Heavier in the same test, 135 KB, and nothing in it that we need.

## Review

Done with the first real pages, on 27 December 2026:

- The canvas survives navigation in Chromium and in WebKit, with a test for it. A real Safari is still to be tried.
- Building takes about three seconds for 75 pages, and the output runs with plain Node.
- One surprise: the server ignored the prerendered pages and drew each one again. `apps/web/src/server.ts` reads them when it starts.

World, content and assistant do not depend on the framework.
