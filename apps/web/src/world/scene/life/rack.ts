import {
  AddEquation,
  CustomBlending,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Mesh,
  OneFactor,
  OneMinusSrcAlphaFactor,
  PlaneGeometry,
  ShaderMaterial,
  type Vector3,
  Vector4,
} from 'three';

import {
  arrivedBetween,
  attentionFrom,
  lamps,
  packetOn,
  rackPlace,
  rows,
} from '../../domain/life/rack.ts';
import { staysWithin } from '../camera/lookout.ts';
import type { Moving } from './moving.ts';

/** From farther than this a lamp is less than a dot. */
const tooFar = 90;

interface Options {
  readonly eye: () => Vector3;
  readonly isStill: boolean;
  /** A packet has arrived, and somebody is near enough to hear it. */
  readonly onArrival: (at: typeof rackPlace) => void;
}

/** The lights of the hórreo: small lamps behind their glass, and a bit of their light around each one. */
export function createRack({ eye, isStill, onArrival }: Options): Moving {
  const shape = new InstancedBufferGeometry();
  const square = new PlaneGeometry(2, 2);
  shape.index = square.index;
  shape.setAttribute('position', square.getAttribute('position'));
  shape.instanceCount = lamps.length;
  shape.setAttribute(
    'place',
    new InstancedBufferAttribute(new Float32Array(lamps.flatMap(({ x, y, z }) => [x, y, z])), 3),
  );
  shape.setAttribute(
    'own',
    new InstancedBufferAttribute(
      new Float32Array(
        lamps.flatMap(({ row, column, outwards }) => [row, column, outwards.x, outwards.z]),
      ),
      4,
    ),
  );
  /** Of each row: where the head of its packet is, towards where it goes, how long it is and its ink. */
  const packets = Array.from({ length: rows }, () => new Vector4(-99, 1, 0, 0));
  const uniforms = { packets: { value: packets }, dark: { value: 0 }, time: { value: 0 } };
  const mesh = new Mesh(
    shape,
    new ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      // The glass covers what is behind it, and its light is added
      blending: CustomBlending,
      blendEquation: AddEquation,
      blendSrc: OneFactor,
      blendDst: OneMinusSrcAlphaFactor,
      vertexShader: `attribute vec3 place; attribute vec4 own;
        uniform vec4 packets[${rows}]; uniform float time;
        varying vec2 at; varying vec3 ink; varying float power;
        float dice(vec2 seed) { return fract(sin(dot(seed, vec2(12.98, 78.23))) * 43758.5453); }
        void main() {
          at = position.xy;
          vec4 packet = packets[int(own.x + 0.5)];
          // What the head has left behind goes out little by little
          float behind = (packet.x - own.y) * packet.y;
          float lit = behind < -0.5 ? 0.0 : exp(-max(0.0, behind - packet.z) * 0.55) * step(behind, 16.0);
          float rests = 0.1 + 0.1 * step(0.8, dice(own.xy + floor(time * 0.7 + own.y * 0.31)));
          power = max(rests, lit);
          vec3 inks[4];
          inks[0] = vec3(0.16, 1.0, 0.55); inks[1] = vec3(0.2, 0.68, 1.0);
          inks[2] = vec3(1.0, 0.62, 0.14); inks[3] = vec3(1.0, 0.2, 0.16);
          ink = mix(inks[0], inks[int(packet.w + 0.5)], step(rests, lit));
          vec3 aside = vec3(own.w, 0.0, -own.z);
          vec3 seen = place + (aside * position.x + vec3(0.0, position.y, 0.0)) * 0.062;
          gl_Position = projectionMatrix * viewMatrix * vec4(seen, 1.0);
        }`,
      fragmentShader: `varying vec2 at; varying vec3 ink; varying float power; uniform float dark;
        void main() {
          float away = length(at);
          float glass = 1.0 - smoothstep(0.24, 0.31, away);
          float around = exp(-away * away * 5.5) * (1.0 - smoothstep(0.75, 1.0, away));
          // The middle of a lamp that is on is almost white
          vec3 lamp = mix(ink, vec3(1.0), power * 0.55 * (1.0 - smoothstep(0.0, 0.26, away)));
          vec3 light = lamp * power * glass * 1.25 + ink * power * around * mix(0.4, 0.8, dark);
          gl_FragColor = vec4(vec3(0.012, 0.02, 0.018) * glass + light, glass);
          #include <colorspace_fragment>
        }`,
    }),
  );
  mesh.name = 'rack';
  staysWithin(mesh, rackPlace, 2.4);
  let last: number | null = null;

  function show(seconds: number, attention: number): void {
    for (const [row, packet] of packets.entries()) {
      const now = packetOn(row, seconds, attention);
      if (now) packet.set(now.head, now.way, now.long, now.ink);
      else packet.setX(-99 * packet.y);
    }
    uniforms.time.value = seconds;
  }
  show(0, 0.4);

  return {
    objects: [mesh],
    paint({ night }) {
      uniforms.dark.value = night;
    },
    move(_, seconds) {
      const from = eye();
      mesh.visible = from.distanceTo(rackPlace) < tooFar;
      if (isStill || !mesh.visible) return;
      const attention = attentionFrom(from);
      show(seconds, attention);
      // As many as have arrived since the last time. After a pause, none: they arrived with nobody looking
      if (last !== null && attention > 0 && seconds - last < 0.5) {
        arrivedBetween(last, seconds, attention).forEach(() => {
          onArrival(rackPlace);
        });
      }
      last = seconds;
    },
  };
}
