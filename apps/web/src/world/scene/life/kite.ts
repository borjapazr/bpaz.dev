import {
  BufferGeometry,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  InstancedMesh,
  Line,
  LineBasicMaterial,
  Mesh,
  MeshLambertMaterial,
  Object3D,
} from 'three';

import { bowAt, bows, kiteAt, stringAt } from '../../domain/life/kite.ts';
import { roams } from '../camera/lookout.ts';

/** Four cloths of four colours, a bit bent by the wind. In metres. */
function sail(): BufferGeometry {
  const [top, right, bottom, left, middle] = [
    [0, 0.42, 0],
    [0.36, 0.08, 0.05],
    [0, -0.5, 0],
    [-0.36, 0.08, 0.05],
    [0, 0.08, -0.05],
  ] as const;
  const cloths = [
    [top, right, [0.86, 0.09, 0.05]],
    [right, bottom, [0.95, 0.62, 0.05]],
    [bottom, left, [0.03, 0.16, 0.6]],
    [left, top, [0.92, 0.9, 0.84]],
  ] as const;
  const [points, colours] = [[] as number[], [] as number[]];
  for (const [one, other, colour] of cloths) {
    points.push(...middle, ...one, ...other);
    colours.push(...colour, ...colour, ...colour);
  }
  const shape = new BufferGeometry();
  shape.setAttribute('position', new Float32BufferAttribute(points, 3));
  shape.setAttribute('color', new Float32BufferAttribute(colours, 3));
  shape.computeVertexNormals();
  return shape;
}

/** Two triangles that meet in a knot. */
function bow(): BufferGeometry {
  const shape = new BufferGeometry();
  const points = [0, 0, 0, 0.17, 0.08, 0, 0.17, -0.08, 0, 0, 0, 0, -0.17, -0.08, 0, -0.17, 0.08, 0];
  shape.setAttribute('position', new Float32BufferAttribute(points, 3));
  shape.computeVertexNormals();
  return shape;
}

const joints = 14;

/** A kite, its string and its tail. */
export function createKite() {
  const cloth = new MeshLambertMaterial({
    vertexColors: true,
    side: DoubleSide,
    emissive: '#2a2320',
  });
  const kite = new Mesh(sail(), cloth);
  const tail = new InstancedMesh(
    bow(),
    new MeshLambertMaterial({ color: '#d8402c', side: DoubleSide, emissive: '#40100a' }),
    bows,
  );
  const cord = new BufferGeometry();
  const places = new Float32BufferAttribute(new Float32Array((joints + 1 + bows) * 3), 3);
  cord.setAttribute('position', places);
  const string = new Line(
    cord,
    new LineBasicMaterial({ color: '#f4f1e8', transparent: true, opacity: 0.75 }),
  );
  kite.scale.setScalar(1.6);
  const whole = new Group();
  whole.name = 'kite';
  whole.add(kite, tail, string);
  roams(tail);
  const place = new Object3D();
  return {
    whole,
    move(seconds: number): void {
      const { x, y, z, turn, roll } = kiteAt(seconds);
      kite.position.set(x, y, z);
      kite.rotation.set(0.45, turn, roll, 'YXZ');
      for (let joint = 0; joint <= joints; joint++) {
        const at = stringAt(joint / joints, seconds);
        places.setXYZ(joint, at.x, at.y, at.z);
      }
      for (let index = 0; index < bows; index++) {
        const at = bowAt(index, seconds);
        places.setXYZ(joints + 1 + index, at.x, at.y, at.z);
        place.position.set(at.x, at.y, at.z);
        place.rotation.set(0, at.turn, at.roll);
        place.updateMatrix();
        tail.setMatrixAt(index, place.matrix);
      }
      places.needsUpdate = true;
      cord.computeBoundingSphere();
      tail.instanceMatrix.needsUpdate = true;
    },
  };
}
