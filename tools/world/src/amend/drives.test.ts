import path from 'node:path';

import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS, type InstancedMesh } from '@gltf-transform/extensions';
import { MeshoptDecoder } from 'meshoptimizer';
import { describe, expect, it } from 'vitest';

import { drives } from './amendments.ts';
import { toMap } from './take-away.ts';

const piece = path.join(import.meta.dirname, '../../../../apps/web/public/world/nature.glb');

describe('the houses that are far away', () => {
  it('are all on the map: a drive leads to each one', async () => {
    await MeshoptDecoder.ready;
    const io = new NodeIO()
      .registerExtensions(ALL_EXTENSIONS)
      .registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
    const document = await io.read(piece);
    const things = document
      .getRoot()
      .listNodes()
      .flatMap((node) => {
        const instances = node.getExtension<InstancedMesh>('EXT_mesh_gpu_instancing');
        const places = instances?.getAttribute('TRANSLATION');
        return Array.from({ length: places?.getCount() ?? 0 }, (_, index) => {
          const [x = 0, y = 0, z = 0] = places?.getElement(index, []) ?? [];
          return toMap(node.getWorldMatrix(), [x, y, z]);
        });
      });
    const missing = drives.filter(
      ([[x, z]]) => !things.some(([east, , south]) => Math.hypot(east - x, south - z) < 0.3),
    );
    expect(missing).toEqual([]);
  });
});
