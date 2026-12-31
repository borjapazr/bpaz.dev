import {
  AdditiveBlending,
  DoubleSide,
  Group,
  Mesh,
  MeshLambertMaterial,
  Object3D,
  PlaneGeometry,
  ShaderMaterial,
  Vector3,
} from 'three';

import type { Point3 } from '../../domain/camera.ts';
import {
  blows,
  boulderAt,
  boulderRadius,
  chaseTakes,
  explorerAt,
  explorerTall,
  isOnTheRoad,
  isRolling,
  plinth,
  sinkAt,
} from '../../domain/life/chase.ts';
import { extendMaterial } from '../materials/extend-material.ts';
import { stonePiece } from '../materials/granite.ts';
import { streetLight } from '../materials/street-light.ts';
import { createFigure } from './figure.ts';
import { shapeOf } from './moving.ts';
import { createShade } from './shade.ts';
import { roundToy } from './toys.ts';
import type { Wink, WinkOptions } from './wink.ts';

/** Seconds until everything is in its place again, if somebody is still looking. */
const patience = 40;

/** A light on the gold, now and then: that is why he came. */
function createGlint() {
  const power = { value: 0 };
  const mesh = new Mesh(
    new PlaneGeometry(0.7, 0.7),
    new ShaderMaterial({
      uniforms: { power },
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      vertexShader: `varying vec2 at; void main() {
        at = uv * 2.0 - 1.0;
        vec4 seen = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);
        seen.xy += position.xy; seen.z += 0.2;
        gl_Position = projectionMatrix * seen;
      }`,
      fragmentShader: `uniform float power; varying vec2 at; void main() {
        float cross_ = exp(-abs(at.x) * 26.0) * exp(-abs(at.y) * 3.4) + exp(-abs(at.y) * 26.0) * exp(-abs(at.x) * 3.4);
        float light = exp(-length(at) * 7.0) * 0.6 + cross_;
        gl_FragColor = vec4(vec3(1.0, 0.84, 0.42) * light * power * (1.0 - smoothstep(0.5, 1.0, length(at))), 1.0);
        #include <colorspace_fragment>
      }`,
    }),
  );
  mesh.position.set(0, 0.24, 0);
  return { mesh, power };
}

