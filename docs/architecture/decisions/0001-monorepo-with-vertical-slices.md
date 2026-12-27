# 0001. Monorepo with vertical slices

**Status:** Accepted [B] · **Date:** 26 December 2026

## Context

One author, two applications and shared content. Borja asked for a monorepo, hexagonal, screaming architecture and vertical slices.

## Decision

pnpm and Turborepo. Folders are named after what the product does. Slices never import each other. Hexagonal inside the assistant only.

## Consequences

- Easy to find things and to delete them
- Some duplication between slices is accepted
- A check in CI has to guard the boundaries

## Alternatives

Separate repositories: more ceremony for one person. Hexagonal everywhere: a port for each tree adds nothing.
