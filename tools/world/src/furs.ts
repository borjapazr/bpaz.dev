import type { Document } from '@gltf-transform/core';

/** The skin of the masks of the sketch, and what covers it behind: a brown fur, in linear light. */
const skin = [0.81, 0.47, 0.32] as const;
const fur = [0.075, 0.042, 0.024] as const;
/** The middle of the head, in metres. The mask looks to the south: everything behind it is fur. */
const head = { y: 1.03, behind: 0.012 } as const;
/** It is thicker than the hair of a head, and it hangs over the nape. */
const thick = 1.12;
const hangs = 0.09;

/**
 * Whoever wears a mask at carnival has the skin of an animal behind it. In the sketch there was a bald head there, that
 * nobody had looked at from the back. Its points are painted, and moved a little: no shape is added.
 */
export function wearFurs(document: Document): number {
  let covered = 0;
  const [point, colour]: [number[], number[]] = [[], []];
  for (const node of document.getRoot().listNodes()) {
    if (!node.getName().startsWith('move_mask')) continue;
    for (const primitive of node.getMesh()?.listPrimitives() ?? []) {
      const [positions, colours] = ['POSITION', 'COLOR_0'].map((name) =>
        primitive.getAttribute(name),
      );
      if (!positions || !colours) continue;
      for (let index = 0; index < positions.getCount(); index++) {
        positions.getElement(index, point);
        colours.getElement(index, colour);
        const [x = 0, y = 0, z = 0] = point;
        const isSkin = skin.every((part, at) => Math.abs((colour[at] ?? 0) - part) < 0.02);
        if (!isSkin || z > head.behind) continue;
        const below = Math.max(0, head.y - y);
        positions.setElement(index, [
          x * thick,
          head.y + (y - head.y) * thick - (below > 0.05 ? hangs : 0),
          z * thick,
        ]);
        colours.setElement(index, [...fur, ...colour.slice(3)]);
        covered += 1;
      }
    }
  }
  return covered;
}