/** Somebody with a hat, a torc of gold, and a stone that was very quiet over there. */
export function createExplorer(
  [body, things]: readonly [Group, Group],
  { isStill, isSeen, onTouch, onScene, onSound, onDust }: WinkOptions,
): Wink {
  const skin = new MeshLambertMaterial({ vertexColors: true, side: DoubleSide });
  extendMaterial(skin, [streetLight]);
  const granite = new MeshLambertMaterial({ vertexColors: true });
  extendMaterial(granite, [stonePiece, streetLight]);
  body.traverse((one) => {
    if (one instanceof Mesh) one.material = skin;
  });
  const hatShape = shapeOf(body, 'move_hat');
  body.getObjectByName('move_hat')?.removeFromParent();
  const figure = createFigure(body);
  for (const side of ['left', 'right'] as const) {
    const fingers = body.getObjectByName(`move_fingers-${side}`);
    if (fingers) figure.hands[side].attach(fingers);
  }
  const him = new Group();
  him.name = 'explorer';
  him.rotation.order = 'YXZ';
  him.scale.setScalar(explorerTall);
  him.add(body);
  /** On his head it goes with him, and off it goes on its own. */
  const hat = new Mesh(hatShape, skin);
  const onHead = new Object3D();
  figure.head.add(onHead);
  onHead.position.set(0, -0.672, 0);

  const torc = new Mesh(shapeOf(things, 'move_torc'), skin);
  const inHand = new Object3D();
  figure.hands.right.add(inHand);
  inHand.rotation.set(-1.1, 0.4, 0);
  inHand.position.set(0.03, -0.02, 0.05);
  const stand = new Group();
  stand.position.set(plinth.x, plinth.y, plinth.z);
  stand.rotation.y = plinth.turn;
  const stone = new Mesh(shapeOf(things, 'move_plinth'), skin);
  const onStand = new Object3D();
  onStand.position.y = 0.72;
  const glint = createGlint();
  onStand.add(glint.mesh);
  stand.add(stone, onStand);
  const boulder = new Mesh(shapeOf(things, 'move_boulder'), granite);
  const rolls = new Group();
  rolls.add(boulder);
  for (const one of [stone, boulder]) {
    one.castShadow = true;
    one.receiveShadow = true;
  }
  const shades = createShade(2, 0.9, 0.7);
  const place = new Object3D();
  const world = new Vector3();

  let since = Infinity;
  let isOver = true;
  let grumbles = 0;

  function show(seconds: number): void {
    const now = isOver ? 0 : since;
    const pose = explorerAt(Math.min(now, chaseTakes));
    const isGone = !isOver && since > chaseTakes;
    him.visible = !isGone;
    him.position.set(pose.x, pose.y + pose.up, pose.z);
    him.rotation.set(pose.tipped, pose.turn, 0);
    // He has not made up his mind yet
    const doubts = isOver ? Math.sin(seconds * 1.7) * 0.06 : 0;
    figure.take({ ...pose.pose, lean: pose.pose.lean + doubts * 0.4 }, pose.stride, pose.effort);
    figure.head.rotation.set(-pose.pose.pitch + doubts, pose.pose.yaw, 0);
    if (pose.hat) {
      him.parent?.add(hat);
      hat.position.set(pose.hat.x, pose.hat.y - 0.8 * explorerTall, pose.hat.z);
      hat.scale.setScalar(explorerTall);
      hat.rotation.y = Math.min(since - 7.7, 0.8) * 7;
    } else {
      onHead.add(hat);
      hat.position.set(0, 0, 0);
      hat.scale.setScalar(1);
      hat.rotation.y = 0;
    }
    (pose.hasTorc ? inHand : onStand).add(torc);
    torc.position.set(0, 0, 0);
    stone.position.y = onStand.position.y - 0.72;
    const sunk = isOver ? 0 : sinkAt(now);
    stand.position.y = plinth.y - sunk;
    glint.mesh.visible = !pose.hasTorc;
    glint.power.value = Math.max(0, Math.sin(seconds * 0.9)) ** 24 * 1.1;
    const { at, rolled, turn } = boulderAt(isOver ? 0 : now);
    rolls.position.set(at.x, at.y, at.z);
    rolls.rotation.y = turn;
    boulder.rotation.x = rolled;
    for (const [index, spot, size] of [
      [0, { x: pose.x, y: pose.y, z: pose.z }, isGone ? 0.001 : 0.9],
      [1, { ...at, y: at.y - boulderRadius }, 1.1],
    ] as const) {
      place.position.set(spot.x, spot.y + 0.01, spot.z);
      place.scale.setScalar(size);
      place.updateMatrix();
      shades.setMatrixAt(index, place.matrix);
    }
    shades.instanceMatrix.needsUpdate = true;
  }

  const objects = [him, stand, rolls, shades];
  show(0);
  const middle = (): Point3 => {
    him.getWorldPosition(world);
    return { x: world.x, y: world.y + 0.6, z: world.z };
  };
  function begin(): void {
    onTouch(0);
    if (isStill || (!isOver && since < chaseTakes)) return;
    // The stone is still where it stopped, and somebody is looking: it goes back in a cloud of dust
    if (!isOver) onDust(rolls.position, 0.5);
    isOver = false;
    since = 0;
    onScene();
  }
  return {
    objects,
    toys: [
      roundToy(() => ({ x: plinth.x, y: plinth.y + 0.8, z: plinth.z }), 0.6, begin),
      roundToy(middle, 0.6, begin),
    ],
    onFoot: () => (!isOver && isOnTheRoad(since) ? [him.position] : []),
    paint() {
      // It takes the light of the map
    },
    move(elapsed, seconds) {
      if (!isOver) {
        const before = since;
        since += elapsed;
        for (const [at, strength] of blows) {
          if (before >= at || since < at) continue;
          const { at: spot } = boulderAt(at);
          const ground = { ...spot, y: spot.y - boulderRadius };
          onSound('stone', ground, strength);
          onDust(ground, strength * 0.7);
        }
        grumbles -= elapsed;
        if (isRolling(since) && grumbles < 0) {
          grumbles = 0.3;
          onSound('stone', boulderAt(since).at, 0.16);
        }
        // Everything goes back to its place when nobody looks
        const isAlone = since > chaseTakes + 3 && !isSeen({ ...plinth }) && !isSeen(rolls.position);
        if (isAlone || since > chaseTakes + patience) {
          if (!isAlone) onDust(rolls.position, 0.5);
          isOver = true;
        }
      }
      show(seconds);
    },
  };
}
