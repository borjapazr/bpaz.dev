import {
  DoubleSide,
  Group,
  InstancedMesh,
  Mesh,
  MeshLambertMaterial,
  Object3D,
  PlaneGeometry,
} from 'three';

import { turnTowards } from '../../domain/camera.ts';
import {
  dinosetoAt,
  dinosetoPlace as place,
  dinosetoTakes,
  growlsAt,
  roarsAt,
  thumps,
} from '../../domain/life/dinoseto.ts';
import { roams, staysWithin } from '../camera/lookout.ts';
import { type Extension, extendMaterial } from '../materials/extend-material.ts';
import { streetLight } from '../materials/street-light.ts';
import { shapeOf } from './moving.ts';
import { roundToy } from './toys.ts';
import type { Wink, WinkOptions } from './wink.ts';

const leaves = 60;
/** The most that a neck of box turns. */
const mostTurn = 1.05;

/**
 * It is a hedge: it bends all together, a bit more the farther from its feet. `pose` is how much its
 * neck turns, how much it goes up, how much it trembles and where its tail is.
 */
function bendingBox(pose: { value: readonly [number, number, number, number] }): Extension {
  return {
    name: 'bending-box',
    uniforms: { pose },
    vertexHead: 'uniform vec4 pose;',
    vertexBody: `{
      float neck = smoothstep(1.35, 2.15, position.y) * smoothstep(0.0, 0.5, position.z);
      float behind = (1.0 - smoothstep(-1.9, -0.55, position.z));
      float c = cos(pose.x * neck); float s = sin(pose.x * neck);
      vec3 from = vec3(position.x, position.y, position.z - 0.35);
      transformed = vec3(from.x * c + from.z * s, position.y, 0.35 + from.z * c - from.x * s);
      transformed.y += pose.y * neck * 0.16;
      transformed.z -= pose.y * neck * 0.12;
      transformed.x += pose.w * behind * 0.3;
      transformed += sin(position.zxy * 23.0 + pose.z * 90.0) * 0.012 * pose.z;
    }`,
  };
}

/** The dinosaur of box of Vigo. It has always been a bug: today somebody has found how to reproduce it. */
export function createDinoseto(
  file: Group,
  { isStill, eye, onTouch, onScene, onSound, onDust }: WinkOptions,
): Wink {
  const pose: { value: [number, number, number, number] } = { value: [0, 0, 0, 0] };
  const box = new MeshLambertMaterial({ vertexColors: true });
  extendMaterial(box, [bendingBox(pose), streetLight]);
  const skin = new MeshLambertMaterial({ vertexColors: true });
  extendMaterial(skin, [streetLight]);
  const whole = new Group();
  whole.position.set(place.x, place.y, place.z);
  whole.rotation.y = place.turn;
  whole.scale.setScalar(place.size);
  const body = new Mesh(shapeOf(file, 'move_dinoseto'), box);
  // It bows and gets up: farther than its own points
  staysWithin(body, { x: 0, y: 1.2, z: 0.4 }, 3.4);
  /** The head turns with the neck, round the same axis, and tips from its nape. */
  const neck = new Group();
  neck.position.set(0, 0, 0.35);
  const nape = new Group();
  nape.position.set(0, 2.12, 0.35);
  neck.add(nape);
  const head = new Mesh(shapeOf(file, 'move_dinoseto-head'), skin);
  const jaw = new Mesh(shapeOf(file, 'move_dinoseto-jaw'), skin);
  const hinge = new Group();
  for (const one of [head, jaw]) one.position.set(0, -2.12, -0.7);
  hinge.add(jaw);
  nape.add(head, hinge);
  whole.add(body, neck);
  whole.traverse((one) => {
    one.castShadow = true;
    one.receiveShadow = true;
  });

  const falling = new InstancedMesh(
    new PlaneGeometry(0.07, 0.045),
    new MeshLambertMaterial({ color: '#7fb04e', side: DoubleSide }),
    leaves,
  );
  roams(falling);
  falling.visible = false;
  const leaf = new Object3D();

  /** Long ago, but not for ever: with an infinite angle nothing is drawn. */
  let since = 999;
  let turned = 0;

  function show(): void {
    const now = dinosetoAt(since);
    pose.value[0] = turned;
    pose.value[1] = now.rears;
    pose.value[2] = now.trembles;
    pose.value[3] = now.tail;
    neck.rotation.y = turned;
    neck.position.y = now.rears * 0.16;
    neck.position.z = 0.35 - now.rears * 0.12;
    nape.rotation.x = -now.rears * 0.42;
    nape.rotation.z = Math.sin(since * 41) * 0.018 * now.trembles;
    hinge.rotation.x = now.jaw * 0.52;
  }

  function fall(): void {
    const time = since - roarsAt;
    falling.visible = time > 0 && time < 5;
    if (!falling.visible) return;
    for (let index = 0; index < leaves; index++) {
      const own = time - (index % 12) * 0.14;
      const angle = index * 2.399;
      const far = 0.5 + ((index * 13) % 10) / 9;
      const top = 1.1 + ((index * 7) % 13) / 9;
      const height = top - Math.max(0, own) * (0.55 + (index % 4) * 0.09);
      const isThere = own > 0 && height > 0.02;
      leaf.position.set(
        place.x + Math.cos(angle) * far * (0.6 + own * 0.16) + Math.sin(own * 3 + index) * 0.09,
        place.y + Math.max(0, height),
        place.z + Math.sin(angle) * far * (0.6 + own * 0.16),
      );
      leaf.rotation.set(own * 4 + index, own * 2.3, index);
      leaf.scale.setScalar(isThere ? 1 : 0.001);
      leaf.updateMatrix();
      falling.setMatrixAt(index, leaf.matrix);
    }
    falling.instanceMatrix.needsUpdate = true;
  }
  show();

  return {
    objects: [whole, falling],
    toys: [
      roundToy(
        () => ({ x: place.x, y: place.y + 1.4, z: place.z }),
        1.15,
        () => {
          onTouch(since < dinosetoTakes + 30 ? 1 : 0);
          if (isStill || since < dinosetoTakes) return;
          since = 0;
          onScene();
        },
      ),
    ],
    paint() {
      // It takes the light of the map
    },
    move(elapsed) {
      if (since > dinosetoTakes + 30) return;
      const before = since;
      since += elapsed;
      const { x, z } = eye();
      const wish = turnTowards(place.turn, Math.atan2(x - place.x, z - place.z));
      const wanted = Math.max(-mostTurn, Math.min(mostTurn, wish)) * dinosetoAt(since).attention;
      turned += (wanted - turned) * (1 - Math.exp(-elapsed * 4));
      for (const thump of thumps) {
        if (before > thump || since <= thump) continue;
        onSound('step', place, 0.5 + thump * 0.3);
        onDust({ x: place.x, y: place.y, z: place.z }, 0.2 + thump * 0.15);
      }
      if (before <= growlsAt && since > growlsAt) {
        onSound('roar', { ...place, y: place.y + 2 }, 1);
      }
      show();
      fall();
    },
  };
}
