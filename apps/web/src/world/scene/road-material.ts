import { DataTexture, LinearFilter, MeshLambertMaterial, RedFormat, RepeatWrapping } from 'three';

import { type Extension, extendMaterial } from './extend-material.ts';
import { reveal, spreadingColour } from './reveal.ts';
import { streetLight } from './street-light.ts';

/** Fine noise that repeats: gravel, stains and worn paint all come from it. */
function createGrain(size = 256): DataTexture {
  const data = new Uint8Array(size * size);
  const wave = (value: number, turns: number) => Math.sin((value / size) * Math.PI * 2 * turns);
  let seed = 7;
  for (let index = 0; index < data.length; index++) {
    seed = (seed * 16807) % 2147483647;
    const x = index % size;
    const y = Math.floor(index / size);
    const cloud = wave(x, 3) * wave(y, 2) + 0.6 * wave(x + y, 5) + 0.4 * wave(x - 2 * y, 7);
    data[index] = 118 + cloud * 26 + (seed / 2147483647) * 70;
  }
  const grain = new DataTexture(data, size, size, RedFormat);
  grain.wrapS = RepeatWrapping;
  grain.wrapT = RepeatWrapping;
  grain.magFilter = LinearFilter;
  grain.minFilter = LinearFilter;
  grain.needsUpdate = true;
  return grain;
}

/**
 * Asphalt, lines, stone and dirt, all drawn by one material. Every vertex says what it is:
 * `_road` is (metres from the centre, metres along, kind, half width) and `_marks` is (edge line
 * on the left, on the right, centre line: 0 none, 1 dashed, 2 solid).
 *
 * Kinds: 0 main road, 1 dual carriageway, 2 street with pavement, 3 dirt track, 4 stone path,
 * 5 roundabout, 6 arrows, 7 give way, 8 zebra crossing, 9 apron of a roundabout.
 */
export function createRoadMaterial(isBuilding: boolean): MeshLambertMaterial {
  const grain = createGrain();
  const material = new MeshLambertMaterial({
    transparent: true,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -4,
  });
  extendMaterial(material, [
    {
      name: 'roads',
      uniforms: { grain: { value: grain } },
      shared: 'varying vec4 road; varying vec3 marks; varying vec3 ground;',
      vertexHead: 'attribute vec4 _road; attribute vec3 _marks;',
      vertexBody: 'road = _road; marks = _marks; ground = (modelMatrix * vec4(position, 1.0)).xyz;',
      fragmentHead: `uniform sampler2D grain;
      float line(float distance, float width) {
        float blur = fwidth(distance);
        return (1.0 - smoothstep(width, width + blur * 1.2, abs(distance))) * clamp(width * 2.6 / blur, 0.0, 1.0);
      }
      float joints(vec2 cell, float width) {
        return max(1.0 - smoothstep(0.0, width, cell.x), 1.0 - smoothstep(0.0, width, cell.y));
      }`,
      fragmentBody: paint,
    },
    streetLight,
    ...(isBuilding ? [drawnOnTheGround] : []),
  ]);
  return material;
}

/** They come a bit after the colour of the ground, as if somebody drew them on it. */
const drawnOnTheGround: Extension = {
  name: 'drawn on the ground',
  uniforms: reveal.uniforms,
  fragmentHead: spreadingColour,
  fragmentEnd: `if (revealClock < 90.0) {
    gl_FragColor.a *= smoothstep(0.35, 1.0, spread(gl_FragColor.rgb, vec3(ground.x, 1.0, ground.z)).a);
  }`,
};

