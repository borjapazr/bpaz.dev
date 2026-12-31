import type { Emblem } from '@bpaz/contracts';
import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Color,
  DoubleSide,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshLambertMaterial,
  Object3D,
  PlaneGeometry,
  Points,
  ShaderMaterial,
  Vector2,
} from 'three';

import type { Buoy } from '../../domain/life/buoys.ts';
import { roams } from '../camera/lookout.ts';
import { loadModel } from '../land/load-layer.ts';
import { type Moving, shapeOf } from './moving.ts';

/** The paint of each body goes with its emblem, so that a buoy is known from far away. */
const paints: Readonly<Record<Emblem, readonly [number, number, number]>> = {
  lamp: [0.612, 0.145, 0.106],
  graph: [0.192, 0.384, 0.282],
  windows: [0.227, 0.349, 0.475],
  hexagon: [0.416, 0.318, 0.455],
  rack: [0.537, 0.384, 0.267],
  cursor: [0.506, 0.388, 0.318],
};
const rust = new Color('#8a7a66');
/** These have a good side, and it looks at where people usually look from. The rest go round. */
const hasGoodSide = new Set<Emblem>(['windows', 'hexagon', 'cursor']);
const goodSide = -0.55;
/** Where the emblem is, in metres over the water. */
const signHeight = 3.78;
const lampHeight = 4.9;
const comesUpFrom = 6;
const secondsToComeUp = 1.5;

/** How deep it still is: it comes up from under the water, a bit too much, and settles. */
function depthAfter(seconds: number): number {
  const amount = Math.min(1, Math.max(0, seconds / secondsToComeUp));
  return comesUpFrom * (1 - amount) ** 3 * (1 - amount * 2.6);
}

/** The water that a buoy moves around itself. */
function createRings(count: number, foam: { value: Color }, seconds: { value: number }) {
  return new InstancedMesh(
    new PlaneGeometry(4.4, 4.4).rotateX(-Math.PI / 2),
    new ShaderMaterial({
      uniforms: { foam, seconds },
      transparent: true,
      depthWrite: false,
      vertexShader: `varying vec2 at; varying float own; void main() {
        at = position.xz;
        own = instanceMatrix[3].x + instanceMatrix[3].z;
        gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
      }`,
      fragmentShader: `uniform vec3 foam; uniform float seconds; varying vec2 at; varying float own;
      void main() {
        float far_ = length(at);
        float angle = atan(at.y, at.x);
        float broken = 0.6 + 0.4 * sin(angle * 5.0 + seconds * 0.7 + own) * sin(angle * 9.0 - seconds + own);
        float wave = 1.24 + 0.05 * sin(seconds * 1.6 + own);
        float close = (1.0 - smoothstep(0.0, 0.2, abs(far_ - wave))) * broken;
        float leaves = fract(seconds * 0.28 + own);
        float ripple = (1.0 - smoothstep(0.0, 0.09, abs(far_ - 1.2 - leaves))) * (1.0 - leaves) * 0.5;
        gl_FragColor = vec4(foam, (close * 0.7 + ripple) * (1.0 - smoothstep(1.6, 2.2, far_)));
        #include <colorspace_fragment>
      }`,
    }),
    count,
  );
}

/** A lamp on top of each one. At night they flash in turns, as the ones that mark a channel. */
function createLamps(buoys: readonly Buoy[]) {
  const places = new BufferAttribute(new Float32Array(buoys.length * 3), 3);
  const powers = new BufferAttribute(new Float32Array(buoys.length), 1);
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', places);
  geometry.setAttribute('power', powers);
  const size = { value: 1 };
  const points = new Points(
    geometry,
    new ShaderMaterial({
      uniforms: { size },
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      vertexShader: `attribute float power; uniform float size; varying float light; void main() {
        light = power;
        vec4 seen = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * seen;
        gl_PointSize = clamp(size / -seen.z, 6.0, 420.0);
      }`,
      fragmentShader: `varying float light; void main() {
        float far_ = length(gl_PointCoord - 0.5) * 2.0;
        float glow = pow(max(0.0, 1.0 - far_), 3.0) * 0.6 + (1.0 - smoothstep(0.02, 0.14, far_));
        gl_FragColor = vec4(vec3(1.0, 0.86, 0.55) * glow * light, 1.0);
      }`,
    }),
  );
  points.frustumCulled = false;
  const canvas = new Vector2();
  points.onBeforeRender = (renderer, _scene, camera) => {
    // Seven metres of glow, whatever the size of the screen
    const { y } = renderer.getDrawingBufferSize(canvas);
    size.value = 3.5 * y * (camera.projectionMatrix.elements[5] ?? 1);
  };
  return { points, places, powers };
}

