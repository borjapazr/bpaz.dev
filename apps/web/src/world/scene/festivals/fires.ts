import { fires } from '@bpaz/map-data';
import {
  AdditiveBlending,
  CircleGeometry,
  DoubleSide,
  Group,
  Mesh,
  MeshLambertMaterial,
  PlaneGeometry,
  ShaderMaterial,
} from 'three';

import { loadModel } from '../land/load-layer.ts';
import { type Moving, shapeOf } from '../life/moving.ts';
import { noise, readNoise } from '../materials/noise.ts';

const uniforms = { noise, seconds: { value: 0 }, power: { value: 1 } };

/** Three crossed sheets of flame, so that there is fire from any side. */
const flame = new ShaderMaterial({
  uniforms,
  transparent: true,
  depthWrite: false,
  side: DoubleSide,
  blending: AdditiveBlending,
  vertexShader: `varying vec2 at; varying float own; void main() {
    at = uv; own = modelMatrix[3].x + modelMatrix[0].x * 3.0;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }`,
  fragmentShader: `${readNoise}
  uniform float seconds, power; varying vec2 at; varying float own; void main() {
    vec2 place = vec2((at.x - 0.5) * 2.0, at.y);
    float moving = round_(vec2(place.x * 1.1 + own, place.y * 1.3 - seconds * 1.1));
    place.x += (moving - 0.5) * place.y * 1.2;
    float wide = 0.62 * pow(1.0 - place.y, 0.75) * (0.75 + 0.4 * moving);
    float fire = (1.0 - smoothstep(wide * 0.25, wide + 0.001, abs(place.x)))
      * (1.0 - smoothstep(0.35, 1.0, place.y + moving * 0.35)) * smoothstep(0.0, 0.06, place.y);
    vec3 colour = mix(vec3(1.0, 0.2, 0.03), vec3(1.0, 0.82, 0.32), fire * fire);
    gl_FragColor = vec4(colour * fire * power, 1.0);
    #include <colorspace_fragment>
  }`,
});

/** What the fire lights on the ground. It trembles with it. */
const glow = new ShaderMaterial({
  uniforms,
  transparent: true,
  depthWrite: false,
  blending: AdditiveBlending,
  vertexShader: `varying vec2 at; void main() {
    at = uv - 0.5;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }`,
  fragmentShader: `uniform float seconds, power; varying vec2 at; void main() {
    float near_ = pow(max(0.0, 1.0 - length(at) * 2.0), 2.0);
    float tremble = 0.85 + 0.15 * sin(seconds * 9.0) * sin(seconds * 5.3);
    gl_FragColor = vec4(vec3(1.0, 0.46, 0.14) * near_ * tremble * 0.5 * power, 1.0);
    #include <colorspace_fragment>
  }`,
});

/** San Juan on the beach and magosto in the square: a fire, and people round it. */
export async function createFires(night: keyof typeof fires): Promise<Moving> {
  const people = new Mesh(
    shapeOf(await loadModel(night), 'move_all'),
    new MeshLambertMaterial({ vertexColors: true, side: DoubleSide }),
  );
  people.castShadow = true;
  const sheet = new PlaneGeometry(1.5, 2.3).translate(0, 1.1, 0);
  const round = new CircleGeometry(4.5, 24).rotateX(-Math.PI / 2);
  const burning = fires[night].map(([x, y, z, size]) => {
    const fire = new Group();
    fire.position.set(x, y, z);
    fire.scale.setScalar(size);
    for (let turn = 0; turn < 3; turn++) {
      const one = new Mesh(sheet, flame);
      one.rotation.y = (turn * Math.PI) / 3;
      one.renderOrder = 4;
      fire.add(one);
    }
    const light = new Mesh(round, glow);
    light.position.y = 0.12;
    light.renderOrder = 3;
    fire.add(light);
    return fire;
  });
  return {
    objects: [people, ...burning],
    paint(mood) {
      uniforms.power.value = 0.55 + mood.night * 0.45;
    },
    move(_elapsed, seconds) {
      uniforms.seconds.value = seconds;
    },
  };
}
