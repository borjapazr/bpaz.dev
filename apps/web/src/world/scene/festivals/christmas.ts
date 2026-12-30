import {
  AddEquation,
  BufferGeometry,
  Color,
  CustomBlending,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  InstancedMesh,
  Matrix4,
  MaxEquation,
  Mesh,
  MeshLambertMaterial,
  OneFactor,
  OneMinusSrcAlphaFactor,
  Points,
  ShaderMaterial,
  Vector2,
} from 'three';
import { z } from 'zod';

import { worldFile } from '../../world-file.ts';
import { type Moving, shapeOf } from '../life/moving.ts';
import { loadModel } from '../load-layer.ts';

/** Five numbers for each bulb: where it is, in centimetres, its size in millimetres and its colour. */
const bulbsSchema = z.array(z.number());
const christmasSchema = z.object({
  colours: z.array(z.string()),
  lights: bulbsSchema,
  wheel: z.object({
    at: z.tuple([z.number(), z.number(), z.number()]),
    turn: z.number(),
    lights: bulbsSchema,
  }),
});

const uniforms = {
  night: { value: 0 },
  seconds: { value: 0 },
  pixels: { value: 1 },
};

/** Coloured glass by day, and light by night. From far away many small ones are one big light. */
const bulbMaterial = new ShaderMaterial({
  uniforms,
  transparent: true,
  depthWrite: false,
  // Each bulb covers what is behind it, and its glow only adds
  blending: CustomBlending,
  blendSrc: OneFactor,
  blendDst: OneMinusSrcAlphaFactor,
  vertexShader: `attribute vec3 tint; attribute float size;
  uniform float night, seconds, pixels;
  varying vec3 colour; varying float bulb; varying float shine; varying float faint; void main() {
    vec4 seen = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * seen;
    float wide = size * 2.0 * pixels / -seen.z;
    float twinkle = 0.62 + 0.38 * sin(seconds * 2.4 + position.x * 3.1 + position.y * 5.3 + position.z);
    colour = tint;
    shine = twinkle * night;
    gl_PointSize = clamp(mix(wide * 1.3, wide * 4.2, night), 1.4, 150.0);
    bulb = clamp(wide / gl_PointSize, 0.16, 0.8);
    // The ones that are smaller than a dot weigh less, or a whole street would be one white stain
    faint = mix(clamp(wide * 0.3, 0.16, 1.0), clamp(wide * 0.8, 0.6, 1.0), night);
  }`,
  fragmentShader: `uniform float night;
  varying vec3 colour; varying float bulb; varying float shine; varying float faint; void main() {
    float far_ = length(gl_PointCoord - 0.5) * 2.0;
    float size = bulb * mix(1.0, 0.7, night);
    float glass = (1.0 - smoothstep(size * 0.6, size, far_));
    float glow = pow(max(0.0, 1.0 - far_), 2.4);
    vec3 lit = colour * mix(0.8, 0.3 + shine * 0.9, night) * glass;
    gl_FragColor = vec4(max(lit, colour * colour * glow * shine * 0.6) * faint, glass * faint);
    #include <colorspace_fragment>
  }`,
});

function createBulbs(numbers: readonly number[], colours: readonly string[]): Points {
  const count = Math.floor(numbers.length / 5);
  const at = (bulb: number, part: number) => numbers[bulb * 5 + part] ?? 0;
  const each = Array.from({ length: count }, (_, bulb) => bulb);
  const tints = colours.map((colour) => new Color(colour).toArray());
  const geometry = new BufferGeometry();
  const set = (name: string, values: readonly number[], parts: number) =>
    geometry.setAttribute(name, new Float32BufferAttribute([...values], parts));
  set(
    'position',
    each.flatMap((bulb) => [0, 1, 2].map((part) => at(bulb, part) / 100)),
    3,
  );
  set(
    'size',
    each.map((bulb) => at(bulb, 3) / 1000),
    1,
  );
  set(
    'tint',
    each.flatMap((bulb) => tints[at(bulb, 4)] ?? [1, 1, 1]),
    3,
  );
  const bulbs = new Points(geometry, bulbMaterial);
  const canvas = new Vector2();
  bulbs.onBeforeRender = (renderer, _scene, camera) => {
    const { y } = renderer.getDrawingBufferSize(canvas);
    uniforms.pixels.value = (y * (camera.projectionMatrix.elements[5] ?? 1)) / 2;
  };
  bulbs.renderOrder = 3;
  return bulbs;
}

const cabins = 12;
const wheelRadius = 2.5;
/** A turn in a little less than a minute. */
const spin = 0.12;

/** The lights of the streets, the tree and the big wheel. In Vigo they start in November. */
export async function createChristmas(): Promise<Moving> {
  const [file, answer] = await Promise.all([
    loadModel('christmas'),
    fetch(worldFile('christmas.json')),
  ]);
  const { colours, lights, wheel } = christmasSchema.parse(await answer.json());
  const material = new MeshLambertMaterial({ vertexColors: true, side: DoubleSide });
  const stands = new Mesh(shapeOf(file, 'move_stands'), material);
  stands.castShadow = true;

  const whole = new Group();
  whole.position.set(...wheel.at);
  whole.rotation.y = wheel.turn;
  const turning = new Group();
  turning.add(new Mesh(shapeOf(file, 'move_wheel'), material), createBulbs(wheel.lights, colours));
  whole.add(turning);
  const kinds = [0, 1, 2].map(
    (kind) => new InstancedMesh(shapeOf(file, `move_cabin${kind}`), material, cabins / 3),
  );
  whole.add(...kinds);

  const place = new Matrix4();
  function hang(turned: number): void {
    turning.rotation.z = turned;
    for (let cabin = 0; cabin < cabins; cabin++) {
      const angle = turned + (cabin / cabins) * Math.PI * 2;
      place.makeTranslation(Math.cos(angle) * wheelRadius, Math.sin(angle) * wheelRadius, 0);
      kinds[cabin % 3]?.setMatrixAt(Math.floor(cabin / 3), place);
    }
    for (const kind of kinds) kind.instanceMatrix.needsUpdate = true;
  }
  hang(0);

  return {
    objects: [stands, whole, createBulbs(lights, colours)],
    paint({ night }) {
      uniforms.night.value = night;
      // At night the brightest one wins. Added together, six hundred bulbs are a white cone
      bulbMaterial.blendEquation = night > 0.5 ? MaxEquation : AddEquation;
    },
    move(_elapsed, seconds) {
      uniforms.seconds.value = seconds;
      hang(seconds * spin);
    },
  };
}
