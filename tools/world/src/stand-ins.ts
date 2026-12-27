import path from 'node:path';

import {
  type Accessor,
  type Document,
  type Node,
  type NodeIO,
  type Primitive,
} from '@gltf-transform/core';
import type { InstancedMesh } from '@gltf-transform/extensions';

const modelled = path.join(import.meta.dirname, '../../../art/pieces');

const trianglesOf = (primitive: Primitive) =>
  (primitive.getIndices()?.getCount() ?? primitive.getAttribute('POSITION')?.getCount() ?? 0) / 3;

function meanOf(tint: Accessor | null): [number, number, number] | null {
  if (!tint) return null;
  let [red, green, blue] = [0, 0, 0];
  for (let index = 0; index < tint.getCount(); index++) {
    const [r = 0, g = 0, b = 0] = tint.getElement(index, []);
    red += r;
    green += g;
    blue += b;
  }
  return [red, green, blue];
}

/** Whether most of them, one by one, have no colour of their own. */
function areGrey(tint: Accessor | null, base: readonly number[]): boolean {
  const count = tint?.getCount() ?? 0;
  let grey = 0;
  for (let index = 0; index < count; index++) {
    const own = (tint?.getElement(index, []) ?? []).map((value, axis) => value * (base[axis] ?? 1));
    const [red = 0, green = 0, blue = 0] = own;
    if (Math.max(red, green, blue) < Math.min(red, green, blue) * 1.35) grey++;
  }
  return grey > count * 0.6;
}

/** The sketch made everything small with balls: green ones are leaves and grey ones, stones. */
function ballOf(primitive: Primitive, instances: InstancedMesh): 'leaves' | 'stone' | null {
  const triangles = trianglesOf(primitive);
  if ((triangles !== 20 && triangles !== 80) || primitive.getAttribute('COLOR_0')) return null;
  const tint = meanOf(instances.getAttribute('_COLOR_0'));
  if (!tint) return null;
  const base = primitive.getMaterial()?.getBaseColorFactor() ?? [1, 1, 1, 1];
  const [red, green, blue] = [tint[0] * base[0], tint[1] * base[1], tint[2] * base[2]];
  if (green > red * 1.1 && green > blue * 1.3) return 'leaves';
  // Pink heather and green gorse in the same group are grey on average, and no stone is pink
  return areGrey(instances.getAttribute('_COLOR_0'), base) ? 'stone' : 'leaves';
}

function plantFor(node: Node, primitive: Primitive, instances: InstancedMesh): string | null {
  const triangles = trianglesOf(primitive);
  const near = node.getName() === 'árboles';
  if (near && triangles === 60) return 'grove';
  if (near && triangles === 52) return 'eucalyptus';
  if (ballOf(primitive, instances) !== 'leaves' || node.getName() === 'lejanía') return null;
  return near ? 'crown' : 'bush';
}

/** Moves and stretches the points of a model until it fills the same space as the old shape. */
function fit(model: Accessor, old: Accessor): Float32Array<ArrayBuffer> {
  const [from, to] = [model, old].map((points) => ({
    low: points.getMin([]),
    high: points.getMax([]),
  }));
  const points = Array.from({ length: model.getCount() }, (_, index) =>
    model.getElement(index, []).map((value, axis) => {
      const [low, high] = [from?.low[axis] ?? 0, from?.high[axis] ?? 1];
      const [start, end] = [to?.low[axis] ?? 0, to?.high[axis] ?? 1];
      return start + ((value - low) / (high - low)) * (end - start);
    }),
  );
  return new Float32Array(points.flat());
}

const numbersOf = (accessor: Accessor | null) =>
  new Float32Array(
    Array.from({ length: accessor?.getCount() ?? 0 }, (_, index) =>
      (accessor?.getElement(index, []) ?? []).slice(0, 3),
    ).flat(),
  );

