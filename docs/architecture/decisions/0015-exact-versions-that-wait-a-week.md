# 0015. Exact versions that wait a week

**Status:** Accepted · **Date:** 27 December 2026

## Context

In May 2026, 42 packages of TanStack were published with malicious code and stayed there for hours. This project depends on TanStack, and on young tools that publish every few days.

## Decision

pnpm 12 with exact versions, `minimumReleaseAge` of seven days and install scripts blocked unless they are listed. Corepack brings the right version of pnpm. Skills are pinned to a commit in `skills-lock.json`, and actions in CI to a SHA. Dependabot proposes one pull request a week.

## Consequences

- A bad version is normally found before it can get in
- An urgent security fix also waits. It can be let through by name, in a visible change
- pnpm 10 cannot start pnpm 12 by itself: the first time needs `corepack enable`

## Alternatives

**Ranges such as `^1.2.0`:** convenient, and exactly the door that was used. **Copying dependencies into the repository:** safe and unbearable to review.
