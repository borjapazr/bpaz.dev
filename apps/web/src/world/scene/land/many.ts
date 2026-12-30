import {
  BufferAttribute,
  DoubleSide,
  DynamicDrawUsage,
  InstancedBufferAttribute,
  InstancedMesh,
  Matrix4,
  MeshBasicMaterial,
  type Object3D,
  type TypedArray,
  Vector3,
} from 'three';

import { awayFrom, type Level, reachOf, type Sight } from '../../domain/levels.ts';

/** How many neighbours are looked at together before looking at each one. They come sorted by where they are. */
const handful = 48;
/** With fewer copies than this there is nothing to win. */
const fewest = 12;
/** In a hand a dot is so small that a tree has to take more of them before anybody can count its leaves. */
const inHand = 0.65;

/** All the copies of one thing. */
interface Kind {
  /** The piece where they are. Two versions of a town are never seen at once. */
  readonly piece: Object3D;
  readonly near: InstancedMesh;
  readonly far: InstancedMesh | null;
  /** Their shadows, that do not depend on who looks. */
  readonly shade: InstancedMesh | null;
  readonly count: number;
  /** Where each one is, as its mesh says it: sixteen numbers. */
  readonly homes: Float32Array;
  readonly tints: Float32Array | null;
  /** When each one lands, while the map is built in front of somebody. */
  readonly landings: TypedArray | null;
  /** Where each one is on the map, and how big: four numbers. The same for each handful of them. */
  readonly balls: Float32Array;
  readonly handfuls: Float32Array;
  /** Parts of its size that its thinnest side takes. */
  readonly thin: number;
}

export interface Many {
  /** Takes charge of what repeats in a layer. */
  add(layer: Object3D): void;
  /** The layer is not on the map any more. */
  forget(layer: Object3D): void;
  /** Changes where the copies of something are, such as the leaves of the vines: `homes` has sixteen numbers for each. */
  readonly change: (what: Object3D, how: (homes: Float32Array) => void) => void;
  /** Their shadows are only there while the ones of the map are drawn. The rest of the time they would cost for nothing. */
  castShadows(isDrawingThem: boolean): void;
  /** Where each one is and how big, in metres: x, y and z of its middle, and its radius. */
  visit(each: (x: number, y: number, z: number, radius: number) => void): void;
  /** Sorts them from where the map is looked at now. If the picture is the same as before, it costs nothing. */
  look(sight: Sight, hasChanged: boolean): void;
}

/** What only casts a shadow wears: the sun just wants to know which sides of it there are. */
const [oneSide, bothSides] = [new MeshBasicMaterial(), new MeshBasicMaterial({ side: DoubleSide })];

const matrix = new Matrix4();
const middle = new Vector3();
const size = new Vector3();

const isFar = (mesh: InstancedMesh): boolean => mesh.geometry.userData['far'] === true;

/**
 * What repeats comes from the file as one mesh. If it has two shapes, with all its faces and with a few, it comes as a
 * group with both, and nobody else in it. In a piece that is seen from afar there is only the second one.
 */
function pairsOf(layer: Object3D): readonly (readonly [InstancedMesh, InstancedMesh | null])[] {
  const pairs: (readonly [InstancedMesh, InstancedMesh | null])[] = [];
  const paired = new Set<Object3D>();
  layer.traverse((object) => {
    const [one, other, ...rest] = object.children;
    if (!(one instanceof InstancedMesh) || !(other instanceof InstancedMesh)) return;
    if (rest.length > 0 || isFar(one) === isFar(other)) return;
    pairs.push(isFar(one) ? [other, one] : [one, other]);
    paired.add(one).add(other);
  });
  layer.traverse((object) => {
    if (object instanceof InstancedMesh && !paired.has(object)) pairs.push([object, null]);
  });
  return pairs;
}

const landingsOf = ({ geometry }: InstancedMesh): BufferAttribute | null => {
  const landings = geometry.getAttribute('landing');
  return landings instanceof BufferAttribute ? landings : null;
};

