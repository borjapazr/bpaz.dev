# 0015. Exact versions that wait a week

**Status:** Accepted · **Date:** 27 December 2026

## Context

In May 2026, 42 packages of TanStack were published with malicious code and stayed there for hours. This project depends on TanStack, and on young tools that publish every few days.

## Decision

pnpm 12 with exact versions, `minimumReleaseAge` of seven days and install scripts blocked unless they are listed. mise brings the right version of pnpm: see [0017](0017-mise-for-every-tool.md). Skills are pinned to a commit in `skills-lock.json`, and actions in CI to a SHA. Dependabot proposes one pull request a week.

## Consequences

- A bad version is normally found before it can get in
- An urgent security fix also waits. It can be let through by name, in a visible change

## Alternatives

**Ranges such as `^1.2.0`:** convenient, and exactly the door that was used. **Copying dependencies into the repository:** safe and unbearable to review.
