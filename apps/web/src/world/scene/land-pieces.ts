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

import { type Landing, landingAt, type TimeMap } from '../domain/entrance/time-map.ts';
import { landingScale } from './reveal.ts';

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

function timeVertices(mesh: Mesh, map: TimeMap): void {
  const position: BufferAttribute | InterleavedBufferAttribute =
    mesh.geometry.getAttribute('position');
  const { count } = position;
  const corners = mesh.geometry.index?.array ?? Uint32Array.from({ length: count }, (_, i) => i);
  const parts = findParts(corners, count);
  // The middle of each part, added up in the vertex that gives it its name
  const sums = new Float32Array(count * 4);
  const point = new Vector3();
  for (let vertex = 0; vertex < count; vertex++) {
    point.fromBufferAttribute(position, vertex).applyMatrix4(mesh.matrixWorld);
    const at = (parts[vertex] ?? 0) * 4;
    sums[at] = (sums[at] ?? 0) + point.x;
    sums[at + 1] = (sums[at + 1] ?? 0) + point.y;
    sums[at + 2] = (sums[at + 2] ?? 0) + point.z;
    sums[at + 3] = (sums[at + 3] ?? 0) + 1;
  }
  const landings = new Uint16Array(count * 2);
  for (let vertex = 0; vertex < count; vertex++) {
    if (parts[vertex] !== vertex) continue;
    const [x = 0, y = 0, z = 0, many = 1] = sums.subarray(vertex * 4, vertex * 4 + 4);
    write(landings, vertex, landingAt(map, x / many, z / many), y / many);
  }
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

/** Tells everything in a layer when it has to land. */
export function timeLayer(layer: Group, map: TimeMap): void {
  layer.traverse((object) => {
    if (!(object instanceof Mesh) || object.geometry.hasAttribute('_road')) return;
    if (isInstanced(object)) timeInstances(object, map);
    else timeVertices(object, map);
  });
}

/** Once everything has landed, the times only take room. */
export function forgetTimes(layer: Group): void {
  layer.traverse((object) => {
    if (object instanceof Mesh) object.geometry.deleteAttribute('landing');
  });
}
