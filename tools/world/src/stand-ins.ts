import path from 'node:path';

import {
  type Accessor,
  type Document,
  type Node,
  type NodeIO,
  type Primitive,
} from '@gltf-transform/core';
import type { InstancedMesh } from '@gltf-transform/extensions';

import { addFar, addRoughly, isFar } from './far.ts';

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

/**
 * Moves and stretches the points of a model until it fills the same space as the old shape. The one that is seen
 * from afar goes with the one that it stands for, `whole`: if it is a bit smaller, it stays a bit smaller.
 */
function fit(model: Accessor, old: Accessor, whole = model): Float32Array<ArrayBuffer> {
  const [from, to] = [whole, old].map((points) => ({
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

function takeShapeOf(
  document: Document,
  primitive: Primitive,
  model: Primitive,
  old = primitive.getAttribute('POSITION'),
  whole = model.getAttribute('POSITION'),
): void {
  const buffer = document.getRoot().listBuffers()[0] ?? document.createBuffer();
  const position = model.getAttribute('POSITION');
  if (!position || !old || !whole) return;
  const create = (
    type: 'VEC3' | 'SCALAR',
    values: Float32Array<ArrayBuffer> | Uint16Array<ArrayBuffer>,
  ) => document.createAccessor().setType(type).setArray(values).setBuffer(buffer);
  primitive
    .setAttribute('TEXCOORD_0', null)
    .setAttribute('POSITION', create('VEC3', fit(position, old, whole)))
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
    const [plant, afar] = [plants.get(name), plants.get(`${name}-far`)];
    if (!plant) continue;
    const old = primitive.getAttribute('POSITION');
    takeShapeOf(document, primitive, plant);
    if (afar && old) {
      const far = addFar(document, node, primitive);
      takeShapeOf(document, far, afar, old, plant.getAttribute('POSITION'));
    }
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
 * covers it with granite. The ball that the sketch had is what is seen from afar.
 */
export async function layBoulders(document: Document, io: NodeIO): Promise<void> {
  const boulders = [...(await modelsOf(io, 'boulders.glb')).values()];
  const rock = document.createMaterial('rock').setMetallicFactor(0).setRoughnessFactor(1);
  let turn = 0;
  for (const { node, instances, primitive } of repeatedShapes(document)) {
    if (ballOf(primitive, instances) !== 'stone' || node.getName() === 'lejanía') continue;
    const boulder = boulders[turn++ % boulders.length];
    if (!boulder) continue;
    const ball = primitive.setMaterial(rock).clone();
    takeShapeOf(document, primitive, boulder);
    if (trianglesOf(ball) < 40) addFar(document, node, primitive, ball);
  }
}

/** Two groups of copies are of the same thing when they have the same faces, in the same place, and look the same. */
const kindOf = (node: Node, instances: InstancedMesh, primitive: Primitive) => {
  const position = primitive.getAttribute('POSITION');
  const box = [...(position?.getMin([]) ?? []), ...(position?.getMax([]) ?? [])];
  const material = primitive.getMaterial();
  return JSON.stringify([
    node.getName().startsWith('season_') ? node.getName() : '',
    trianglesOf(primitive),
    position?.getCount(),
    box.map((value) => Math.round(value * 1000)),
    [material?.getName(), material?.getBaseColorFactor(), material?.getEmissiveFactor()],
    instances.listSemantics(),
    node.getWorldMatrix(),
  ]);
};

/** From so many copies and so many faces on, it is worth having something lighter for when they are far. */
const worthIt = { copies: 12, faces: 90, part: 0.22 } as const;

/**
 * The sketch planted its trees by zones, with the same tree again in each one. Together each species is one
 * thing for the card, however many there are: from eighty orders to a dozen.
 */
export function gatherCopies(document: Document): number {
  const first = new Map<string, InstancedMesh>();
  let gone = 0;
  for (const { node, instances, primitive } of repeatedShapes(document)) {
    const kind = kindOf(node, instances, primitive);
    const others = first.get(kind);
    if (!others) {
      first.set(kind, instances);
      continue;
    }
    for (const semantic of instances.listSemantics()) {
      const [all, own] = [others.getAttribute(semantic), instances.getAttribute(semantic)];
      if (!all || !own) throw new Error(`Copies of the same thing without ${semantic}`);
      const numbers = [all, own].flatMap((one) =>
        Array.from({ length: one.getCount() }, (_, index) => one.getElement(index, [])).flat(),
      );
      all.setArray(new Float32Array(numbers));
    }
    node.dispose();
    gone += 1;
  }
  for (const { node, instances, primitive } of repeatedShapes(document)) {
    const copies = instances.listAttributes()[0]?.getCount() ?? 0;
    const hasBoth = node.getMesh()?.listPrimitives().some(isFar);
    if (hasBoth || copies < worthIt.copies || trianglesOf(primitive) < worthIt.faces) continue;
    addRoughly(document, node, primitive, worthIt.part);
  }
  return gone;
}
