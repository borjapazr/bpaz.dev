import { DoubleSide, Group, Mesh, MeshLambertMaterial } from 'three';

import { fighterAt, fighterTall, kickAt, kickTakes, post } from '../../domain/life/crane.ts';
import { extendMaterial } from '../materials/extend-material.ts';
import { streetLight } from '../materials/street-light.ts';
import { createFigure } from './figure.ts';
import { shapeOf } from './moving.ts';
import { roundToy } from './toys.ts';
import type { Wink, WinkOptions } from './wink.ts';

/** On one leg, on a post, in front of the sea. If somebody bothers him, he changes legs very fast. */
export function createFighter(
  file: Group,
  { isStill, onTouch, onScene, onSound }: WinkOptions,
): Wink {
  const skin = new MeshLambertMaterial({ vertexColors: true, side: DoubleSide });
  extendMaterial(skin, [streetLight]);
  const stand = new Mesh(shapeOf(file, 'move_post'), skin);
  file.getObjectByName('move_post')?.removeFromParent();
  file.traverse((one) => {
    if (one instanceof Mesh) one.material = skin;
  });
  const figure = createFigure(file);
  for (const side of ['left', 'right'] as const) {
    const fingers = file.getObjectByName(`move_fingers-${side}`);
    if (fingers) figure.hands[side].attach(fingers);
  }
  const whole = new Group();
  whole.position.set(post.x, post.y, post.z);
  whole.rotation.y = post.turn;
  const him = new Group();
  him.scale.setScalar(fighterTall);
  him.add(file);
  // He stands on his right leg, and the post is under it
  stand.position.x = -0.057 * fighterTall;
  whole.add(him, stand);
  whole.traverse((one) => {
    one.castShadow = true;
  });
  let since = Infinity;
  let wins = 0;

  function show(seconds: number): void {
    const { pose, up, sways } = fighterAt(since, seconds);
    him.position.y = up;
    him.rotation.z = sways;
    figure.take(pose, 0, 0);
    figure.head.rotation.x = -pose.pitch;
  }
  show(0);
  return {
    objects: [whole],
    toys: [
      roundToy(
        () => ({ x: post.x, y: post.y + 0.6, z: post.z }),
        0.7,
        () => {
          onTouch(wins++);
          if (isStill || since < kickTakes) return;
          since = 0;
          onScene();
        },
      ),
    ],
    paint() {
      // He takes the light of the map
    },
    move(elapsed, seconds) {
      const before = since;
      since += elapsed;
      if (before < kickAt && since >= kickAt) onSound('kick', post, 0.7);
      show(seconds);
    },
  };
}
