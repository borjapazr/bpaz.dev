import { RepeatWrapping, SRGBColorSpace } from 'three';

import { arrivingPicture } from './arriving-picture.ts';
import type { Extension } from './extend-material.ts';

/** Metres of the model that the picture covers before it repeats. */
const size = 5.5;

/** Without it each stone has its own colour, and no grain. */
const rock = arrivingPicture('rock.avif', 128, (picture) => {
  picture.colorSpace = SRGBColorSpace;
  picture.wrapS = RepeatWrapping;
  picture.wrapT = RepeatWrapping;
  picture.anisotropy = 8;
});
export const graniteIsHere = rock.settled;

/**
 * Granite seen from three sides at once, so it never stretches. Grey is neutral in the picture:
 * 4.6 takes it back to one.
 */
export const granite = (name: string, paint: string): Extension => ({
  name,
  uniforms: { rock: rock.uniform },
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
    (1.0 - smoothstep(0.46, 0.66, rockFace.y)));`,
);
