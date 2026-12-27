# 0013. Oxc and lefthook

**Status:** Accepted [B] · **Date:** 27 December 2026

## Context

Borja asked for a fast linter and formatter, and hooks in Git.

## Decision

oxlint with its type rules and oxfmt, both from Oxc. lefthook runs them in parallel over what changed, and commitlint keeps conventional commits. The slow checks wait for the push.

## Consequences

- The whole repository is checked in about half a second, types included
- One warning is an error: there are no lists of warnings that nobody reads
- oxfmt is still 0.x and may format differently after an update. It is one commit, with nothing else in it
- Hooks can be skipped, so CI runs everything again

## Alternatives

**Biome:** one tool instead of two and just as fast. Its type rules use their own inference; oxlint asks the real compiler. **ESLint and Prettier:** more plugins, much slower. **Husky with lint-staged:** two tools for what lefthook does alone.
