# 0009. The map comes from real data

**Status:** Accepted [B] · **Date:** 26 December 2026

## Context

The first maps were invented and nobody recognised them. The Inditex campus was turned 90° for several versions.

## Decision

Coast, rivers, relief and plans from OpenStreetMap and Terrain Tiles, with a smooth distortion that brings places closer. All positions in one file, `packages/map-data`.

## Consequences

- Recognisable, and arguments end by looking at the plan
- Credit in the footer is mandatory
- A tool is needed to regenerate the data

## Alternatives

Drawing it by hand: quicker at first and wrong for ever.
