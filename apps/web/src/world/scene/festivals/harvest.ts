import {
  Color,
  DoubleSide,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshLambertMaterial,
  Object3D,
  Vector3,
} from 'three';

import type { HeightMap } from '../../domain/height-map.ts';
import {
  armsLength,
  boxesOnJetty,
  harvesterTall,
  jetty,
  pickers,
  pickingAt,
  pickingPose,
  porterAt,
  rowNear,
  stairs,
} from '../../domain/life/harvest.ts';
import type { Pose } from '../../domain/life/pose.ts';
import { smoothRoute } from '../../domain/life/smooth-route.ts';
import { roams } from '../camera/lookout.ts';
import { loadModel } from '../land/load-layer.ts';
import { createFigure, type Figure } from '../life/figure.ts';
import { type Moving, shapeOf } from '../life/moving.ts';
import { extendMaterial } from '../materials/extend-material.ts';
import { streetLight } from '../materials/street-light.ts';

const boxColours = ['#b3262c', '#2747b8', '#d8a11d'] as const;
/** Metres of two steps, on a slope and with something to carry. */
const stride = 0.86;

/** Every vine of the terraces, as it stands on the map. */
function vinesIn(nature: Group | null): readonly Vector3[] {
  const found = nature?.getObjectByName('season_vines');
  const vines =
    found instanceof InstancedMesh
      ? found
      : found?.children.find((one) => one instanceof InstancedMesh);
  if (!(vines instanceof InstancedMesh)) return [];
  const place = new Matrix4();
  vines.updateWorldMatrix(true, false);
  return Array.from({ length: vines.count }, (_, index) => {
    vines.getMatrixAt(index, place);
    return new Vector3().setFromMatrixPosition(place).applyMatrix4(vines.matrixWorld);
  });
}

/** One of them, with a shirt of their own colour. */
function dress(file: Group, shirt: string): { readonly whole: Group; readonly figure: Figure } {
  const parts = file.clone(true);
  for (const name of ['bunch', 'basket', 'box', 'load']) {
    parts.getObjectByName(`move_${name}`)?.removeFromParent();
  }
  const [skin, cloth] = ['#ffffff', shirt].map((color) => {
    const material = new MeshLambertMaterial({ vertexColors: true, side: DoubleSide, color });
    extendMaterial(material, [streetLight]);
    return material;
  });
  parts.traverse((one) => {
    if (!(one instanceof Mesh)) return;
    const name = `${one.name} ${one.parent?.name ?? ''}`;
    // The neck comes with the shirt, and nobody can tell under a beard of shade
    const isCloth = /move_(?:shirt|arm|forearm)/.test(name);
    one.material = (isCloth ? cloth : skin) ?? one.material;
  });
  const figure = createFigure(parts);
  for (const side of ['left', 'right'] as const) {
    const fingers = parts.getObjectByName(`move_fingers-${side}`);
    if (fingers) figure.hands[side].attach(fingers);
  }
  const whole = new Group();
  whole.scale.setScalar(harvesterTall);
  whole.add(parts);
  whole.traverse((one) => {
    one.castShadow = true;
  });
  return { whole, figure };
}

const carrying = (bends: number, isLoaded: boolean, step: number): Pose => ({
  left: isLoaded ? [0.35, 0.5, 1.9, 0.5] : [0.18, Math.sin(step) * -0.5, 0.5, 0.1],
  right: isLoaded ? [0.3, 0.5, 1.9, 0.5] : [0.18, Math.sin(step) * 0.5, 0.5, 0.1],
  crouch: 0.08 + bends * 0.75,
  lean: 0.05 + bends * 0.65,
  yaw: 0,
  pitch: -0.1,
});

/**
 * The harvest of the Ribeira Sacra: grapes on the vines, somebody at each row with a basket, and one more
 * who goes down the stairs with a box, leaves it on the jetty and goes up for another.
 */
