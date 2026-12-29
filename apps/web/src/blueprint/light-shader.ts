import { mostTiles } from './domain/tiles.ts';

/**
 * How the light looks, pixel by pixel. It began as the one of sketch v18, and it behaves like light: it
 * burns at the lantern, opens with soft sides, warms what it touches and gets weaker on its way. The
 * coloured world takes shape inside it little by little, and it is whole in the pool, which has the
 * uneven edge of watercolour on paper.
 */
export const vertexShader = `#version 300 es
in vec2 corner;
void main() {
  gl_Position = vec4(corner, 0., 1.);
}`;

/** As many pictures as can be seen at once: two sheets, the pieces in detail and the close-up of what is looked at. */
export const mostPictures = 2 + mostTiles + 1;

export const fragmentShader = `#version 300 es
precision highp float;
uniform vec2 screen;
uniform float density, seconds, strength, night;
/** From where to where the page is open, on a phone. With no openings, the first one is as high as the screen. */
uniform vec2 openings[2];
/** Where the sheet begins. A page that has been scrolled may leave it lower than the top of the screen. */
uniform float horizon;
uniform vec2 source;
uniform vec3 pool;
uniform vec3 sun;
uniform sampler2D pictures[${mostPictures}];
uniform vec4 places[${mostPictures}];
uniform float here[${mostPictures}];
out vec4 colour;

float chance(vec2 cell) {
  return fract(sin(dot(cell, vec2(127.1, 311.7))) * 43758.5453);
}

float cloud(vec2 at) {
  vec2 cell = floor(at), part = fract(at);
  part = part * part * (3. - 2. * part);
  return mix(
    mix(chance(cell), chance(cell + vec2(1., 0.)), part.x),
    mix(chance(cell + vec2(0., 1.)), chance(cell + 1.), part.x),
    part.y
  );
}

/** Water that spreads: big stains with smaller ones inside. From -1 to 1. */
float stain(vec2 at) {
  return (cloud(at) * .6 + cloud(at * 2.3 + 7.) * .28 + cloud(at * 5.1 + 3.) * .12) * 2. - 1.;
}

/** The paper of a text goes over the light, and its edges are soft: a light under them is a stain. */
float openAt(float y, vec2 opening) {
  return smoothstep(opening.x - 6., opening.x + 34., y) * (1. - smoothstep(opening.y - 34., opening.y + 6., y));
}

void main() {
  vec2 point = vec2(gl_FragCoord.x, screen.y * density - gl_FragCoord.y) / density;
  float open = max(openAt(point.y, openings[0]), openAt(point.y, openings[1]));
  if (open <= 0.) discard;
  float radius = pool.z;
  vec2 fromPool = point - pool.xy, way = pool.xy - source, from = point - source;
  float far = length(way), away = length(fromPool), fromLantern = length(from);
  vec2 ahead = way / max(far, 1.);
  float along = dot(from, ahead), aside = from.x * ahead.y - from.y * ahead.x;

  // The pool. Its edge is a stain on the paper, which moves as slowly as wet paint
  float uneven = stain(fromPool / radius * 1.7 + vec2(seconds * .05, -seconds * .035));
  float inPool = 1. - away / radius - uneven * .15;
  float poolWorld = smoothstep(0., .21, inPool);

  // The beam. Its sides are the tangents of the pool, and they blur as they go away from the lantern
  float beam = 0., walked = 1.;
  if (far > radius) {
    float slope = radius / far;
    float left = far - along, touches = (far * far - radius * radius) / far;
    // From where the sides touch the pool on, the beam is as wide as the pool itself
    float half_ = max(1., along < touches ? along * slope / sqrt(1. - slope * slope) : sqrt(max(0., radius * radius - left * left)));
    walked = clamp(along / (far - radius * .3), 0., 1.);
    float side = abs(aside) / half_, blur = mix(.12, .5, walked);
    // Rays inside the beam, as when there is mist
    float ray = .82 + .36 * cloud(vec2(aside / half_ * 3.2 + 9., seconds * .16));
    float end = 1. - smoothstep(far - radius * .6, far, along);
    beam = step(0., along) * (1. - smoothstep(1. - blur, 1. + blur * .12, side)) * ray * end;
  }

  // How much world there is: none at the lantern, and more with each step
  float arriving = beam * smoothstep(.06, .82, walked + uneven * .07);
  float world = max(poolWorld, min(1., arriving)) * strength * open;

  // How much light there is. It burns at the lantern and spills a bit out of the pool
  float power = beam * mix(.62, .2, sqrt(walked));
  float spill = exp(-max(0., away - radius * .92) / (radius * .16)) * .13;
  float near = fromLantern / radius;
  float lantern = exp(-near * near * 230.) * .85 + exp(-near * 8.) * .26;
  float light = clamp(max(power, spill) + lantern, 0., 1.) * strength * open;
  if (world + light < .004) discard;

  // Over the sheet there is more of the same sky. Without it the light would end in a straight line
  vec2 looked = vec2(point.x, max(point.y, horizon));
  vec4 seen = vec4(0.);
  ${Array.from(
    { length: mostPictures },
    (_, index) => `
  if (places[${index}].z > 0.) {
    vec2 at = (looked - places[${index}].xy) / places[${index}].zw, step_ = 1. / (places[${index}].zw * density);
    // How far the next pixel is, said and not asked: this way only what is really under a pixel is read
    if (at.x >= 0. && at.x <= 1. && at.y >= 0. && at.y <= 1.) {
      vec4 piece = textureGrad(pictures[${index}], at, vec2(step_.x, 0.), vec2(0., step_.y)) * here[${index}];
      seen = piece + seen * (1. - piece.a);
    }
  }`,
  ).join('')}
  world *= seen.a;
  vec3 lit = seen.rgb / max(seen.a, .001);
  // Warm near the lantern, with its own colours in the pool, and a bit brighter in the middle
  float warmth = far > radius ? (1. - smoothstep(.25, 1.25, along / far)) : 0.;
  lit *= mix(vec3(1.), vec3(1.16, 1.04, .74), warmth * .75);
  lit = mix(lit, vec3(1., .87, .5), warmth * .34);
  lit *= 1. + .09 * smoothstep(.1, .9, inPool);

  // On a dark paper light adds up. On a white one it can only stain
  vec3 glow = mix(sun, vec3(1., .84, .45), night * .6) * light;
  float cover = light * mix(1., .42, night);
  colour = vec4(lit * world + glow * (1. - world), world + cover * (1. - world));
}`;
