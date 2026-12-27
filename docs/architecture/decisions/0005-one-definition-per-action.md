# 0005. One definition per action

**Status:** Accepted · **Date:** 26 December 2026

## Context

Buttons, Jen, URLs and the visitor's own agent do the same things.

## Decision

Each action is defined once in `packages/contracts` with a schema, a description and one handler.

## Consequences

- Whatever Jen does can be done by hand
- New actions are cheap
- The package is a dependency of everything: keep it small

## Alternatives

Tools defined inside the agent: they would drift away from the buttons.
