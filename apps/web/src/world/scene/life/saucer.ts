import {
  AdditiveBlending,
  CircleGeometry,
  Color,
  ConeGeometry,
  DoubleSide,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  ShaderMaterial,
  SphereGeometry,
} from 'three';

import type { Point3 } from '../../domain/camera.ts';
import { shapeOf } from './moving.ts';

const bulbs = 12;

/** A soft light, for flames and for what a beam leaves on the grass. */
export function glowMaterial(colour: Color): ShaderMaterial {
  return new ShaderMaterial({
    uniforms: { colour: { value: colour } },
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    vertexShader: `varying vec2 at; void main() {
      at = uv * 2.0 - 1.0;
      vec4 centre = vec4(position, 1.0);
      #ifdef USE_INSTANCING
        // They look at whoever looks at them
        vec4 seen = modelViewMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
        seen.xy += position.xy * length(instanceMatrix[0].xyz);
        gl_Position = projectionMatrix * seen;
      #else
        gl_Position = projectionMatrix * modelViewMatrix * centre;
      #endif
    }`,
    fragmentShader: `uniform vec3 colour; varying vec2 at; void main() {
      float far = length(at);
      float light = smoothstep(0.16, 0.05, far) + exp(-far * 5.0) * smoothstep(1.0, 0.2, far) * 0.7;
      gl_FragColor = vec4(colour * light, 1.0);
      #include <colorspace_fragment>
    }`,
  });
}

export interface Saucer {
  readonly saucer: Group;
  /** What its light leaves on the ground. */
  readonly pool: Mesh;
  /** Where it is, how much of its beam there is, and how high the ground under it. */
  show(at: Point3, beam: number, floor: number, seconds: number): void;
}

/** The one that takes cows in Frades, and that takes home who was in a basket. */
export function createSaucer(parts: Group): Saucer {
  const clock = { value: 0 };
  const saucer = new Group();
  const metal = new MeshLambertMaterial({ color: '#b9c3cd', emissive: '#1d2a3a' });
  const dome = new Mesh(
    new SphereGeometry(0.62, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2),
    new MeshBasicMaterial({ color: '#7fe8c6', transparent: true, opacity: 0.82 }),
  );
  dome.position.y = 0.28;
  const bulb = new InstancedMesh(new SphereGeometry(0.085, 8, 6), new MeshBasicMaterial(), bulbs);
  const place = new Matrix4();
  const tint = new Color();
  for (let index = 0; index < bulbs; index++) {
    const angle = (index / bulbs) * Math.PI * 2;
    bulb.setMatrixAt(
      index,
      place.makeTranslation(Math.cos(angle) * 1.42, -0.07, Math.sin(angle) * 1.42),
    );
    bulb.setColorAt(index, tint.set('#000'));
  }
  const beamPower = { value: 0 };
  const beam = new Mesh(
    new ConeGeometry(1.8, 8, 32, 1, true).translate(0, -4, 0),
    new ShaderMaterial({
      uniforms: { power: beamPower, seconds: clock },
      transparent: true,
      depthWrite: false,
      side: DoubleSide,
      blending: AdditiveBlending,
      vertexShader: `varying vec2 at; varying float away; void main() {
        at = uv;
        vec4 seen = modelViewMatrix * vec4(position, 1.0);
        away = -seen.z;
        gl_Position = projectionMatrix * seen;
      }`,
      fragmentShader: `uniform float power; uniform float seconds; varying vec2 at; varying float away; void main() {
        float rings = 0.026 + 0.03 * step(0.5, fract(at.y * 7.0 - seconds * 1.6));
        gl_FragColor = vec4(vec3(0.35, 0.95, 0.7) * power * rings * smoothstep(0.0, 0.2, at.y), 1.0);
        // From near it is a wall of light, and what goes up in it could not be seen
        gl_FragColor.rgb *= 0.22 + 0.78 * smoothstep(3.0, 13.0, away);
        #include <colorspace_fragment>
      }`,
    }),
  );
  const pool = new Mesh(
    new CircleGeometry(3.4, 32).rotateX(-Math.PI / 2),
    glowMaterial(new Color('#2c8f69')),
  );
  saucer.add(new Mesh(shapeOf(parts, 'move_saucer'), metal), dome, bulb, beam);
  return {
    saucer,
    pool,
    show(at, power, floor, seconds) {
      clock.value = seconds;
      saucer.position.set(at.x, at.y, at.z);
      saucer.rotation.set(
        Math.sin(seconds * 1.7) * 0.05,
        seconds * 0.8,
        Math.cos(seconds * 1.3) * 0.05,
      );
      beamPower.value = power;
      beam.visible = power > 0;
      // The nearer it is, the less it opens
      const high = Math.max(0.1, (at.y - floor) / 8);
      beam.scale.set(0.35 + high * 0.65, high, 0.35 + high * 0.65);
      pool.visible = power > 0;
      pool.position.set(at.x, floor + 0.12, at.z);
      pool.scale.setScalar(0.4 + power * 0.6);
      for (let index = 0; index < bulbs; index++) {
        const isOn = (index + Math.floor(seconds * 9)) % 3 === 0;
        bulb.setColorAt(index, tint.set(isOn ? '#ffe9a0' : '#5a3d1a'));
      }
      if (bulb.instanceColor) bulb.instanceColor.needsUpdate = true;
    },
  };
}
