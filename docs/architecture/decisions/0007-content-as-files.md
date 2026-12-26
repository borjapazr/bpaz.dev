# 0007. Content as files in the repository

**Status:** Accepted. Markdown instead of MDX: see [0011](0011-own-article-compiler.md) · **Date:** 26 December 2026

## Context

One author, tens of articles, three languages and a source for each fact.

## Decision

MDX and structured files in `packages/content`, validated when building.

## Consequences

- History and review for free
- Publishing is a commit
- No editing from a phone

## Alternatives

Headless CMS: another service, another account and another thing to break.
