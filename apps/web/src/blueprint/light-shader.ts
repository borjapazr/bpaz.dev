/**
 * How the light looks, pixel by pixel. It is the one of sketch v18, with its numbers: the coloured
 * world is seen through the whole light, under a warm mist that is thick at the lantern and clears on
 * the way to the pool. Beam and pool are one drop, and its edge dries like watercolour.
 */
export const vertexShader = `#version 300 es
in vec2 corner;
void main() {
  gl_Position = vec4(corner, 0., 1.);
}`;

/** As many pictures as can be seen at once: two sheets, and the close-up of what is looked at. */
export const mostPictures = 3;

export const fragmentShader = `#version 300 es
precision highp float;
uniform vec2 screen;
uniform float density, seconds, strength;
uniform vec2 source;
uniform vec3 pool;
uniform vec3 paper, sun, ink;
uniform sampler2D pictures[${mostPictures}];
uniform vec4 places[${mostPictures}];
out vec4 colour;

const float lantern = 2.5;

/** x: to the edge, negative inside. y: the way walked, in radii: 0 where the pool begins and 1 in its middle. z: half of how wide the light is there. */
vec3 drop(vec2 point) {
  vec2 fromPool = point - pool.xy;
  float radius = pool.z, angle = atan(fromPool.y, fromPool.x), away = length(fromPool);
  // It breathes a little: light on paper is never a perfect circle
  float wave = .045 * sin(angle * 5. + seconds * 1.3) + .03 * sin(angle * 9. - seconds * 2.1) + .014 * sin(angle * 17. + seconds * 3.);
  vec2 way = pool.xy - source;
  float far = length(way);
  if (far <= radius) return vec3(away - radius * (1. + wave), 2., radius);
  vec2 ahead = way / far, from = point - source;
  float along = dot(from, ahead), aside = abs(from.x * ahead.y - from.y * ahead.x);
  // The sides are the tangents of the pool, so there is no corner where they meet
  float slope = (radius - lantern) / far, flat_ = sqrt(1. - slope * slope), reach = along * flat_ + aside * slope;
  float edge = reach < 0. ? length(from) - lantern : reach > far * flat_ ? away - radius : aside * flat_ - along * slope - lantern;
  float walked = (along - far + radius) / radius;
  return vec3(
    edge - radius * wave * smoothstep(.15, 1.5, walked),
    walked,
    clamp(lantern + (radius - lantern) * along / far, lantern, radius)
  );
}

void main() {
  vec2 point = vec2(gl_FragCoord.x, screen.y * density - gl_FragCoord.y) / density;
  vec3 shape = drop(point);
  float inside = smoothstep(.6, -.6, shape.x) * strength;
  if (inside <= 0.) discard;

  vec3 world = paper;
  ${Array.from(
    { length: mostPictures },
    (_, index) => `
  if (places[${index}].z > 0.) {
    vec2 at = (point - places[${index}].xy) / places[${index}].zw;
    vec4 seen = texture(pictures[${index}], at);
    if (at.x >= 0. && at.x <= 1. && at.y >= 0. && at.y <= 1.) world = mix(world, seen.rgb / max(seen.a, .001), seen.a);
  }`,
  ).join('')}

  float drying = smoothstep(-shape.z * .34 - 1., -1., shape.x);
  float mist = length(pool.xy - source) > pool.z ? 1. - smoothstep(-.9, 1.15, shape.y) : 0.;
  // The line that water leaves when it dries, only where there is no beam
  float tide = smoothstep(.04, 0., abs(shape.x + pool.z * .03) / pool.z) * .16 * (1. - smoothstep(0., .5, mist));
  vec3 veil = mix(mix(paper, sun, .16 + .42 * mist), ink, tide);
  float thick = max(max(drying * mix(1., .8, mist), mist * mix(.62, .5, smoothstep(-.6, .4, shape.y))), tide);
  colour = vec4(mix(world, veil, thick) * inside, inside);
}`;
