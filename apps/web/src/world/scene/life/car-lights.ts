import {
  AdditiveBlending,
  BufferGeometry,
  Color,
  DoubleSide,
  Float32BufferAttribute,
  InstancedMesh,
  type Object3D,
  ShaderMaterial,
} from 'three';

import { roams } from '../camera/lookout.ts';

/** From the middle of a vehicle, that looks to +x: where its nose and its tail are, and its lamps. */
export interface Body {
  readonly nose: number;
  readonly tail: number;
  /** How far each lamp is from the middle, and from the road. */
  readonly aside: number;
  readonly up: number;
}

/** Each model of `vehicles.glb`, measured. */
export const bodies = {
  car: { nose: 0.452, tail: -0.452, aside: 0.155, up: 0.17 },
  van: { nose: 0.715, tail: -0.715, aside: 0.23, up: 0.27 },
  bus: { nose: 0.985, tail: -0.965, aside: 0.27, up: 0.26 },
  truck: { nose: 0.995, tail: -0.935, aside: 0.17, up: 0.22 },
} as const satisfies Record<string, Body>;

const front = new Color('#fff1cf');
const back = new Color('#ff2414');
const onRoad = new Color('#ffe2a6');

/** Four lamps with their glow, and the light that both of the front leave on the asphalt. */
function shapeOfLights({ nose, tail, aside, up }: Body): BufferGeometry {
  const [corners, spots, tints, kinds, order]: number[][] = [[], [], [], [], []];
  const add = (points: readonly (readonly number[])[], tint: Color, kind: number) => {
    const first = (corners?.length ?? 0) / 3;
    for (const [index, [x = 0, y = 0, z = 0]] of points.entries()) {
      corners?.push(x, y, z);
      spots?.push(index === 0 || index === 3 ? -1 : 1, index < 2 ? -1 : 1);
      tints?.push(tint.r, tint.g, tint.b);
      kinds?.push(kind);
    }
    order?.push(first, first + 1, first + 2, first, first + 2, first + 3);
  };
  for (const side of [-1, 1]) {
    // The glass of the lamp, and the glow round it, a hair in front of the bodywork
    for (const [x, half, tint] of [
      [nose + 0.012, 0.085, front],
      [tail - 0.012, 0.062, back],
    ] as const) {
      const z = side * aside;
      add(
        [
          [x, up - half, z - half],
          [x, up - half, z + half],
          [x, up + half, z + half],
          [x, up + half, z - half],
        ],
        tint,
        0,
      );
    }
  }
  // It opens as it goes away, and it is lost before the next car
  const far = nose + 2.5;
  add(
    [
      [nose + 0.05, 0.012, -aside * 1.5],
      [nose + 0.05, 0.012, aside * 1.5],
      [far, 0.012, 0.62],
      [far, 0.012, -0.62],
    ],
    onRoad,
    1,
  );
  const shape = new BufferGeometry();
  shape.setAttribute('position', new Float32BufferAttribute(corners ?? [], 3));
  shape.setAttribute('spot', new Float32BufferAttribute(spots ?? [], 2));
  shape.setAttribute('tint', new Float32BufferAttribute(tints ?? [], 3));
  shape.setAttribute('kind', new Float32BufferAttribute(kinds ?? [], 1));
  shape.setIndex(order ?? []);
  return shape;
}

const power = { value: 0 };
const material = new ShaderMaterial({
  uniforms: { power },
  transparent: true,
  depthWrite: false,
  side: DoubleSide,
  blending: AdditiveBlending,
  polygonOffset: true,
  polygonOffsetFactor: -3,
  polygonOffsetUnits: -6,
  vertexShader: `attribute vec2 spot; attribute vec3 tint; attribute float kind;
    varying vec2 at; varying vec3 ink; varying float isRoad;
    void main() {
      at = spot; ink = tint; isRoad = kind;
      gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
    }`,
  fragmentShader: `uniform float power; varying vec2 at; varying vec3 ink; varying float isRoad;
    void main() {
      float light;
      if (isRoad > 0.5) {
        float along = at.y * 0.5 + 0.5;
        // Two pools that become one
        float lanes = exp(-pow(abs((abs(at.x) - 0.42 * (1.0 - along)) * 2.3), 2.0));
        light = lanes * smoothstep(0.0, 0.14, along) * pow(1.0 - along, 1.5) * (1.0 - abs(at.x) * 0.55) * 0.5;
      } else {
        float away = length(at);
        light = (1.0 - smoothstep(0.24, 0.36, away)) * 1.5 + exp(-away * away * 5.0) * 0.5;
        light *= (1.0 - smoothstep(0.7, 1.0, away));
      }
      gl_FragColor = vec4(ink * light * power, 1.0);
      #include <colorspace_fragment>
    }`,
});

/** The lights of all the vehicles of a kind. They are on from the evening, and with thick fog or rain. */
export function createCarLights(body: Body, count: number) {
  const mesh = new InstancedMesh(shapeOfLights(body), material, count);
  roams(mesh);
  return {
    mesh,
    /** They go where the vehicle goes. */
    follow(index: number, vehicle: Object3D): void {
      mesh.setMatrixAt(index, vehicle.matrix);
      mesh.instanceMatrix.needsUpdate = true;
    },
  };
}

export function lightCars(night: number, rain: number, mist: number): void {
  power.value = Math.max(night, Math.min(0.55, rain * 0.6 + mist * 0.6));
}