/** Its own numbers for each one that is drawn: they change with who looks. */
function makeRoom(mesh: InstancedMesh, count: number): void {
  mesh.instanceMatrix = new InstancedBufferAttribute(new Float32Array(count * 16), 16);
  mesh.instanceMatrix.setUsage(DynamicDrawUsage);
  if (mesh.instanceColor) {
    mesh.instanceColor = new InstancedBufferAttribute(new Float32Array(count * 3), 3);
    mesh.instanceColor.setUsage(DynamicDrawUsage);
  }
  if (landingsOf(mesh)) {
    const landings = new InstancedBufferAttribute(new Uint16Array(count * 2), 2, true);
    mesh.geometry.setAttribute('landing', landings.setUsage(DynamicDrawUsage));
  }
  // It has been looked at one by one, and what the whole mesh takes says nothing
  mesh.frustumCulled = false;
  mesh.castShadow = false;
  mesh.count = 0;
  mesh.visible = false;
}

/**
 * Only for the sun: for who looks it has no copies. It wears nothing of what it is a shade of, or each kind of tree would
 * ask for one more shader, to draw nothing.
 */
function castOnly(mesh: InstancedMesh, homes: Float32Array, count: number): InstancedMesh {
  const { side } = [mesh.material].flat()[0] ?? {};
  const shade = new InstancedMesh(mesh.geometry, side === DoubleSide ? bothSides : oneSide, 0);
  shade.instanceMatrix = new InstancedBufferAttribute(homes, 16);
  shade.matrixAutoUpdate = false;
  shade.matrix.copy(mesh.matrix);
  shade.matrixWorldNeedsUpdate = true;
  shade.castShadow = true;
  shade.frustumCulled = false;
  shade.visible = false;
  shade.count = 0;
  shade.onBeforeShadow = () => {
    shade.count = count;
  };
  shade.onAfterShadow = () => {
    shade.count = 0;
  };
  return shade;
}

/** Where each copy is on the map and the ball that it fits in, and the same for each handful. */
function measure({
  near,
  count,
  homes,
  balls,
  handfuls,
}: Pick<Kind, 'near' | 'count' | 'homes' | 'balls' | 'handfuls'>): void {
  const { boundingSphere } = near.geometry;
  if (!boundingSphere) return;
  for (let index = 0; index < count; index++) {
    matrix.fromArray(homes, index * 16).premultiply(near.matrixWorld);
    middle
      .copy(boundingSphere.center)
      .applyMatrix4(matrix)
      .toArray(balls, index * 4);
    balls[index * 4 + 3] = boundingSphere.radius * matrix.getMaxScaleOnAxis();
  }
  for (let from = 0; from < count; from += handful) {
    const to = Math.min(count, from + handful);
    middle.set(0, 0, 0);
    for (let index = from; index < to; index++) {
      middle.x += (balls[index * 4] ?? 0) / (to - from);
      middle.y += (balls[index * 4 + 1] ?? 0) / (to - from);
      middle.z += (balls[index * 4 + 2] ?? 0) / (to - from);
    }
    let radius = 0;
    for (let index = from; index < to; index++) {
      const away = Math.hypot(
        (balls[index * 4] ?? 0) - middle.x,
        (balls[index * 4 + 1] ?? 0) - middle.y,
        (balls[index * 4 + 2] ?? 0) - middle.z,
      );
      radius = Math.max(radius, away + (balls[index * 4 + 3] ?? 0));
    }
    middle.toArray(handfuls, (from / handful) * 4);
    handfuls[(from / handful) * 4 + 3] = radius;
  }
}

const ballAway = (sight: Sight, balls: Float32Array, at: number): number =>
  awayFrom(sight, balls[at] ?? 0, balls[at + 1] ?? 0, balls[at + 2] ?? 0, balls[at + 3] ?? 0);

/** Only what has changed goes to the card. With no copies it is not even asked: that costs as much as drawing one. */
function send(mesh: InstancedMesh, count: number): void {
  mesh.count = count;
  mesh.visible = count > 0;
  if (count === 0) return;
  for (const attribute of [mesh.instanceMatrix, mesh.instanceColor, landingsOf(mesh)]) {
    if (!attribute) continue;
    attribute.clearUpdateRanges();
    attribute.addUpdateRange(0, count * attribute.itemSize);
    attribute.needsUpdate = true;
  }
}

/**
 * A country has four thousand trees and nine thousand blades of grass, and from afar a tree is ten dots. Drawn all
 * of them with all their leaves they were most of what the card had to do. Here each one gets the detail that can be
 * seen from where the camera is, and the ones that are not on the screen are not drawn.
 */
