---
paths:
  ['apps/web/src/world/**', 'apps/web/src/blueprint/**', 'packages/map-data/**', 'tools/world/**']
---

- Read `docs/architecture/performance.md` first. Budgets are requirements.
- Nothing is created inside the loop. State that changes every frame never goes through React.
- No new lights, no post-processing. Glows are sprites, night windows are emissive materials.
- Meshes come packed in integers: their node unpacks them. Never call `applyMatrix4` on their geometry.
- Pieces of the world are made in Blender or in the sketch, and always go through `tools/world`.
- Changing a file in `public/world` means updating its weight in `layers.ts`.
- Positions and views live only in `packages/map-data`.
- Check with `prefers-reduced-motion`, by day and by night, and on a phone in portrait.
