import {
  CustomBlending,
  DataTexture,
  InstancedBufferGeometry,
  type IUniform,
  LinearFilter,
  LinearMipmapLinearFilter,
  MeshLambertMaterial,
  OneFactor,
  RepeatWrapping,
  SkinnedMesh,
  Vector3,
  ZeroFactor,
} from 'three';

import { type Extension, extendMaterial } from './extend-material.ts';
import { streetLight } from './street-light.ts';

/** Dots of a side of the picture of the hair, how many hairs there are along it, and how many locks. */
const size = 256;
const hairs = 34;
const locks = 7;
/** How many times that picture goes in a metre: a hair each two and a half millimetres. */
const each = 12;
/** Shorter than this, in metres, it is skin. */
const bald = 0.0015;
const hairy = 0.006;

interface Spot {
  readonly x: number;
  readonly y: number;
  /** Two things that are only of this one, from 0 to 1. */
  readonly long: number;
  readonly shade: number;
}

/** One spot in each square, out of its middle. The same ones always. */
function scatter(count: number, seed: number): readonly Spot[] {
  let value = seed;
  const next = () => {
    value = (value * 16_807) % 2_147_483_647;
    return value / 2_147_483_647;
  };
  return Array.from({ length: count * count }, (_, index) => ({
    x: ((index % count) + 0.15 + next() * 0.7) / count,
    y: (Math.floor(index / count) + 0.15 + next() * 0.7) / count,
    long: next(),
    shade: next(),
  }));
}

/** The nearest one of them, on a picture that has no edges, and the way to it. Both in squares. */
function nearest(all: readonly Spot[], count: number, x: number, y: number) {
  const best = { away: Infinity, across: 0, down: 0, long: 0, shade: 0 };
  const [column, row] = [Math.floor(x * count), Math.floor(y * count)];
  for (let j = row - 1; j <= row + 1; j++) {
    for (let i = column - 1; i <= column + 1; i++) {
      const one = all[((j + count) % count) * count + ((i + count) % count)];
      if (!one) continue;
      const [across, down] = [one.x - x, one.y - y].map((gap) => (gap - Math.round(gap)) * count);
      const away = Math.hypot(across ?? 0, down ?? 0);
      if (away >= best.away) continue;
      Object.assign(best, { away, across, down, long: one.long, shade: one.shade });
    }
  }
  return best;
}

/**
 * The hair, seen from above. Red: how high the one that is there gets, and it ends in a point. Green: its shade. Blue and
 * alpha: to where its lock gathers. From afar the card reads it smaller, and the hairs become the mean of all of them:
 * they never twinkle.
 */
function drawHair(): DataTexture {
  const [hair, lock] = [scatter(hairs, 7), scatter(locks, 911)];
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const [across, down] = [(x + 0.5) / size, (y + 0.5) / size];
      const one = nearest(hair, hairs, across, down);
      const its = nearest(lock, locks, across, down);
      const point = Math.max(0, 1 - one.away / 0.72) ** 0.7;
      data.set(
        [
          255 * point * (0.55 + 0.45 * one.long),
          255 * one.shade,
          128 + 127 * Math.max(-1, Math.min(1, its.across)),
          128 + 127 * Math.max(-1, Math.min(1, its.down)),
        ],
        (y * size + x) * 4,
      );
    }
  }
  const picture = new DataTexture(data, size, size);
  picture.wrapS = RepeatWrapping;
  picture.wrapT = RepeatWrapping;
  picture.magFilter = LinearFilter;
  picture.minFilter = LinearMipmapLinearFilter;
  picture.generateMipmaps = true;
  picture.anisotropy = 4;
  picture.needsUpdate = true;
  return picture;
}

let picture: DataTexture | null = null;

/**
 * What an animal is painted with: its skin, and over it a copy of the skin for each height of its hair, where only the
 * hairs that get there are seen. Each point brings the way from its root to its tip in `_hair`.
 */