export function createMany(isInHand: boolean): Many {
  const keen = isInHand ? inHand : 1;
  const kinds = new Map<InstancedMesh, Kind>();
  let isNew = true;

  function add(layer: Object3D): void {
    for (const [near, far] of pairsOf(layer)) {
      const { count, geometry } = near;
      if (count < fewest) {
        if (far) far.visible = false;
        continue;
      }
      geometry.computeBoundingSphere();
      geometry.computeBoundingBox();
      geometry.boundingBox?.getSize(size);
      const homes = Float32Array.from(near.instanceMatrix.array);
      const handfuls = Math.ceil(count / handful);
      const kind: Kind = {
        piece: layer,
        near,
        far,
        shade: near.castShadow ? castOnly(far ?? near, homes, count) : null,
        count,
        homes,
        tints: near.instanceColor ? Float32Array.from(near.instanceColor.array) : null,
        landings: landingsOf(near)?.array.slice() ?? null,
        balls: new Float32Array(count * 4),
        handfuls: new Float32Array(handfuls * 4),
        thin:
          Math.min(size.x, size.y, size.z) /
          Math.max(1e-6, (geometry.boundingSphere?.radius ?? 1) * 2),
      };
      measure(kind);
      kinds.set(near, kind);
      makeRoom(near, count);
      if (far) makeRoom(far, count);
      if (kind.shade) near.parent?.add(kind.shade);
    }
    isNew = true;
  }

  /** Copies the ones that are together in the file to where they are drawn from, and says how many are there by now. */
  function put(kind: Kind, to: InstancedMesh, at: number, start: number, end: number): number {
    to.instanceMatrix.array.set(kind.homes.subarray(start * 16, end * 16), at * 16);
    if (kind.tints && to.instanceColor) {
      to.instanceColor.array.set(kind.tints.subarray(start * 3, end * 3), at * 3);
    }
    // Once everything has landed they are gone from the shape, and there is nothing to copy
    if (kind.landings) {
      landingsOf(to)?.array.set(kind.landings.subarray(start * 2, end * 2), at * 2);
    }
    return at + end - start;
  }

  function sort(kind: Kind, sight: Sight): void {
    const { near, far, count, balls, handfuls, thin } = kind;
    // From how far on something of a radius of one metre is drawn with few faces, and is not drawn. It grows with it
    const reach = reachOf(sight.dots * keen, 1, thin * 2);
    let [nears, fars] = [0, 0];
    // Neighbours are almost always seen the same, and they are copied together
    let [from, level]: [number, Level] = [0, 'none'];
    const end = (to: number): void => {
      if (level === 'near') nears = put(kind, near, nears, from, to);
      else if (level === 'far') fars = put(kind, far ?? near, fars, from, to);
    };
    const go = (index: number, next: Level): void => {
      if (next === level) return;
      end(index);
      [from, level] = [index, next];
    };
    for (let first = 0; first < count; first += handful) {
      const at = (first / handful) * 4;
      if (ballAway(sight, handfuls, at) < 0) {
        go(first, 'none');
        continue;
      }
      const last = Math.min(count, first + handful);
      for (let index = first; index < last; index++) {
        const away = ballAway(sight, balls, index * 4);
        const wide = balls[index * 4 + 3] ?? 0;
        if (away < 0 || away > reach.none * wide) go(index, 'none');
        else go(index, far && away > reach.far * wide ? 'far' : 'near');
      }
    }
    end(count);
    send(near, nears);
    if (far) send(far, fars);
  }

  return {
    add,
    forget(layer) {
      for (const [near, { piece }] of kinds) if (piece === layer) kinds.delete(near);
    },
    change(what, how) {
      for (const [near] of pairsOf(what)) {
        const kind = kinds.get(near);
        if (!kind) continue;
        how(kind.homes);
        if (kind.shade) kind.shade.instanceMatrix.needsUpdate = true;
        isNew = true;
      }
    },
    visit(each) {
      for (const { balls } of kinds.values()) {
        for (let at = 0; at < balls.length; at += 4) {
          each(balls[at] ?? 0, balls[at + 1] ?? 0, balls[at + 2] ?? 0, balls[at + 3] ?? 0);
        }
      }
    },
    castShadows(isDrawingThem) {
      for (const { shade } of kinds.values()) if (shade) shade.visible = isDrawingThem;
    },
    look(sight, hasChanged) {
      if (!isNew && !hasChanged) return;
      isNew = false;
      for (const kind of kinds.values()) if (kind.piece.visible) sort(kind, sight);
    },
  };
}
