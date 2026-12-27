import {
  Color,
  DoubleSide,
  type Group,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  Object3D,
  PlaneGeometry,
  ShaderMaterial,
  SphereGeometry,
} from 'three';

import { createRoute } from '../../domain/life/route.ts';
import type { Mood } from '../moods.ts';
import { type Moving, shapeOf } from './moving.ts';
import type { Routes } from './routes.ts';

const wakeLength = { trawler: 9, launch: 13 } as const;
const lamp = { trawler: [0.5, 2.4], launch: [-0.2, 0.9] } as const;
/** How long it stays out of sight before it comes back. */
const seaTime = 14;

/** The water that opens behind a boat. */
function createWake(length: number, colour: { value: Color }, seconds: { value: number }): Mesh {
  const wake = new Mesh(
    new PlaneGeometry(length, length * 0.42).rotateX(-Math.PI / 2),
    new ShaderMaterial({
      uniforms: { foam: colour, seconds },
      transparent: true,
      depthWrite: false,
      vertexShader: `varying vec2 at; void main() {
        at = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
      fragmentShader: `uniform vec3 foam; uniform float seconds; varying vec2 at; void main() {
        float behind = 1.0 - at.x;
        float side = abs(at.y - 0.5) * 2.0;
        float arm = smoothstep(0.16, 0.0, abs(side - behind * 0.9)) * smoothstep(1.0, 0.1, behind);
        float churn = smoothstep(0.22, 0.0, side) * smoothstep(0.55, 0.0, behind);
        float broken = 0.65 + 0.35 * sin(at.x * 60.0 + seconds * 6.0 + side * 9.0);
        gl_FragColor = vec4(foam, (arm * 0.55 + churn * 0.6) * broken);
        #include <colorspace_fragment>
      }`,
    }),
  );
  wake.position.set(-length / 2 + 1, 0.05, 0);
  wake.renderOrder = 2;
  return wake;
}

/** Boats that come from the open sea, enter the ría and leave. Each one keeps to its own water. */
export function createBoats(parts: Group, { boats }: Routes): Moving {
  const material = new MeshLambertMaterial({ vertexColors: true, side: DoubleSide });
  const foam = { value: new Color('#e9f6f4') };
  const clock = { value: 0 };
  const light = new MeshBasicMaterial({ color: '#000' });
  const fleet = boats.map(({ kind, speed, points }, index) => {
    const boat = new Object3D();
    boat.add(new Mesh(shapeOf(parts, `move_${kind}`), material));
    boat.add(createWake(wakeLength[kind], foam, clock));
    const bulb = new Mesh(new SphereGeometry(0.09, 8, 6), light);
    const [ahead, up] = lamp[kind];
    bulb.position.set(ahead, up, 0);
    boat.add(bulb);
    const way = createRoute(points, false);
    return { boat, way, speed, metres: way.length * ((index * 0.31 + 0.12) % 0.9) };
  });
  return {
    objects: fleet.map(({ boat }) => boat),
    paint({ night, seaFoam }: Mood) {
      light.color.set('#ffd9a0').multiplyScalar(0.2 + night * 0.8);
      foam.value.copy(seaFoam);
    },
    move(elapsed, seconds) {
      clock.value = seconds;
      for (const [index, one] of fleet.entries()) {
        const { boat, way, speed } = one;
        one.metres += speed * elapsed;
        if (one.metres > way.length + speed * seaTime) one.metres = 0;
        boat.visible = one.metres < way.length;
        const { x, z, turn } = way.at(one.metres);
        boat.position.set(x, Math.sin(seconds * 1.3 + index) * 0.05, z);
        boat.rotation.set(
          Math.sin(seconds * 0.9 + index * 2) * 0.035,
          turn,
          Math.sin(seconds * 1.1 + index) * 0.028,
        );
      }
    },
  };
}
