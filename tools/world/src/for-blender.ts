/**
 * Leaves the published pieces as Blender wants them, to light and render the whole world.
 *
 * Its importer cannot read normals packed by meshopt, and it forgets the tint of each instance: those
 * go to a file of their own.
 *
 * Usage: pnpm --filter @bpaz/world-tools for-blender <folder of pieces> <output folder>
 */
import { mkdir, readdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

import { type Document, NodeIO } from '@gltf-transform/core';
import {
  ALL_EXTENSIONS,
  EXTMeshoptCompression,
  type InstancedMesh,
} from '@gltf-transform/extensions';
import { dequantize } from '@gltf-transform/functions';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';

import { leaveNear } from './far.ts';
import { needs } from './needs.ts';

const [input, output] = process.argv.slice(2);
if (!input || !output) throw new Error('Usage: for-blender <folder of pieces> <output folder>');
needs({ file: path.join(input, 'ground.glb'), how: 'Run `mise run world:amend` first.' });

await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready]);
const io = new NodeIO()
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });

/** Colours of the instances of each mesh. Blender will call them `nature_5`, `nature_5.001`… */
function tintsOf(document: Document): Record<number, number[][]> {
  const meshes = document.getRoot().listMeshes();
  const tints: Record<number, number[][]> = {};
  for (const node of document.getRoot().listNodes()) {
    const mesh = node.getMesh();
    const instances = node.getExtension<InstancedMesh>('EXT_mesh_gpu_instancing');
    if (!mesh || !instances) continue;
    const tint = instances.getAttribute('_COLOR_0');
    const count = instances.listAttributes()[0]?.getCount() ?? 0;
    // Several groups may share a mesh, and Blender numbers their copies one after another
    (tints[meshes.indexOf(mesh)] ??= []).push(
      ...Array.from({ length: count }, (_, index) =>
        tint ? tint.getElement(index, []).slice(0, 3) : [1, 1, 1],
      ),
    );
  }
  return tints;
}

await mkdir(output, { recursive: true });
const tints: Record<string, ReturnType<typeof tintsOf>> = {};
for (const file of (await readdir(input)).filter((name) => name.endsWith('.glb'))) {
  const document = await io.read(path.join(input, file));
  leaveNear(document);
  await document.transform(dequantize());
  document.createExtension(EXTMeshoptCompression).dispose();
  const piece = path.parse(file).name;
  for (const [index, mesh] of document.getRoot().listMeshes().entries()) {
    mesh.setName(`${piece}_${index}`);
  }
  tints[piece] = tintsOf(document);
  await io.write(path.join(output, file), document);
}
await writeFile(path.join(output, 'tints.json'), JSON.stringify(tints));
console.log(`${Object.keys(tints).length} pieces ready for Blender`);
