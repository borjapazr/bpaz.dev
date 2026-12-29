import {
  DynamicDrawUsage,
  InstancedBufferAttribute,
  InstancedMesh,
  Matrix4,
  type Object3D,
  type PerspectiveCamera,
  Quaternion,
  Vector3,
} from 'three';

import { awayFrom, reachOf, type Sight } from '../domain/levels.ts';

/** How many neighbours are looked at together before looking at each one. They come sorted by where they are. */
const handful = 48;
/** With fewer copies than this there is nothing to win. */
const fewest = 12;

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
  /** Where each one is on the map, and how big: four numbers. The same for each handful of them. */
  readonly balls: Float32Array;
  readonly handfuls: Float32Array;
  /** Parts of its size that its thinnest side takes. */
  readonly thin: number;
}

export interface Many {
  /** Takes charge of what repeats in a layer. */
  add(layer: Object3D): void;
  /** Until now each one has been landing in its own time, in the order of the file. From here on they are sorted. */
  settle(): void;
  /** Changes where the copies of something are, such as the leaves of the vines: `homes` has sixteen numbers for each. */
  readonly change: (what: Object3D, how: (homes: Float32Array) => void) => void;
  /** Their shadows are only there while the ones of the map are drawn. The rest of the time they would cost for nothing. */
  castShadows(isDrawingThem: boolean): void;
  /** Where each one is and how big, in metres: x, y and z of its middle, and its radius. */
  visit(each: (x: number, y: number, z: number, radius: number) => void): void;
  /** Sorts them from where the camera is now. If it has not moved and nothing else has changed, it costs nothing. */
  look(camera: PerspectiveCamera, dotsHigh: number, hasChanged: boolean): void;
}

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

/** Its own numbers for each one that is drawn: they change with who looks. */
function makeRoom(mesh: InstancedMesh, count: number): void {
  mesh.instanceMatrix = new InstancedBufferAttribute(new Float32Array(count * 16), 16);
  mesh.instanceMatrix.setUsage(DynamicDrawUsage);
  if (mesh.instanceColor) {
    mesh.instanceColor = new InstancedBufferAttribute(new Float32Array(count * 3), 3);
    mesh.instanceColor.setUsage(DynamicDrawUsage);
  }
  // It has been looked at one by one, and what the whole mesh takes says nothing
  mesh.frustumCulled = false;
  mesh.castShadow = false;
  mesh.count = 0;
  mesh.visible = false;
}

