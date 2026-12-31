import {
  AdditiveBlending,
  DoubleSide,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  Object3D,
  PlaneGeometry,
  Quaternion,
  ShaderMaterial,
  SphereGeometry,
  Vector3,
} from 'three';

import type { Point3 } from '../../domain/camera.ts';
import {
  clearing,
  granaryAt,
  hips,
  isArmed,
  landsAt,
  strollTakes,
} from '../../domain/life/granary.ts';
import { roams } from '../camera/lookout.ts';
import { extendMaterial } from '../materials/extend-material.ts';
import { streetLight } from '../materials/street-light.ts';
import { shapeOf } from './moving.ts';
import { createShade } from './shade.ts';
import { roundToy } from './toys.ts';
import type { Wink, WinkOptions } from './wink.ts';

const cobs = 6;
const popcorn = 26;
/** Metres per second of the corn, and seconds between one burst and the next. */
const shot = { speed: 15, every: 2.6, lasts: 0.55, pops: 1.5 } as const;

/** An hórreo of the wood of Frades. It keeps the corn, and it knows how to defend it. */
export function createGranary(
  file: Group,
  { isStill, onTouch, onScene, onSound, onDust, onShadow }: WinkOptions,
): Wink {
  const skin = new MeshLambertMaterial({ vertexColors: true, side: DoubleSide });
  extendMaterial(skin, [streetLight]);
  const lit = new MeshBasicMaterial({ vertexColors: true });
  const body = new Group();
  body.name = 'granary';
  body.rotation.order = 'YXZ';
  body.add(new Mesh(shapeOf(file, 'move_granary'), skin));
  const eyes = new Mesh(shapeOf(file, 'move_granary-eyes'), lit);
  body.add(eyes);
  const many = (name: string) => {
    const mesh = new InstancedMesh(shapeOf(file, `move_granary-${name}`), skin, hips.length);
    return roams(mesh);
  };
  const [thighs, shins, joints, feet, caps] = [
    many('thigh'),
    many('shin'),
    many('knee'),
    many('foot'),
    many('cap'),
  ] as const;
  const legs = [thighs, shins, joints, feet, caps];
  const shade = createShade(1, 2.9, 1.9);
  body.traverse((one) => {
    one.castShadow = true;
  });
  for (const leg of legs) leg.castShadow = true;

  const corn = new InstancedMesh(
    shapeOf(file, 'move_cob'),
    new MeshBasicMaterial({ color: '#ffd84a' }),
    cobs,
  );
  const tail = new InstancedMesh(
    new PlaneGeometry(0.5, 0.5),
    new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      vertexShader: `varying vec2 at; void main() {
        at = uv * 2.0 - 1.0;
        vec4 seen = modelViewMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
        seen.xy += position.xy * length(instanceMatrix[0].xyz);
        gl_Position = projectionMatrix * seen;
      }`,
      fragmentShader: `varying vec2 at; void main() {
        gl_FragColor = vec4(vec3(1.0, 0.72, 0.16) * exp(-length(at) * 4.5) * (1.0 - smoothstep(0.4, 1.0, length(at))), 1.0);
        #include <colorspace_fragment>
      }`,
    }),
    cobs,
  );
  const flakes = new InstancedMesh(
    new SphereGeometry(0.045, 6, 5),
    new MeshLambertMaterial({ color: '#fff6dd' }),
    popcorn * 2,
  );
  for (const one of [corn, tail, flakes]) roams(one);

  const [from, to, along] = [new Vector3(), new Vector3(), new Vector3()];
  const down = new Vector3(0, -1, 0);
  const turn = new Quaternion();
  const own = new Quaternion();
  const size = new Vector3();
  const matrix = new Matrix4();
  const place = new Object3D();
  const nowhere = matrix.clone().makeScale(0, 0, 0);

  let since = Infinity;
  let isResting = true;
  let burst = -1;
  let shotAt = -99;
  /** Where each of the two cobs of a burst leaves from and lands. */
  let ways: readonly (readonly [Point3, Point3])[] = [];

  function bone(mesh: InstancedMesh, index: number, start: Vector3, end: Vector3): void {
    along.subVectors(end, start);
    const long = along.length();
    turn.setFromUnitVectors(down, along.normalize());
    matrix.compose(start, turn, size.set(1, long, 1));
    mesh.setMatrixAt(index, matrix);
  }

  function show(): void {
    const pose = granaryAt(isResting ? 0 : since);
    const { at, awake } = pose;
    body.position.set(at.x, clearing.y + at.y, at.z);
    body.rotation.set(pose.nod, pose.turn, pose.roll);
    body.updateMatrixWorld(true);
    own.setFromAxisAngle(along.set(0, 1, 0), pose.turn);
    // Its eyes are closed until somebody touches it
    eyes.visible = awake > 0.25;
    for (const [index, hip] of hips.entries()) {
      const foot = pose.feet[index];
      const knee = pose.knees[index];
      if (!foot || !knee) continue;
      from.set(hip[0], 0, hip[1]).applyMatrix4(body.matrixWorld);
      to.set(knee.x, clearing.y + knee.y, knee.z);
      bone(thighs, index, from, to);
      matrix.compose(from, own, size.set(1, 1, 1));
      caps.setMatrixAt(index, matrix);
      // At rest there is no knee: it is one pillar
      matrix.compose(to, own, size.setScalar(Math.max(0.001, awake)));
      joints.setMatrixAt(index, matrix);
      from.copy(to);
      to.set(foot.x, clearing.y + foot.y + 0.08, foot.z);
      bone(shins, index, from, to);
      matrix.compose(to.setY(clearing.y + foot.y), own, size.set(1, 1, 1));
      feet.setMatrixAt(index, matrix);
    }
    for (const leg of legs) leg.instanceMatrix.needsUpdate = true;
    shade.position.set(at.x, clearing.y, at.z);
    shade.rotation.y = pose.turn + Math.PI / 2;
    if (shade.visible === isResting) onShadow();
    shade.visible = !isResting;
    body.traverse((one) => {
      one.castShadow = isResting;
    });
    for (const leg of legs) leg.castShadow = isResting;
  }

  function shoot(): void {
    body.updateMatrixWorld(true);
    ways = [-1, 1].map((side) => {
      from.set(side * 0.31, 0.16, 1.15).applyMatrix4(body.matrixWorld);
      to.set(side * 0.5, 0, 0).applyMatrix4(body.matrixWorld);
      along
        .set(side * 0.31, 0.16, 6)
        .applyMatrix4(body.matrixWorld)
        .sub(from)
        .normalize();
      // At the grass a few metres ahead
      along.y = -0.52;
      along.normalize();
      const far = (from.y - clearing.y - 0.05) / -along.y;
      to.copy(from).addScaledVector(along, Math.min(far, shot.speed * shot.lasts));
      return [
        { x: from.x, y: from.y, z: from.z },
        { x: to.x, y: Math.max(clearing.y + 0.05, to.y), z: to.z },
      ] as const;
    });
    shotAt = since;
    const [first] = ways;
    if (first) onSound('shoot', first[0], 0.8);
  }

  /** Two cobs, as fast as light, and what they leave where they fall. Corn and heat: popcorn. */
  function fly(): void {
    const time = since - shotAt;
    for (let index = 0; index < cobs; index++) {
      const way = ways[index % 2];
      const [start, end] = way ?? [];
      const flown = time - Math.floor(index / 2) * 0.13;
      const lasts =
        start && end
          ? Math.hypot(end.x - start.x, end.y - start.y, end.z - start.z) / shot.speed
          : 1;
      if (!start || !end || flown < 0 || flown > lasts) {
        corn.setMatrixAt(index, nowhere);
        tail.setMatrixAt(index, nowhere);
        continue;
      }
      from.set(start.x, start.y, start.z);
      to.set(end.x, end.y, end.z);
      along.subVectors(to, from).normalize();
      turn.setFromUnitVectors(down, along);
      place.position.lerpVectors(from, to, flown / lasts);
      place.quaternion.copy(turn);
      place.scale.setScalar(1.6);
      place.updateMatrix();
      corn.setMatrixAt(index, place.matrix);
      tail.setMatrixAt(index, place.matrix);
    }
    for (let index = 0; index < popcorn * 2; index++) {
      const end = ways[index % 2]?.[1];
      const part = time - 0.32 - (index % 5) * 0.03;
      if (!end || part < 0 || part > shot.pops) {
        flakes.setMatrixAt(index, nowhere);
        continue;
      }
      const angle = index * 2.4;
      const strong = 0.55 + ((index * 7) % 10) / 14;
      const high = 2.6 * strong * part - 3.6 * part ** 2;
      place.position.set(
        end.x + Math.cos(angle) * strong * Math.min(part, 0.72 * strong) * 1.1,
        clearing.y + 0.04 + Math.max(0, high),
        end.z + Math.sin(angle) * strong * Math.min(part, 0.72 * strong) * 1.1,
      );
      place.rotation.set(angle, part * 9, 0);
      place.scale.setScalar(
        Math.min(1, part * 8) * (1 - Math.max(0, part - shot.pops + 0.3) / 0.3),
      );
      place.updateMatrix();
      flakes.setMatrixAt(index, place.matrix);
    }
    for (const one of [corn, tail, flakes]) one.instanceMatrix.needsUpdate = true;
  }

  show();
  fly();
  return {
    objects: [body, ...legs, shade, corn, tail, flakes],
    toys: [
      roundToy(
        () => ({ x: body.position.x, y: body.position.y + 0.6, z: body.position.z }),
        1.2,
        () => {
          onTouch(isResting ? 0 : 1);
          if (isStill) return;
          if (isResting) {
            isResting = false;
            since = 0;
            burst = 0;
            onScene();
            onSound('step', clearing, 0.5);
          } else if (isArmed(since)) shoot();
        },
      ),
    ],
    paint() {
      // It takes the light of the map
    },
    move(elapsed) {
      if (isResting) return;
      since += elapsed;
      const foot = landsAt(since, elapsed);
      const landed = foot === null ? undefined : granaryAt(since).feet[foot];
      if (landed) {
        const ground = { x: landed.x, y: clearing.y, z: landed.z };
        onSound('step', ground, 0.6);
        onDust(ground, 0.12);
      }
      if (isArmed(since) && Math.floor(since / shot.every) > burst) {
        burst = Math.floor(since / shot.every);
        if (since - shotAt > shot.pops) shoot();
      }
      if (since > strollTakes) {
        isResting = true;
        shotAt = -99;
      }
      show();
      fly();
    },
  };
}
