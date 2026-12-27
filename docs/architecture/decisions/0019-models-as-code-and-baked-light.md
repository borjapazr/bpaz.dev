# 0019. Models as code, and light baked in Blender

**Status:** Accepted · **Date:** 27 December 2026

## Context

Borja wants the world to look as good as it can, made with Blender. The pieces of the sketch were good, but trees were balls, cliffs were stretched ground and everything seemed to float. The website has to keep 60 fps and a small download.

## Decision

Two things, both by script:

- **Pieces are modelled with Python**, inside `art/`. The ones of the sketch are replaced one by one, in the same place.
- **Light that never changes is worked out once.** Blender measures how much sky each point of the map sees and it travels as one small number per point. The ground carries it in its picture.

## Consequences

- Trees, cliffs and corners look real, and a frame costs the same: 60 fps before and after
- The whole map can be moved and made again in under two minutes, which is how Vigo got more room
- A model can be reviewed in a pull request
- Faces and animals are hard to write as code. They may need hands, and then the `.blend` file will live here too
- The baked light weighs about 400 KB

## Alternatives

**Modelling by hand in `.blend` files:** better for organic shapes, but nobody can review a binary file or repeat it. **Screen effects such as SSAO in the browser:** they cost milliseconds in every frame, and [0003](0003-webgl2-without-post-processing.md) already left them out. **Light maps for everything:** more precise, and tens of megabytes.
