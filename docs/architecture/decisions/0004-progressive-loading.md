# 0004. Loading in five stages

**Status:** Accepted [B] · **Date:** 26 December 2026

## Context

Borja asked for a progressive load, designed for slow networks.

## Decision

Text, identity, living drawing, base world and near detail. Each stage is useful alone and never blocks the previous one. Articles stop at stage one.

## Consequences

- The construction by the agents doubles as the loading screen
- Each place needs a simple version
- More files and a loading order to maintain

## Alternatives

One single download with a progress bar: useless on a slow network.
