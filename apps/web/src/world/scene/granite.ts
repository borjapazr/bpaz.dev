import { RepeatWrapping, SRGBColorSpace, TextureLoader } from 'three';

import type { Extension } from './extend-material.ts';
import { worldFile } from './world-file.ts';

/** Metres of the model that the picture covers before it repeats. */
const size = 5.5;

const loading = Promise.withResolvers<void>();
/** Without its picture a rock is black. If it never comes, black is better than nothing. */
export const graniteIsHere = loading.promise;

const picture = new TextureLoader().load(
  worldFile('rock.avif'),
  () => {
    loading.resolve();
  },
  undefined,
  () => {
    loading.resolve();
  },
);
picture.colorSpace = SRGBColorSpace;
picture.wrapS = RepeatWrapping;
picture.wrapT = RepeatWrapping;
picture.anisotropy = 8;

/**
 * Granite seen from three sides at once, so it never stretches. Grey is neutral in the picture:
 * 4.6 takes it back to one.
 */
export const granite = (name: string, paint: string): Extension => ({
  name,
  uniforms: { rock: { value: picture } },
  shared: 'varying vec3 rockPlace; varying vec3 rockFace;',
  vertexBody: `{
    mat4 toWorld = modelMatrix;
    #ifdef USE_INSTANCING
      toWorld = modelMatrix * instanceMatrix;
    #endif
    rockPlace = (toWorld * vec4(position, 1.0)).xyz;
    rockFace = normalize(mat3(toWorld) * normal);
  }`,
  fragmentHead: 'uniform sampler2D rock;',
  fragmentBody: `{
    vec3 side = pow(abs(rockFace), vec3(4.0));
    side /= side.x + side.y + side.z;
    vec3 place = rockPlace / ${size.toFixed(1)};
    vec3 stone = 4.6 * (texture2D(rock, place.zy).rgb * side.x
      + texture2D(rock, place.xz).rgb * side.y + texture2D(rock, place.xy).rgb * side.z);
    ${paint}
  }`,
});

/** Pieces made of stone: the picture goes over their own colour. */
export const stonePiece = granite('stone piece', 'diffuseColor.rgb *= stone;');

/** The ground: a picture from above says nothing about a wall, so walls are granite. */
export const stoneWalls = granite(
  'stone walls',
  `diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.32, 0.30, 0.26) * stone,
    smoothstep(0.66, 0.46, rockFace.y));`,
);