function takeShapeOf(document: Document, primitive: Primitive, model: Primitive): void {
  const buffer = document.getRoot().listBuffers()[0] ?? document.createBuffer();
  const position = model.getAttribute('POSITION');
  const old = primitive.getAttribute('POSITION');
  if (!position || !old) return;
  const create = (
    type: 'VEC3' | 'SCALAR',
    values: Float32Array<ArrayBuffer> | Uint16Array<ArrayBuffer>,
  ) => document.createAccessor().setType(type).setArray(values).setBuffer(buffer);
  primitive
    .setAttribute('TEXCOORD_0', null)
    .setAttribute('POSITION', create('VEC3', fit(position, old)))
    .setAttribute('NORMAL', create('VEC3', numbersOf(model.getAttribute('NORMAL'))))
    .setAttribute('COLOR_0', create('VEC3', numbersOf(model.getAttribute('COLOR_0'))))
    .setIndices(create('SCALAR', new Uint16Array(model.getIndices()?.getArray() ?? [])));
}

async function modelsOf(io: NodeIO, file: string): Promise<Map<string, Primitive>> {
  const document = await io.read(path.join(modelled, file));
  return new Map(
    document
      .getRoot()
      .listMeshes()
      .flatMap((mesh) => {
        const [primitive] = mesh.listPrimitives();
        return primitive ? [[mesh.getName(), primitive] as const] : [];
      }),
  );
}

function repeatedShapes(document: Document) {
  return document
    .getRoot()
    .listNodes()
    .flatMap((node) => {
      const instances = node.getExtension<InstancedMesh>('EXT_mesh_gpu_instancing');
      const primitive = node.getMesh()?.listPrimitives()[0];
      return instances && primitive ? [{ node, instances, primitive }] : [];
    });
}

/** Trees, bushes and woods made in Blender take the place of the green balls, one by one. */
export async function plantFoliage(document: Document, io: NodeIO): Promise<void> {
  const plants = await modelsOf(io, 'foliage.glb');
  for (const { node, instances, primitive } of repeatedShapes(document)) {
    const name = plantFor(node, primitive, instances) ?? '';
    const plant = plants.get(name);
    if (!plant) continue;
    takeShapeOf(document, primitive, plant);
    // The website gives them their autumn. Eucalyptus and hedges are always green
    if (name === 'crown' || name === 'grove') node.setName('season_woods');
  }
}

/** What the website paints on its own, and how it is told from the rest while they are packed. */
const ownStone = [
  { name: 'rock', cutoff: 0.5 },
  { name: 'old-stone', cutoff: 0.25 },
] as const;

/**
 * Packing the colours makes one material of many, and takes their names. The stones that the website
 * recognises go through it with a mark that nobody else has.
 */
export async function keepStoneApart(
  document: Document,
  pack: () => Promise<unknown>,
): Promise<void> {
  const materials = () => document.getRoot().listMaterials();
  for (const material of materials()) {
    const own = ownStone.find(({ name }) => name === material.getName());
    if (own) material.setAlphaMode('MASK').setAlphaCutoff(own.cutoff);
  }
  await pack();
  for (const material of materials()) {
    if (material.getAlphaMode() !== 'MASK') continue;
    const own = ownStone.find(({ cutoff }) => Math.abs(cutoff - material.getAlphaCutoff()) < 0.01);
    material.setAlphaMode('OPAQUE').setAlphaCutoff(0.5);
    if (own) material.setName(own.name);
  }
}

/**
 * The same with the stones. They get a material of their own, called `rock`, because the website
 * covers it with granite.
 */
export async function layBoulders(document: Document, io: NodeIO): Promise<void> {
  const boulders = [...(await modelsOf(io, 'boulders.glb')).values()];
  const rock = document.createMaterial('rock').setMetallicFactor(0).setRoughnessFactor(1);
  let turn = 0;
  for (const { node, instances, primitive } of repeatedShapes(document)) {
    if (ballOf(primitive, instances) !== 'stone' || node.getName() === 'lejanía') continue;
    const boulder = boulders[turn++ % boulders.length];
    if (boulder) takeShapeOf(document, primitive.setMaterial(rock), boulder);
  }
}
