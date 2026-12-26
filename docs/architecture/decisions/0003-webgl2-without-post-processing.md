# 0003. WebGL 2, straight to the screen

**Status:** Accepted in the sketch · **Date:** 26 December 2026

## Context

The world has to run on almost any modern PC. In the sketch, full screen effects cost more than the world itself.

## Decision

WebGL 2, no intermediate buffers. Fog, tone and grading inside each material, lighting per vertex, glows as sprites, night light as a texture.

## Consequences

- A night frame went from 27 to 4.2 ms on an M5
- No screen space reflections or depth of field
- The own shaders will have to be rewritten for WebGPU. They are few and isolated

## Alternatives

WebGPU today: fewer machines and less support in React Three Fiber. Bloom and similar: too expensive.
