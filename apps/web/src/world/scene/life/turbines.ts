import { BufferGeometry, Float32BufferAttribute, type Group, Mesh, Vector3 } from 'three';

import type { Moving } from './moving.ts';

/** Where the axis of each one is. */
const hubs = [
  new Vector3(74.4, 9.18, -92.03),
  new Vector3(79.2, 7.95, -95.63),
  new Vector3(81.6, 9.42, -88.63),
  new Vector3(76.2, 11.36, -85.03),
  new Vector3(84.2, 8.64, -82.63),
] as const;
/** All of them look at where the wind comes from. */
const axis = new Vector3(Math.sin(-0.5), 0, Math.cos(-0.5));
const reach = 4;
const thickness = 0.2;

/** The corners of a mesh that are blades of a turbine: near its hub, and in the plane where they turn. */
function findBlades(mesh: Mesh, hub: Vector3, fallen: number): number[] {
  const position = mesh.geometry.getAttribute('position');
  const corners = mesh.geometry.index;
  if (!corners) return [];
  const point = new Vector3();
  const isBlade = Array.from({ length: position.count }, (_, vertex) => {
    point.fromBufferAttribute(position, vertex).applyMatrix4(mesh.matrixWorld).sub(hub);
    point.y -= fallen;
    return point.length() < reach && Math.abs(point.dot(axis)) < thickness;
  });
  const blades: number[] = [];
  for (let corner = 0; corner + 2 < corners.count; corner += 3) {
    const triangle = [corner, corner + 1, corner + 2];
    if (triangle.every((one) => isBlade[corners.getX(one)])) blades.push(...triangle);
  }
  return blades;
}

/** Takes the blades off a mesh and makes them a piece of their own, round their hub. */
function takeOff(mesh: Mesh, hub: Vector3, fallen: number): Mesh | null {
  const blades = findBlades(mesh, hub, fallen);
  const corners = mesh.geometry.index;
  if (blades.length === 0 || !corners) return null;
  const taken = new BufferGeometry();
  for (const [name, attribute] of Object.entries(mesh.geometry.attributes)) {
    const { itemSize } = attribute;
    const values = blades.flatMap((corner) =>
      Array.from({ length: itemSize }, (_, part) =>
        attribute.getComponent(corners.getX(corner), part),
      ),
    );
    taken.setAttribute(name, new Float32BufferAttribute(values, itemSize));
  }
  taken.applyMatrix4(mesh.matrixWorld).translate(-hub.x, -hub.y - fallen, -hub.z);
  // What is left behind is a triangle with no surface, which is never drawn
  for (const corner of blades) corners.setX(corner, 0);
  corners.needsUpdate = true;
  const rotor = new Mesh(taken, mesh.material);
  rotor.position.copy(hub);
  rotor.receiveShadow = true;
  return rotor;
}

/**
 * Wind turbines: half a minute for a turn in calm weather, and three times faster in a storm. Their
 * blades came with the map, stuck to everything else, and here they come loose.
 */
export function createTurbines(layer: Group): Moving {
  // It may be still coming down from the sky
  const fallen = layer.position.y;
  layer.updateMatrixWorld(true);
  const meshes: Mesh[] = [];
  layer.traverse((object) => {
    if (object instanceof Mesh && !('isInstancedMesh' in object)) meshes.push(object);
  });
  const rotors = hubs.flatMap((hub) => meshes.flatMap((mesh) => takeOff(mesh, hub, fallen) ?? []));
  let wind = 0.2;
  let angle = 0;
  return {
    objects: rotors,
    paint(mood) {
      ({ wind } = mood);
    },
    move(elapsed) {
      angle -= elapsed * (0.16 + wind * 0.42);
      for (const [index, rotor] of rotors.entries()) {
        // None of them goes exactly as fast as the next one
        rotor.quaternion.setFromAxisAngle(axis, angle * (0.94 + (index % 3) * 0.06));
      }
    },
  };
}