/** The articles, afloat. They are content and not decoration: a still map has them too, still. */
export async function createBuoys(buoys: readonly Buoy[], calm: boolean): Promise<Moving> {
  const file = await loadModel('buoys');
  const material = new MeshLambertMaterial({ vertexColors: true, side: DoubleSide });
  const bodies = new InstancedMesh(shapeOf(file, 'move_body'), material, buoys.length);
  const signs = buoys.map(({ emblem }) => {
    const sign = new Mesh(shapeOf(file, `move_${emblem}`), material);
    sign.matrixAutoUpdate = false;
    return sign;
  });
  const foam = { value: new Color('#e9f6f4') };
  const clock = { value: 0 };
  const rings = createRings(buoys.length, foam, clock);
  const lamps = createLamps(buoys);
  for (const mesh of [bodies, rings]) roams(mesh);
  rings.renderOrder = 2;
  for (const [index, { emblem, wear }] of buoys.entries()) {
    const paint = new Color().setRGB(...paints[emblem]).lerp(rust, wear * 0.6);
    bodies.setColorAt(index, paint);
  }

  const body = new Object3D();
  const flat = new Matrix4();
  const onTop = new Matrix4();
  let wind = 0;
  let night = 0;
  let afloat = calm ? 99 : 0;

  function place(seconds: number): void {
    const rough = 1 + wind * 1.8;
    for (const [index, { x, z, emblem }] of buoys.entries()) {
      const own = index * 1.7;
      const height = Math.sin(seconds * 1.1 + own) * 0.08 * rough;
      body.position.set(x, height - depthAfter(afloat - index * 0.13), z);
      body.rotation.set(
        Math.sin(seconds * 0.83 + own) * 0.034 * rough,
        own,
        Math.cos(seconds * 0.71 + own * 1.3) * 0.03 * rough,
      );
      body.updateMatrix();
      bodies.setMatrixAt(index, body.matrix);
      const turn = hasGoodSide.has(emblem)
        ? goodSide - own + Math.sin(seconds * 0.5 + own) * 0.34
        : seconds * 0.3;
      const sign = signs[index];
      sign?.matrix
        .copy(body.matrix)
        .multiply(onTop.makeRotationY(turn).setPosition(0, signHeight, 0));
      if (sign) sign.matrixWorldNeedsUpdate = true;
      rings.setMatrixAt(index, flat.makeTranslation(x, 0.05, z));
      lamps.places.setXYZ(index, x, body.position.y + lampHeight, z);
      const turnOf = (seconds + index * 0.9) % 5;
      const flash = Math.max(0, 1 - Math.abs(turnOf - 0.4) / 0.4);
      lamps.powers.setX(index, night * (0.22 + 0.78 * flash));
    }
    bodies.instanceMatrix.needsUpdate = true;
    rings.instanceMatrix.needsUpdate = true;
    lamps.places.needsUpdate = true;
    lamps.powers.needsUpdate = true;
  }
  place(0);

  return {
    objects: [bodies, rings, lamps.points, ...signs],
    paint(mood) {
      wind = mood.wind;
      night = mood.night;
      foam.value.copy(mood.seaFoam);
      lamps.points.visible = night > 0.02;
      if (calm) place(0);
    },
    move(elapsed, seconds) {
      clock.value = seconds;
      afloat += elapsed;
      place(seconds);
    },
  };
}
