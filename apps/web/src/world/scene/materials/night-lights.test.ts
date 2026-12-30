import { Group, type Material, Mesh, MeshStandardMaterial } from 'three';
import { describe, expect, it } from 'vitest';

import { closedNightOf, nightApart } from './night-lights.ts';

/** A town with its paint and, apart, the picture of its windows at night. */
const town = () => ({
  materials: [
    { pbrMetallicRoughness: { baseColorTexture: { index: 0 } }, emissiveTexture: { index: 1 } },
  ],
  textures: [{ source: 0 }, { source: 1 }],
  images: [
    { bufferView: 0, mimeType: 'image/webp' },
    { bufferView: 1, mimeType: 'image/webp' },
  ],
  bufferViews: [{ byteLength: 90_000 }, { byteLength: 40_000 }],
});

/** As three.js does with a model: it takes its materials, and makes a copy for who is painted on its points. */
async function open(json: ReturnType<typeof town>) {
  const wall = new MeshStandardMaterial();
  const copy = wall.clone();
  const associations = new Map<Material, { materials: number }>([
    [wall, { materials: 0 }],
    [copy, { materials: 0 }],
  ]);
  const plugin = nightApart({
    json,
    associations,
    getDependency: async (_: string, index: number) =>
      Promise.resolve(new ArrayBuffer(json.bufferViews[index]?.byteLength ?? 0)),
  });
  await plugin.beforeRoot();
  const scene = new Group().add(new Mesh(undefined, wall), new Mesh(undefined, copy));
  plugin.afterRoot({ scene });
  return { wall, copy };
}

describe('the lights of the night, apart (PRF-19, WLD-23)', () => {
  it('are taken out of the model before anybody opens them', async () => {
    const json = town();
    await open(json);
    expect(json.materials[0]).not.toHaveProperty('emissiveTexture');
  });

  it('are known by whoever wears them, also by a copy: without them its walls shine as a lamp', async () => {
    const { wall, copy } = await open(town());
    expect(closedNightOf(wall.userData)?.size).toBe(40_000);
    expect(closedNightOf(copy.userData)?.size).toBe(40_000);
  });

  it('stay in the model when they are four colours, or the same picture as by day', async () => {
    const small = town();
    small.bufferViews[1] = { byteLength: 300 };
    await open(small);
    expect(small.materials[0]).toHaveProperty('emissiveTexture');
    const same = town();
    same.textures[1] = { source: 0 };
    await open(same);
    expect(same.materials[0]).toHaveProperty('emissiveTexture');
  });
});
