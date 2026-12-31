import {
  type BufferAttribute,
  BufferGeometry,
  type Group,
  InstancedBufferAttribute,
  type InstancedMesh,
  type InterleavedBufferAttribute,
  Matrix4,
  Mesh,
  Uint16BufferAttribute,
  Vector3,
} from 'three';

import { type Landing, landingAt, type TimeMap } from '../../domain/entrance/time-map.ts';
import { landingScale } from '../materials/reveal.ts';
import { createTurns } from '../turns.ts';

/** The top of a tower comes a bit after its door. In seconds for each metre. */
const lag = 0.03;

const pack = (value: number) => Math.min(65_535, Math.round((value / landingScale) * 65_535));

function write(to: Uint16Array, index: number, { lands, fallsFrom, ground }: Landing, y: number) {
  const later = ground === null ? 0 : Math.min(0.5, Math.max(0, y - ground) * lag);
  to[index * 2] = pack(lands + later);
  to[index * 2 + 1] = pack(fallsFrom);
}

/** Which vertices hold together: a wall, a roof, a whole tower. Each one gets the name of one of them. */
export function findParts(corners: ArrayLike<number>, vertices: number): Uint32Array {
  const parts = Uint32Array.from({ length: vertices }, (_, index) => index);
  const nameOf = (vertex: number): number => {
    let at = vertex;
    for (;;) {
      const above = parts[at] ?? at;
      if (above === at) return at;
      const next = parts[above] ?? above;
      parts[at] = next;
      at = next;
    }
  };
  for (let corner = 0; corner + 2 < corners.length; corner += 3) {
    const first = nameOf(corners[corner] ?? 0);
    parts[nameOf(corners[corner + 1] ?? 0)] = first;
    parts[nameOf(corners[corner + 2] ?? 0)] = first;
  }
  for (let vertex = 0; vertex < vertices; vertex++) parts[vertex] = nameOf(vertex);
  return parts;
}

/** A town is one mesh, with a hundred thousand points: it stops to let the page breathe between one part and the next. */
async function timeVertices(
  mesh: Mesh,
  map: TimeMap,
  turn: ReturnType<typeof createTurns>,
): Promise<void> {
  const position: BufferAttribute | InterleavedBufferAttribute =
    mesh.geometry.getAttribute('position');
  const { count } = position;
  const corners = mesh.geometry.index?.array ?? Uint32Array.from({ length: count }, (_, i) => i);
  const parts = findParts(corners, count);
  await turn();
  // The middle of each part, added up in the vertex that gives it its name
  const sums = new Float32Array(count * 4);
  for (let vertex = 0; vertex < count; vertex++) {
    const at = (parts[vertex] ?? 0) * 4;
    sums[at] = (sums[at] ?? 0) + position.getX(vertex);
    sums[at + 1] = (sums[at + 1] ?? 0) + position.getY(vertex);
    sums[at + 2] = (sums[at + 2] ?? 0) + position.getZ(vertex);
    sums[at + 3] = (sums[at + 3] ?? 0) + 1;
  }
  await turn();
  const middle = new Vector3();
  const landings = new Uint16Array(count * 2);
  for (let vertex = 0; vertex < count; vertex++) {
    if (parts[vertex] !== vertex) continue;
    // The middle of some points goes where they go: it is moved once, and not each one of them
    const { x, y, z } = middle
      .fromArray(sums, vertex * 4)
      .divideScalar(sums[vertex * 4 + 3] ?? 1)
      .applyMatrix4(mesh.matrixWorld);
    write(landings, vertex, landingAt(map, x, z), y);
  }
  await turn();
  for (let vertex = 0; vertex < count; vertex++) {
    const part = parts[vertex] ?? 0;
    landings[vertex * 2] = landings[part * 2] ?? 0;
    landings[vertex * 2 + 1] = landings[part * 2 + 1] ?? 0;
  }
  mesh.geometry.setAttribute('landing', new Uint16BufferAttribute(landings, 2, true));
}

/** Trees and other things that are many times the same: each one lands on its own. */
function timeInstances(mesh: InstancedMesh, map: TimeMap): void {
  const landings = new Uint16Array(mesh.count * 2);
  const matrix = new Matrix4();
  const place = new Vector3();
  for (let index = 0; index < mesh.count; index++) {
    mesh.getMatrixAt(index, matrix);
    place.setFromMatrixPosition(matrix.premultiply(mesh.matrixWorld));
    write(landings, index, landingAt(map, place.x, place.z), place.y);
  }
  // Two groups of trees can share their model, and each one has its own times
  const { geometry } = mesh;
  mesh.geometry = new BufferGeometry();
  mesh.geometry.setIndex(geometry.index);
  for (const [name, attribute] of Object.entries(geometry.attributes)) {
    mesh.geometry.setAttribute(name, attribute);
  }
  mesh.geometry.setAttribute('landing', new InstancedBufferAttribute(landings, 2, true));
}

const isInstanced = (mesh: Mesh): mesh is InstancedMesh => 'isInstancedMesh' in mesh;

/** Tells everything in a layer when it has to land. A town has many things: it is done a bit at a time. */
export async function timeLayer(layer: Group, map: TimeMap): Promise<void> {
  const meshes: Mesh[] = [];
  layer.traverse((object) => {
    if (object instanceof Mesh && !object.geometry.hasAttribute('_road')) meshes.push(object);
  });
  const turn = createTurns();
  for (const mesh of meshes) {
    // One after another: that is the point
    // oxlint-disable-next-line no-await-in-loop, react-doctor/async-await-in-loop
    if (!isInstanced(mesh)) await timeVertices(mesh, map, turn);
    else timeInstances(mesh, map);
    // eslint-disable-next-line no-await-in-loop
    await turn();
  }
}

/** Once everything has landed, the times only take room. */
export function forgetTimes(layer: Group): void {
  layer.traverse((object) => {
    if (object instanceof Mesh) object.geometry.deleteAttribute('landing');
  });
}