const coat = (isHair: boolean, uniforms: Readonly<Record<string, IUniform>>): Extension => ({
  name: isHair ? 'hair' : 'skin under the hair',
  uniforms,
  // How high in the hair, and how long it is there
  shared: 'varying vec3 root; varying vec3 rootFace; varying vec2 grown;',
  vertexHead: 'attribute vec3 _hair; uniform float layers; uniform float metres;',
  vertexBody: `{
    float high = ${isHair ? '1.0 - float(gl_InstanceID) / layers' : '0.0'};
    grown = vec2(high, length(_hair));
    root = position * metres;
    rootFace = normal;
    // It leaves the skin looking up, and then it falls
    transformed += (_hair * high + normal * grown.y * 0.55 * high * (1.0 - high)) / metres;
  }`,
  fragmentHead: 'uniform sampler2D hairs; uniform float cut; vec4 hair; float isHairy;',
  fragmentBody: `{
    vec3 side = abs(rootFace);
    vec2 place = side.x > side.y && side.x > side.z ? root.zy : side.y > side.z ? root.xz : root.xy;
    place *= ${each.toFixed(1)};
    float high = grown.x;
    isHairy = smoothstep(${bald.toFixed(4)}, ${hairy.toFixed(4)}, grown.y);
    // The tips of a lock go together
    vec2 gathers = (texture2D(hairs, place).ba - 0.5) * ${(2 / locks).toFixed(4)};
    hair = texture2D(hairs, place + gathers * high * high * 0.5);
    ${
      isHair
        ? `float inside = hair.r * 1.08 - high;
    diffuseColor.a = isHairy * clamp(inside / max(fwidth(hair.r), 0.02) + 0.5, 0.0, 1.0);
    if (diffuseColor.a < cut) discard;`
        : ''
    }
    // There is less light at the root, and what there is has gone through the hair
    vec3 deep = mix(vec3(0.56, 0.5, 0.43), vec3(1.0), pow(high, 0.6));
    diffuseColor.rgb *= mix(vec3(1.0), deep * (0.88 + 0.2 * hair.g), isHairy);
  }`,
  // No two hairs look to the same place, and all of them take some light from above
  fragmentGlow: `normal = normalize(normal + isHairy * 0.55
    * (viewMatrix * vec4(hair.b - 0.5, 0.35, hair.a - 0.5, 0.0)).xyz);`,
});

/** Layers of hair from near, and what they are when there is little to spend. */
export const layersOfHair = { plenty: 28, inHand: 14 } as const;
/** Metres from where there is a dot for each of them. Further away there are fewer. */
const near = 4.5;
const fewest = 3;
/** From here on an animal is four dots, and its hair none of them. */
const farthest = 70;

const layersAt = (away: number, most: number): number =>
  away > farthest ? 0 : Math.max(fewest, Math.round(most * Math.min(1, near / away)));

/** Metres for each unit of its points: they travel packed, and it is its bones that know how big it is. */
function metresOf({ skeleton }: SkinnedMesh): number {
  const [packed] = skeleton.boneInverses;
  return packed ? new Vector3().setFromMatrixScale(packed).x : 1;
}

/** Only the faces where hair grows. Eyes, nose and collar are drawn once. */
function facesWithHair({ geometry }: SkinnedMesh): number[] {
  const [hair, faces] = [geometry.getAttribute('_hair'), geometry.index];
  const grows = (point: number) =>
    Math.hypot(hair.getX(point), hair.getY(point), hair.getZ(point)) > bald;
  const found: number[] = [];
  for (let face = 0; face < (faces?.count ?? 0); face += 3) {
    const corners = [0, 1, 2].map((corner) => faces?.getX(face + corner) ?? 0);
    if (corners.some(grows)) found.push(...corners);
  }
  return found;
}

/** Gives an animal its hair. It is drawn all at once, and it goes with its bones. */
export function growHair(skin: SkinnedMesh, most: number): SkinnedMesh {
  picture ??= drawHair();
  const [layers, cut] = [{ value: most }, { value: 0.5 }];
  const uniforms = { hairs: { value: picture }, metres: { value: metresOf(skin) }, layers, cut };
  const bare = new MeshLambertMaterial({ vertexColors: true });
  extendMaterial(bare, [coat(false, uniforms), streetLight]);
  skin.material = bare;

  const shape = new InstancedBufferGeometry();
  for (const [name, attribute] of Object.entries(skin.geometry.attributes)) {
    shape.setAttribute(name, attribute);
  }
  shape.setIndex(facesWithHair(skin));
  shape.instanceCount = most;
  shape.boundingSphere = skin.geometry.boundingSphere;
  // Each hair covers what is behind it, wherever it is. The ones of the tips go first, and most of the others are not painted.
  // How much of a dot it takes is said to the card in its transparency, and that is not for the page under the map
  const look = new MeshLambertMaterial({
    vertexColors: true,
    alphaToCoverage: true,
    blending: CustomBlending,
    blendSrc: OneFactor,
    blendDst: ZeroFactor,
    blendSrcAlpha: ZeroFactor,
    blendDstAlpha: OneFactor,
  });
  extendMaterial(look, [coat(true, uniforms), streetLight]);
  const hair = new SkinnedMesh(shape, look);
  hair.bind(skin.skeleton, skin.bindMatrix);
  hair.receiveShadow = true;
  const place = new Vector3();
  // Just before it is drawn, it is known from where
  hair.onBeforeRender = (renderer, _scene, camera) => {
    // Without room to soften the edges, a dot is of a hair or it is not
    cut.value = renderer.capabilities.samples > 0 ? 0.04 : 0.5;
    const away = place.setFromMatrixPosition(hair.matrixWorld).distanceTo(camera.position);
    layers.value = layersAt(away, most);
    shape.instanceCount = layers.value;
  };
  return hair;
}
