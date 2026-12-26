# 0012. Three.js without React Three Fiber

**Status:** Accepted · **Date:** 27 December 2026

## Context

The world is one scene that loads by layers and moves in one loop. The first plan used React Three Fiber to order it in components.

## Decision

Plain Three.js inside `world/scene`. React shows the card and calls two functions: `goTo` and `stop`.

## Consequences

- Less code on the only page that is already heavy
- Nobody can put state of React in the loop by accident, because there is no React in it
- The order of the layers, the warm up of the shaders and the shadows are ours to decide
- We clean up by hand what we create. `stop` does it, and it has to be remembered

## Alternatives

**React Three Fiber 9:** very good for scenes made of many small interactive parts. This one is seventeen layers and one loop. If places start to have a life of their own, look at it again.