const paint = `{
  float across = road.x, along = road.y, kind = road.z, halfWidth = road.w, side = abs(across);
  float fine = texture2D(grain, ground.xz * 0.9).r * 0.55 + texture2D(grain, ground.xz * 3.1).r * 0.45;
  float broad = texture2D(grain, ground.xz * 0.11).r;
  vec3 asphalt = mix(vec3(0.098, 0.101, 0.106), vec3(0.172, 0.173, 0.172), fine * 0.72 + broad * 0.38);
  vec3 white = vec3(0.76, 0.75, 0.71) * (0.8 + fine * 0.3);
  vec3 dirt = mix(vec3(0.36, 0.32, 0.235), vec3(0.46, 0.42, 0.32), fine);
  vec3 colour = asphalt;
  float alpha = 1.0;
  if (kind < 2.5) {
    float over = side - halfWidth;
    float edge = kind < 0.5 ? halfWidth - 0.17 : kind < 1.5 ? halfWidth - 0.27 : halfWidth - 0.42;
    float centre = mix(step(fract(along / 1.5), 0.55), 1.0, step(1.5, marks.z)) * step(0.25, marks.z);
    float painted = 0.0;
    if (kind < 0.5) {
      painted = max(line(side - edge, 0.022) * (across < 0.0 ? marks.x : marks.y), line(across, 0.02) * centre);
    } else if (kind < 1.5) {
      painted = max(max(line(side - edge, 0.028), line(side - 0.17, 0.022)),
        line(side - 0.74, 0.02) * step(fract(along / 1.9), 0.4));
      colour = mix(colour, vec3(0.34, 0.34, 0.33) * (0.8 + fine * 0.4), 1.0 - smoothstep(0.09, 0.1, side));
    } else {
      vec3 slabs = vec3(0.47, 0.455, 0.42) * (0.72 + fine * 0.5) * (1.0 - joints(fract(vec2(across, along) / 0.21), 0.09) * 0.22);
      colour = mix(mix(colour, white, line(across, 0.02) * centre), slabs, smoothstep(edge + 0.01, edge + 0.03, side));
      colour = mix(colour, vec3(0.60, 0.59, 0.56), line(side - (edge - 0.02), 0.026));
    }
    colour = mix(colour, white, painted * (0.86 + 0.14 * smoothstep(0.3, 0.6, fine)));
    if (over > 0.0) {
      // The verge: gravel that gets lost in the grass, with no straight edge
      float lost = over / 0.24 + (fine - 0.5) * 0.9 + (broad - 0.5) * 0.7;
      colour = mix(dirt, vec3(0.30, 0.33, 0.16), smoothstep(0.35, 1.0, lost));
      alpha = kind > 1.5 ? 0.0 : 1.0 - smoothstep(0.55, 1.05, lost);
    }
  } else if (kind < 3.5) {
    float wheels = exp(-pow(abs((side - 0.24) * 7.5), 2.0));
    colour = mix(vec3(0.37, 0.29, 0.185), vec3(0.52, 0.42, 0.28), fine * 0.8 + broad * 0.3);
    colour = mix(colour, vec3(0.29, 0.225, 0.145), wheels * 0.55);
    if (side > halfWidth * (0.72 + broad * 0.5 + (fine - 0.5) * 0.4)) discard;
  } else if (kind < 4.5) {
    float row = floor(along / 0.34);
    float column = across / 0.36 + fract(sin(row * 12.98) * 43758.5) * 0.3;
    float tone = fract(sin(floor(column) * 7.13 + row * 31.7) * 43758.5);
    colour = mix(vec3(0.33, 0.31, 0.27), vec3(0.50, 0.475, 0.42), tone * 0.55 + fine * 0.5)
      * (1.0 - joints(vec2(fract(column), fract(along / 0.34)), 0.11) * 0.42);
    if (side > halfWidth * (0.9 + (tone - 0.5) * 0.2)) discard;
  } else if (kind < 5.5) {
    colour = asphalt * (1.0 + 0.1 * exp(-pow(abs((length(road.xy) - halfWidth) * 7.0), 2.0)));
  } else if (kind < 6.5) {
    colour = white;
    alpha = 0.92 - 0.25 * smoothstep(0.55, 0.8, fine);
  } else if (kind < 7.5) {
    if (fract(along / halfWidth) > 0.56) discard;
    colour = white;
  } else if (kind < 8.5) {
    if (fract(across / 0.3) > 0.52) discard;
    colour = white;
    alpha = 0.9 - 0.3 * smoothstep(0.5, 0.8, fine);
  } else {
    vec2 stones = fract(vec2(atan(road.y, road.x) * halfWidth * 7.0, length(road.xy) * 7.0));
    colour = mix(vec3(0.40, 0.30, 0.25), vec3(0.50, 0.39, 0.32), fine) * (1.0 - joints(stones, 0.14) * 0.35);
  }
  diffuseColor.rgb = colour;
  diffuseColor.a *= alpha;
}`;
