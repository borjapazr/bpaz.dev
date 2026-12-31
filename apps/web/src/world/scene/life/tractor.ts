import {
  AdditiveBlending,
  Color,
  DoubleSide,
  DynamicDrawUsage,
  type Group,
  InstancedBufferAttribute,
  InstancedMesh,
  Mesh,
  MeshLambertMaterial,
  Object3D,
  PlaneGeometry,
  ShaderMaterial,
} from 'three';

import {
  eightyEight,
  flameAt,
  flamePlace,
  flames,
  hasCrossed,
  scoreTakes,
  tractorAt,
  tractorTakes,
  waitHere,
} from '../../domain/life/tractor.ts';
import { roams } from '../camera/lookout.ts';
import { extendMaterial } from '../materials/extend-material.ts';
import { streetLight } from '../materials/street-light.ts';
import { type Moving, shapeOf } from './moving.ts';
import { createShade } from './shade.ts';
import { roundToy, type Toy } from './toys.ts';
import type { Walker } from './traffic.ts';

const size = 0.92;
/** For so long after its trip, it has something else to say. */
const remembers = 60;

/** How long it waits for its music, in milliseconds. */
const patience = 2500;

export interface Tractor extends Moving {
  /** Seconds since it set off, or null if it is parked. */
  readonly since: number | null;
  readonly toys: readonly Toy[];
  /** Whoever comes behind waits until it has crossed, and the rest move over for it. */
  onTheRoad(): readonly Walker[];
}

interface Options {
  readonly isStill: boolean;
  /** Whether nobody is where it is going to go through. */
  readonly isRoadFree: () => boolean;
  readonly onTouch: (saying: number) => void;
  /** Its music has to be here before it moves. Done when it is, or when there is no reason to wait. */
  readonly getReady: () => Promise<unknown>;
  /** It has left the place where its shadow is, or it is back: the ones of the map are old. */
  readonly onShadow: () => void;
}

/** Fire on the asphalt: tongues that look at whoever looks at them. */
function createFire(count: number) {
  const heights = new InstancedBufferAttribute(new Float32Array(count), 1);
  heights.setUsage(DynamicDrawUsage);
  const shape = new PlaneGeometry(0.74, 0.8).translate(0, 0.34, 0);
  shape.setAttribute('burns', heights);
  const uniforms = { seconds: { value: 0 } };
  const mesh = new InstancedMesh(
    shape,
    new ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      side: DoubleSide,
      blending: AdditiveBlending,
      vertexShader: `attribute float burns; varying vec2 at; varying float power; varying float own;
        void main() {
          at = uv; power = burns;
          vec4 foot = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
          own = fract(foot.x * 3.71 + foot.z * 1.93);
          vec4 seen = modelViewMatrix * foot;
          seen.xy += vec2(position.x, position.y * burns * (0.62 + own * 0.4));
          gl_Position = projectionMatrix * seen;
        }`,
      fragmentShader: `uniform float seconds; varying vec2 at; varying float power; varying float own;
        void main() {
          // It is born under the wheels, sways as it goes up and comes apart at the tip
          float up = max(0.0, at.y - 0.12) / 0.88;
          float sway = sin(seconds * 5.0 + own * 40.0 + up * 6.0) * 0.17 * up;
          float side = abs(at.x - 0.5 + sway) * 2.0;
          float body = 1.0 - smoothstep(0.0, 0.62 * (1.0 - up * 0.86), side);
          float foot = smoothstep(0.0, 0.26, at.y);
          vec3 hot = mix(vec3(1.0, 0.62, 0.2), vec3(0.95, 0.2, 0.02), smoothstep(0.0, 0.7, up + side * 0.4));
          gl_FragColor = vec4(hot * body * foot * (1.0 - up * up) * power * 0.62, 1.0);
          #include <colorspace_fragment>
        }`,
    }),
    count,
  );
  return { mesh: roams(mesh), heights, uniforms };
}

/** The light that grows round it on its way to eighty-eight. One, soft, and it never blinks. */
function createCharge() {
  const uniforms = { power: { value: 0 }, tint: { value: new Color('#7fd0ff') } };
  const mesh = new Mesh(
    new PlaneGeometry(1, 1),
    new ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      vertexShader: `varying vec2 at; void main() {
        at = uv * 2.0 - 1.0;
        vec4 seen = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);
        seen.xy += position.xy * 5.2;
        gl_Position = projectionMatrix * seen;
      }`,
      fragmentShader: `uniform float power; uniform vec3 tint; varying vec2 at; void main() {
        float far = length(at);
        float ring = exp(-pow(abs((far - 0.42 * power) * 7.0), 2.0)) * 0.55;
        float light = exp(-far * 5.5) * 0.9;
        gl_FragColor = vec4(tint * (ring + light) * power * (1.0 - smoothstep(0.6, 1.0, far)), 1.0);
        #include <colorspace_fragment>
      }`,
    }),
  );
  mesh.visible = false;
  return { mesh, uniforms };
}