export async function createHarvest(nature: Group | null, ground: HeightMap): Promise<Moving> {
  const file = await loadModel('grape-harvest');
  const vines = vinesIn(nature);
  const paint = new MeshLambertMaterial({ vertexColors: true });
  extendMaterial(paint, [streetLight]);
  const place = new Object3D();

  const bunches = new InstancedMesh(shapeOf(file, 'move_bunch'), paint, Math.max(1, vines.length));
  bunches.castShadow = true;
  for (const [index, { x, y, z }] of vines.entries()) {
    // Each one on its side, and most of them where they are seen: to the south
    const own = Math.sin(index * 12.9898) * 43758.5453;
    const turn = (own - Math.floor(own) - 0.5) * 2.6;
    place.position.set(x + Math.sin(turn) * 0.13, y - 0.01, z + Math.cos(turn) * 0.13);
    place.rotation.set(0, own % 6.28, 0);
    place.scale.setScalar(0.85 + (index % 5) * 0.09);
    place.updateMatrix();
    bunches.setMatrixAt(index, place.matrix);
  }

  const boxes = new InstancedMesh(shapeOf(file, 'move_box'), paint.clone(), boxesOnJetty);
  extendMaterial(boxes.material, [streetLight]);
  boxes.castShadow = true;
  const loads = new InstancedMesh(shapeOf(file, 'move_load'), paint, boxesOnJetty);
  for (const one of [bunches, boxes, loads]) roams(one);
  const colour = new Color();
  for (let index = 0; index < boxesOnJetty; index++) {
    place.position.set(
      jetty.x + (index % 2) * 0.43,
      jetty.y + (index >= 4 ? 0.21 : 0),
      jetty.z + (Math.floor(index / 2) % 2) * 0.3,
    );
    place.rotation.set(0, (index % 3) * 0.08 - 0.08, 0);
    place.scale.setScalar(0.94);
    place.updateMatrix();
    for (const one of [boxes, loads]) one.setMatrixAt(index, place.matrix);
    boxes.setColorAt(index, colour.set(boxColours[index % boxColours.length] ?? '#fff'));
  }

  const hands = pickers.flatMap(({ shirt, vines: count, ...near }, index) => {
    const row = rowNear(vines, near, count);
    if (row.length < 2) return [];
    const one = dress(file, shirt);
    const basket = new Mesh(shapeOf(file, 'move_basket'), paint);
    basket.castShadow = true;
    one.figure.hands.left.add(basket);
    return [{ ...one, row, basket, late: index * 2.3 }];
  });

  const porter = dress(file, '#d9d3c4');
  const load = new Mesh(shapeOf(file, 'move_box'), paint.clone());
  extendMaterial(load.material, [streetLight]);
  load.castShadow = true;
  // Against the chest, with both arms round it
  load.position.set(0, 0.42, 0.27);
  load.add(new Mesh(shapeOf(file, 'move_load'), paint));
  porter.whole.add(load);
  const way = smoothRoute(
    stairs.map(([x, y, z]) => [x, y, z]),
    false,
  );

  function show(seconds: number): void {
    for (const { whole, figure, row, basket, late } of hands) {
      const picking = pickingAt(seconds + late, row.length);
      const [one, other] = [row[Math.floor(picking.vine)], row[Math.ceil(picking.vine)]];
      if (!one || !other) continue;
      const part = picking.vine % 1;
      const x = one.x + (other.x - one.x) * part;
      const z = one.z + (other.z - one.z) * part + armsLength;
      whole.position.set(x, ground.smoothAt(x, z), z);
      // Facing the vine, and where they go while they go
      whole.rotation.y = Math.PI - picking.way * picking.walking * 1.35;
      const pose = pickingPose(picking);
      figure.take(pose, (x * (Math.PI * 2)) / stride, picking.walking * 0.7);
      figure.head.rotation.x = -pose.pitch;
      // A basket hangs down, whatever the arm does
      const [, forward, bend] = pose.left;
      basket.rotation.x = forward + bend - pose.lean;
    }
    const { along, isLoaded, bends, isDown, boxes: left } = porterAt(seconds);
    const { x, y, z, turn } = way.at(along * way.length);
    const step = (along * way.length * Math.PI * 2) / stride;
    const isWalking = bends === 0;
    porter.whole.position.set(x, y, z);
    porter.whole.rotation.y = turn + Math.PI / 2 + (isDown || !isWalking ? 0 : Math.PI);
    porter.figure.take(carrying(bends, isLoaded, step), step, isWalking ? 0.8 : 0);
    load.visible = isLoaded;
    load.position.y = 0.42 - bends * 0.3;
    load.material.color.set(boxColours[left % boxColours.length] ?? '#fff');
    boxes.count = left;
    loads.count = left;
  }
  show(0);
  return {
    objects: [bunches, boxes, loads, porter.whole, ...hands.map(({ whole }) => whole)],
    paint() {
      // They take the light of the map, as everybody else
    },
    move(_elapsed, seconds) {
      show(seconds);
    },
  };
}
