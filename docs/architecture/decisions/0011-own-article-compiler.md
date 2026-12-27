# 0011. Our own article compiler

**Status:** Accepted · **Date:** 27 December 2026

## Context

Articles are Markdown files with notes, notices, captions and coloured code, and the same text has to feed the page, the search and Jen. The first idea was MDX with Content Collections.

## Decision

About a hundred lines in `packages/content/build` with unified and Shiki, the parts those tools are made of. It checks every article with Zod and writes one module with its HTML, its headings and its plain text.

## Consequences

- The browser receives finished HTML. No Markdown and no highlighter travel
- The website and the assistant read the same module, with no plugin of any bundler
- An article cannot carry a live component. When one needs it, this decision is reviewed
- The HTML is trusted because we write it. It must never accept text from outside

## Alternatives

**Content Collections with MDX:** tied to the bundler, so the assistant would need its own way in, and it sends every article as code. **A CMS:** see [0007](0007-content-as-files.md).