/** A tractor by the square of Frades. Touch it and it goes: at eighty-eight it is not there any more. */
export function createTractor(
  file: Group,
  { isStill, isRoadFree, onTouch, getReady, onShadow }: Options,
): Tractor {
  const skin = new MeshLambertMaterial({ vertexColors: true, side: DoubleSide, flatShading: true });
  extendMaterial(skin, [streetLight]);
  const body = new Mesh(shapeOf(file, 'move_tractor'), skin);
  body.scale.setScalar(size);
  body.castShadow = true;
  body.receiveShadow = true;
  const shade = createShade(1, 2, 1.1);
  shade.visible = false;
  const fire = createFire(flames.each * 2);
  fire.mesh.visible = false;
  const charge = createCharge();

  const spot = new Object3D();
  for (let index = 0; index < flames.each; index++) {
    for (const side of [-1, 1] as const) {
      const { x, y, z } = flamePlace(index, side);
      spot.position.set(x, y, z);
      spot.updateMatrix();
      fire.mesh.setMatrixAt(index * 2 + (side + 1) / 2, spot.matrix);
    }
  }

  let since = Infinity;
  /** Seconds with its engine on, waiting to go. Null when it is not. */
  let warming: number | null = null;
  let isReady = false;

  function show(seconds: number): void {
    const { x, y, z, turn, metres, shake, charge: power, isHere } = tractorAt(since);
    // It answers as soon as it is pressed: its engine is on before the road is free
    const engine = Math.max(shake, Math.min(1, (warming ?? 0) * 5));
    const trembles = Math.sin(seconds * 47) * 0.012 * engine;
    body.visible = isHere;
    body.position.set(x, y + Math.abs(trembles), z);
    body.rotation.set(trembles * 0.8, turn, trembles * 0.5 + Math.min(0.05, metres * 0.006));
    shade.visible = isHere && metres > 0;
    shade.position.set(x, y, z);
    shade.rotation.y = turn;
    // The shadows of the map are not drawn again at each step: on its way it takes its own
    const isParked = metres === 0 && isHere;
    if (body.castShadow !== isParked) onShadow();
    body.castShadow = isParked;
    charge.mesh.visible = power > 0.01 || (since > eightyEight && since < eightyEight + 0.5);
    charge.uniforms.power.value =
      since > eightyEight && since < eightyEight + 0.5 ? 1 - (since - eightyEight) * 2 : power;
    if (isHere) charge.mesh.position.set(x, y + 0.6, z);
    for (let index = 0; index < flames.each; index++) {
      const height = flameAt(since, index);
      fire.heights.setX(index * 2, height);
      fire.heights.setX(index * 2 + 1, height);
    }
    fire.heights.needsUpdate = true;
    fire.uniforms.seconds.value = seconds;
    fire.mesh.visible = since > eightyEight - 0.6 && since < eightyEight + flames.burns + 0.6;
  }
  show(0);

  return {
    get since() {
      return since < scoreTakes ? since : null;
    },
    objects: [body, shade, fire.mesh, charge.mesh],
    toys: [
      roundToy(
        () => ({ x: body.position.x, y: body.position.y + 0.6, z: body.position.z }),
        1,
        () => {
          const isBack = since > tractorTakes && since < tractorTakes + remembers;
          onTouch(isBack ? 1 : 0);
          if (isStill || since < tractorTakes || warming !== null) return;
          warming = 0;
          isReady = false;
          void (async () => {
            // A slow network does not leave anybody looking at a tractor
            await Promise.race([getReady(), new Promise((go) => setTimeout(go, patience))]);
            isReady = true;
          })();
        },
      ),
    ],
    onTheRoad() {
      if (warming === null && since > tractorTakes) return [];
      const { x, z, metres, isHere } = tractorAt(since);
      return [
        ...(warming !== null || since < hasCrossed ? [waitHere] : []),
        ...(metres > 0 && isHere ? [{ x, z, passes: true }] : []),
      ];
    },
    paint() {
      // It takes the light of the map
    },
    move(elapsed, seconds) {
      if (warming !== null) {
        warming += elapsed;
        if (isReady && isRoadFree()) {
          warming = null;
          since = 0;
        }
      } else if (since > tractorTakes + remembers) return;
      since += elapsed;
      show(seconds);
    },
  };
}
