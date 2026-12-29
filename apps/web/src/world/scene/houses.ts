import type { Extension } from './extend-material.ts';

/**
 * Most houses of the map are boxes painted with one colour each. From near, a roof of clay has its tiles,
 * a wall its lime and what the rain leaves on it, and a flat roof its gravel. It is guessed from the
 * colour and from where each face looks, so no model weighs more for it.
 */
export const houses: Extension = {
  name: 'houses',
  shared: 'varying vec3 housePlace; varying vec3 houseFace;',
  vertexBody: `{
    mat4 toWorld = modelMatrix;
    #ifdef USE_INSTANCING
      toWorld = modelMatrix * instanceMatrix;
    #endif
    housePlace = (toWorld * vec4(position, 1.0)).xyz;
    houseFace = normalize(mat3(toWorld) * normal);
  }`,
  fragmentHead: /* glsl */ `
    float pick(vec2 cell) { return fract(sin(dot(cell, vec2(127.1, 311.7))) * 43758.5453); }
    float cloudy(vec2 at) {
      vec2 cell = floor(at);
      vec2 way = fract(at);
      way *= way * (3.0 - 2.0 * way);
      return mix(mix(pick(cell), pick(cell + vec2(1.0, 0.0)), way.x),
        mix(pick(cell + vec2(0.0, 1.0)), pick(cell + vec2(1.0, 1.0)), way.x), way.y);
    }`,
  fragmentBody: /* glsl */ `{
    float near = 1.0 - smoothstep(22.0, 75.0, length(vViewPosition));
    if (near > 0.0) {
      vec3 own = diffuseColor.rgb;
      vec3 face = normalize(houseFace);
      float up = face.y;
      float isClay = smoothstep(1.9, 2.5, own.r / max(own.g, 0.01)) * smoothstep(0.12, 0.2, own.r)
        * step(own.b, own.g * 1.25) * smoothstep(0.3, 0.45, up) * (1.0 - smoothstep(0.95, 0.985, up));
      if (isClay > 0.0) {
        // Along the eaves and down the slope
        vec2 along = normalize(vec2(-face.z, face.x) + 1e-5);
        float eave = dot(housePlace.xz, along);
        float down = dot(housePlace.xz, vec2(-along.y, along.x)) / max(up, 0.2);
        vec2 tile = vec2(eave / 0.21, down / 0.33);
        float row = floor(tile.y);
        float round_ = abs(fract(tile.x) * 2.0 - 1.0);
        float lap = smoothstep(0.0, 0.2, fract(tile.y * sign(dot(face.xz, vec2(-along.y, along.x)))));
        float each = pick(vec2(floor(tile.x), row));
        vec3 clay = own * (0.6 + 0.5 * sqrt(1.0 - round_ * round_ * 0.92)) * (0.74 + 0.26 * lap) * (0.8 + each * 0.36);
        // Moss, on the ones that never dry
        clay = mix(clay, vec3(0.2, 0.2, 0.1), smoothstep(0.62, 0.85, cloudy(housePlace.xz * 0.9)) * 0.28);
        own = mix(own, clay, isClay * near);
      }
      float isPale = smoothstep(0.42, 0.62, min(own.r, min(own.g, own.b)));
      float isWall = (1.0 - smoothstep(0.1, 0.3, abs(up))) * isPale;
      if (isWall > 0.0) {
        float side = abs(face.x) > abs(face.z) ? housePlace.z : housePlace.x;
        float lime = cloudy(vec2(side, housePlace.y) * 2.1) * 0.5 + cloudy(vec2(side, housePlace.y) * 9.0) * 0.5;
        float drips = cloudy(vec2(side * 6.0, housePlace.y * 0.5));
        own *= mix(1.0, (0.9 + lime * 0.16) * (1.0 - 0.13 * smoothstep(0.55, 0.9, drips)), isWall * near);
      }
      float isTop = smoothstep(0.985, 0.995, up) * isPale;
      own *= mix(1.0, 0.86 + cloudy(housePlace.xz * 14.0) * 0.2 + (cloudy(housePlace.xz * 0.8) - 0.5) * 0.16, isTop * near);
      diffuseColor.rgb = own;
    }
  }`,
};
