import { Bone, BufferGeometry, Float32BufferAttribute, Skeleton, SkinnedMesh } from 'three';
import { describe, expect, it } from 'vitest';

import { growHair } from './fur.ts';

/** Two faces of an animal: one of its back, with three centimetres of hair, and one of its nose. */
function createSkin(): SkinnedMesh {
  const shape = new BufferGeometry();
  shape.setAttribute(
    'position',
    new Float32BufferAttribute(
      Array.from({ length: 18 }, (_, at) => at / 18),
      3,
    ),
  );
  shape.setAttribute(
    '_hair',
    new Float32BufferAttribute([0, 0.03, 0, 0, 0.03, 0, 0, 0.03, 0, ...Array(9).fill(0)], 3),
  );
  shape.setIndex([0, 1, 2, 3, 4, 5]);
  const skin = new SkinnedMesh(shape);
  skin.bind(new Skeleton([new Bone()]));
  return skin;
}

describe('the hair of an animal, on its skin', () => {
  it('grows where there is some, and its nose is drawn only once', () => {
    const hair = growHair(createSkin(), 14);
    expect([...(hair.geometry.index?.array ?? [])]).toEqual([0, 1, 2]);
  });

  it('is one drawing for all of its layers, and moves with the bones of its skin', () => {
    const skin = createSkin();
    const hair = growHair(skin, 14);
    expect(hair.geometry).toMatchObject({ isInstancedBufferGeometry: true, instanceCount: 14 });
    expect(hair.skeleton).toBe(skin.skeleton);
    // Not another copy of its points: they are the ones of the skin
    expect(hair.geometry.getAttribute('position')).toBe(skin.geometry.getAttribute('position'));
  });
});