/** Only for the sun: for who looks it has no copies. */
function castOnly(mesh: InstancedMesh, homes: Float32Array, count: number): InstancedMesh {
  const shade = new InstancedMesh(mesh.geometry, mesh.material, 0);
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

/** Only what has changed goes to the card. With no copies it is not even asked: that costs as much as drawing one. */
function send(mesh: InstancedMesh, count: number): void {
  mesh.count = count;
  mesh.visible = count > 0;
  if (count === 0) return;
  for (const attribute of [mesh.instanceMatrix, mesh.instanceColor]) {
    if (!attribute) continue;
    attribute.clearUpdateRanges();
    attribute.addUpdateRange(0, count * attribute.itemSize);
    attribute.needsUpdate = true;
  }
}

/** The same place, for the eye: until the camera goes farther than this from it, nothing is sorted again. */
const step = { metres: 0.004, turn: 0.0016 } as const;

/**
 * A country has four thousand trees and nine thousand blades of grass, and from afar a tree is ten dots. Drawn all
 * of them with all their leaves they were most of what the card had to do. Here each one gets the detail that can be
 * seen from where the camera is, and the ones that are not on the screen are not drawn.
 */
export function createMany(): Many {
  const kinds = new Map<InstancedMesh, Kind>();
  let isSorted = false;
  let isNew = true;
  const [from, turned] = [new Vector3(), new Quaternion()];
  let seenAs = '';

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
        balls: new Float32Array(count * 4),
        handfuls: new Float32Array(handfuls * 4),
        thin:
          Math.min(size.x, size.y, size.z) /
          Math.max(1e-6, (geometry.boundingSphere?.radius ?? 1) * 2),
      };
      measure(kind);
      kinds.set(near, kind);
      if (isSorted) release(kind);
      // While they land everything is seen from afar, and the order of the file is the one of their landings
      else if (far) near.visible = false;
    }
    isNew = true;
  }

  function release({ near, far, shade, count }: Kind): void {
    makeRoom(near, count);
    if (far) makeRoom(far, count);
    if (shade) near.parent?.add(shade);
  }

  /** Copies some of them, that are together in the file, to where they are drawn from. */
  function put(kind: Kind, to: InstancedMesh, at: number, start: number, end: number): void {
    to.instanceMatrix.array.set(kind.homes.subarray(start * 16, end * 16), at * 16);
    if (kind.tints && to.instanceColor) {
      to.instanceColor.array.set(kind.tints.subarray(start * 3, end * 3), at * 3);
    }
  }

  function sort(kind: Kind, sight: Sight): void {
    const { near, far, count, balls, handfuls, thin } = kind;
    let [nears, fars] = [0, 0];
    for (let first = 0; first < count; first += handful) {
      const at = (first / handful) * 4;
      const radius = handfuls[at + 3] ?? 0;
      const away = awayFrom(
        sight,
        handfuls[at] ?? 0,
        handfuls[at + 1] ?? 0,
        handfuls[at + 2] ?? 0,
        radius,
      );
      if (away < 0) continue;
      const end = Math.min(count, first + handful);
      for (let index = first; index < end; index++) {
        const own = index * 4;
        const wide = balls[own + 3] ?? 0;
        const to = awayFrom(sight, balls[own] ?? 0, balls[own + 1] ?? 0, balls[own + 2] ?? 0, wide);
        if (to < 0) continue;
        const reach = reachOf(sight.dots, wide, wide * 2 * thin);
        if (to > reach.none) continue;
        if (far && to > reach.far) put(kind, far, fars++, index, index + 1);
        else put(kind, near, nears++, index, index + 1);
      }
    }
    send(near, nears);
    if (far) send(far, fars);
  }

  return {
    add,
    settle() {
      if (isSorted) return;
      isSorted = true;
      isNew = true;
      for (const kind of kinds.values()) release(kind);
    },
    change(what, how) {
      for (const [near, far] of pairsOf(what)) {
        const kind = kinds.get(near);
        if (!kind) continue;
        how(kind.homes);
        if (!isSorted) {
          for (const mesh of [near, far]) {
            if (!mesh) continue;
            mesh.instanceMatrix.array.set(kind.homes);
            mesh.instanceMatrix.needsUpdate = true;
          }
        }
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
    look(camera, dotsHigh, hasChanged) {
      if (!isSorted) return;
      isNew ||= hasChanged;
      const { elements: lens } = camera.projectionMatrix;
      const [wide, , , , , high, , , across, over] = lens;
      const said = `${wide.toFixed(4)} ${high.toFixed(4)} ${across.toFixed(4)} ${over.toFixed(4)} ${dotsHigh}`;
      const isNear =
        from.distanceTo(camera.position) < step.metres * Math.max(1, camera.position.y) &&
        turned.angleTo(camera.quaternion) < step.turn;
      if (!isNew && isNear && said === seenAs) return;
      isNew = false;
      seenAs = said;
      from.copy(camera.position);
      turned.copy(camera.quaternion);
      const { elements: m } = camera.matrixWorld;
      const sight: Sight = {
        x: m[12],
        y: m[13],
        z: m[14],
        ahead: [-m[8], -m[9], -m[10]],
        right: [m[0], m[1], m[2]],
        up: [m[4], m[5], m[6]],
        // The middle of the screen is not where the camera looks: a card covers a part of it
        sides: [(-1 + across) / wide, (1 + across) / wide, (-1 + over) / high, (1 + over) / high],
        dots: (dotsHigh * high) / 2,
      };
      for (const kind of kinds.values()) if (kind.piece.visible) sort(kind, sight);
    },
  };
}
