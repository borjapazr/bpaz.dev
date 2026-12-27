# 0016. Private material outside the repository

**Status:** Accepted [B] · **Date:** 27 December 2026

## Context

The site tells who Borja is with real places. To make it there are voice notes, photos, addresses and sketches that also show people who never asked to be here. The repository is public, and what is published once can be copied forever.

## Decision

Everything private lives in `.private/`, on Borja's computer and ignored by Git, and its documents too. What the public one says is that something waits for consent, not what it is. `tools/guard` looks for private data in every commit and in CI: generic patterns in the code, personal ones in `.private-patterns` and in a secret.

## Consequences

- The pieces of the world are exported without the ones that wait for a yes
- `.private/` has no copy anywhere unless Borja makes one
- The guard never says what it found, only where
- The nineteen sketches are not here. The [story](../../story/how-it-was-made.md) tells them

## Alternatives

**A private repository:** Borja wants this one to be public and to be read. **A second private repository for the material:** a good idea as a backup, and it is his decision.
