import { buoysOnMap } from '@bpaz/map-data';
import { type Document, type Mesh, type Node, PropertyType } from '@gltf-transform/core';
import { prune } from '@gltf-transform/functions';

import {
  goodSideOf,
  paints,
  signHeight,
} from '../../../../apps/web/src/world/domain/life/buoys.ts';
import { bringPiece } from './bring.ts';

const called = (document: Document, name: string): Node => {
  const node = document
    .getRoot()
    .listNodes()
    .find((one) => one.getName() === name);
  if (!node?.getMesh()) throw new Error(`The buoys have no ${name}`);
  return node;
};

/** The signs of the sketch, and one more that is modelled here. */
export function addSign(buoys: Document, sign: Document): void {
  const names = new Set(
    sign
      .getRoot()
      .listNodes()
      .map((node) => node.getName()),
  );
  const shared = called(buoys, 'move_body').getMesh()?.listPrimitives()[0]?.getMaterial() ?? null;
  bringPiece(buoys, sign);
  // With a material of its own, all of them would need a picture to keep their colours in
  for (const node of buoys
    .getRoot()
    .listNodes()
    .filter((one) => names.has(one.getName()))) {
    for (const primitive of node.getMesh()?.listPrimitives() ?? []) primitive.setMaterial(shared);
  }
}

/** The same buoy with its paint on, as the website does with each one of them. */
function painted(mesh: Mesh, paint: readonly [red: number, green: number, blue: number]): Mesh {
  const own = mesh.clone();
  for (const primitive of own.listPrimitives()) {
    const copy = primitive.clone();
    own.removePrimitive(primitive).addPrimitive(copy);
    const colours = primitive.getAttribute('COLOR_0')?.clone();
    if (!colours) continue;
    for (let index = 0; index < colours.getCount(); index++) {
      const colour = colours.getElement(index, []);
      colours.setElement(
        index,
        colour.map((value, axis) => value * (paint[axis] ?? 1)),
      );
    }
    copy.setAttribute('COLOR_0', colours);
  }
  return own;
}

/**
 * All the buoys on their water, standing still, for the picture of the home page. They are the ones of the drawing, in the
 * same place and turned the same way: see `plan/floating.ts`. On the map the website moves each one by itself.
 */
export async function floatBuoys(buoys: Document): Promise<void> {
  const root = buoys.getRoot();
  const before = root.listNodes();
  const [scene] = root.listScenes();
  const body = called(buoys, 'move_body').getMesh();
  const afloat = buoysOnMap.flatMap(({ emblem, x, z }) => {
    const turn = goodSideOf(emblem) ?? 0;
    const sign = called(buoys, `move_${emblem}`).getMesh();
    return [
      buoys
        .createNode()
        .setMesh(body && painted(body, paints[emblem]))
        .setTranslation([x, 0, z]),
      buoys
        .createNode()
        .setMesh(sign)
        .setTranslation([x, signHeight, z])
        .setRotation([0, Math.sin(turn / 2), 0, Math.cos(turn / 2)]),
    ];
  });
  for (const node of before) node.dispose();
  for (const node of afloat) scene?.addChild(node);
  await buoys.transform(prune({ propertyTypes: [PropertyType.MESH, PropertyType.ACCESSOR] }));
}
