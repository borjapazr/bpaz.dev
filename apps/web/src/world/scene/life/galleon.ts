import {
  Color,
  DodecahedronGeometry,
  DoubleSide,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  PlaneGeometry,
  SphereGeometry,
  Vector3,
} from 'three';

import {
  beats,
  doubloon,
  facesLamp,
  galleonShot,
  galleonTakes,
  isSeaFree,
  lines,
  openAt,
  sailsAt,
  splashesBetween,
  stoneAt,
  stonesCount,
} from '../../domain/life/galleon.ts';
import { roundToy } from '../toys.ts';
import { shapeOf } from './moving.ts';
import { glowMaterial } from './saucer.ts';
import { createFoam, createWake } from './water.ts';
import type { Wink, WinkOptions } from './wink.ts';

/** Where each sail hangs from, as `art/pieces/galleon.py` puts its yards. In the order in which they open. */
const yards = [
  ['fore', 1.23, 1.52],
  ['main', -0.07, 1.58],
  ['main-top', -0.07, 2.5],
  ['fore-top', 1.23, 2.24],
  ['mizzen', -1.25, 2.3],
] as const;
/** Lights that everybody can see from outside: the one of its stern, and what there is inside of the cave. */
const lantern = { x: -2.36, y: 1.8, z: 0.26 } as const;
const inTheDark = { x: -30.2, y: 1.7, z: 26.1 } as const;
/** How often the coin asks to be looked at, in seconds. */
const glintEvery = 5.2;

/**
 * Several galleons went down in Rande with their gold in 1702. One of them hid, and it has been waiting since then
 * in the cave of As Furnas for somebody to look through the coin.
 */
export function createGalleon(
  file: Group,
  { isStill, onTouch, onSound, onBegin, onDust, onFilm, boatsIn }: WinkOptions,
): Wink {
  const skin = new MeshLambertMaterial({ vertexColors: true, side: DoubleSide });
  const gold = new MeshLambertMaterial({
    vertexColors: true,
    emissive: '#5a3200',
    flatShading: true,
  });
  const coin = new Mesh(shapeOf(file, 'move_doubloon'), gold);
  coin.position.set(doubloon.x, doubloon.y, doubloon.z);
  coin.rotation.y = facesLamp;
  const perch = new Mesh(shapeOf(file, 'move_perch'), skin);
  // On its own rock: from behind, the moss would be in front of its holes
  perch.position.set(doubloon.x, doubloon.y - 0.72, doubloon.z);
  perch.scale.set(1.2, 2.3, 1.2);
  perch.rotation.y = facesLamp;

  const ship = new Group();
  ship.name = 'galleon';
  ship.rotation.order = 'YXZ';
  ship.add(new Mesh(shapeOf(file, 'move_galleon'), skin));
  const sails = yards.map(([name, x, y]) => {
    const sail = new Mesh(shapeOf(file, `move_sail-${name}`), skin);
    sail.position.set(x, y, 0);
    ship.add(sail);
    return sail;
  });
  const bulb = new Mesh(
    new SphereGeometry(0.05, 8, 6),
    new MeshBasicMaterial({ color: '#ffc46a' }),
  );
  bulb.position.set(lantern.x, lantern.y, lantern.z);
  ship.add(bulb);

  const clock = { value: 0 };
  const foam = { value: new Color('#eef8f6') };
  const strength = { value: 0 };
  const wake = createWake(9, foam, clock);
  const water = new Group();
  water.add(wake);
  const froth = createFoam(3.4, { foam, seconds: clock, strength });
  froth.position.set(-34.6, 0.12, 27.3);

  /** Three lights that look at whoever looks at them: the coin, the lantern and the bottom of the cave. */
  const lights = new InstancedMesh(new PlaneGeometry(2, 2), glowMaterial(new Color('#ffb650')), 3);
  const loose = new InstancedMesh(
    new DodecahedronGeometry(1),
    new MeshLambertMaterial({ color: '#8d877a' }),
    stonesCount,
  );
  for (const one of [lights, loose]) one.frustumCulled = false;
  lights.renderOrder = 5;

  const place = new Matrix4();
  const big = new Vector3();
  let since = Infinity;
  let isWaiting = false;
  let said = 0;
  let trips = 0;

  function shine(seconds: number): void {
    const isOut = since < galleonTakes;
    const beat = (seconds % glintEvery) / glintEvery;
    // A wink of light, and nothing for a while. Pressed, it does not stop until the cave answers
    const glint = Math.max(0, Math.sin(beat * Math.PI * 9)) * Math.max(0, 1 - beat * 6);
    const called = isOut ? Math.max(0, 1 - since / beats.comesOut) : 0;
    const much = isStill ? 0.35 : 0.12 + glint * 0.9 + called * 0.8;
    place.makeScale(much, much, much);
    lights.setMatrixAt(0, place.setPosition(doubloon.x, doubloon.y + 0.2, doubloon.z));
    const { shown, x, y, z, turn } = sailsAt(isOut ? since : 0);
    const lit = isOut ? 0.55 + Math.sin(seconds * 9) * 0.03 : 0;
    place.makeScale(lit * shown, lit * shown, 1);
    lights.setMatrixAt(
      1,
      place.setPosition(
        x + Math.cos(turn) * lantern.x + Math.sin(turn) * lantern.z,
        y + lantern.y,
        z - Math.sin(turn) * lantern.x + Math.cos(turn) * lantern.z,
      ),
    );
    const inside = isOut ? shown * Math.max(0, 1 - (since - beats.comesOut) / 3) : 0;
    const dark = Math.min(1, inside) * (1.7 + Math.sin(seconds * 7) * 0.12);
    place.makeScale(dark, dark, 1);
    lights.setMatrixAt(2, place.setPosition(inTheDark.x, inTheDark.y, inTheDark.z));
    lights.instanceMatrix.needsUpdate = true;
  }

  function show(seconds: number): void {
    const isOut = since < galleonTakes;
    clock.value = seconds;
    shine(seconds);
    // Until the last moment there is only a light in there
    ship.visible = isOut && since > beats.comesOut - 0.9;
    water.visible = isOut && since > beats.comesOut + 1.6;
    froth.visible = isOut && strength.value > 0.01;
    loose.visible = isOut && since > beats.trembles && since < beats.alongside;
    if (!isOut) return;
    const now = sailsAt(since);
    ship.position.set(now.x, now.y, now.z);
    ship.rotation.set(now.roll, now.turn, now.pitch);
    water.position.set(now.x, 0, now.z);
    water.rotation.y = now.turn;
    strength.value = now.shown * Math.max(0, 1 - Math.max(0, since - beats.comesOut - 2) / 3);
    for (const [index, sail] of sails.entries()) {
      const open = openAt(since, index);
      // Rolled up under its yard, and then the wind comes in. It never stops moving a little
      const breathes = 1 + Math.sin(seconds * 1.9 + index * 1.7) * 0.09;
      sail.scale.set(0.3 + open * 0.7 * breathes, 0.09 + open * 0.91, 1);
    }
    if (!loose.visible) return;
    for (let index = 0; index < stonesCount; index++) {
      const stone = stoneAt(since, index);
      const { x, y, z, turn, size } = stone ?? { x: 0, y: -50, z: 0, turn: 0, size: 0.001 };
      place.makeRotationZ(turn).scale(big.set(size, size * 0.8, size));
      loose.setMatrixAt(index, place.setPosition(x, y, z));
    }
    loose.instanceMatrix.needsUpdate = true;
  }

  function begin(): void {
    since = 0;
    said = 0;
    isWaiting = false;
    onFilm({
      shot: (screen) => galleonShot(since, screen),
      sky: { moment: 'sunset', weather: 'clear' },
      score: 'galleon',
    });
  }

  function hear(before: number): void {
    const isNow = (at: number) => before < at && since >= at;
    const mouth = { x: -33.4, y: 1.5, z: 27 };
    if (isNow(beats.trembles - 0.2)) onSound('rumble', mouth, 1);
    for (const at of splashesBetween(before, since)) {
      onSound('splash', at, 0.45);
      onDust({ x: at.x, y: 1.4, z: at.z }, 0.5);
    }
    if (isNow(beats.opensSails - 0.4)) {
      const { x, z } = sailsAt(since);
      onSound('sails', { x, y: 2, z }, 1);
    }
  }

  show(0);
  return {
    objects: [coin, perch, ship, water, froth, lights, loose],
    toys: [
      roundToy(
        () => doubloon,
        0.7,
        () => {
          if (isStill) {
            onTouch(trips % lines.length);
            trips += 1;
          } else if (since > galleonTakes) {
            isWaiting = true;
            onBegin('rumble', 'splash', 'sails');
          }
        },
      ),
    ],
    paint({ night, seaFoam }) {
      foam.value.copy(seaFoam);
      gold.emissiveIntensity = 0.5 + night * 0.6;
    },
    move(elapsed, seconds) {
      // It has waited for three hundred years: it can wait for a boat to go by
      if (isWaiting && isSeaFree(boatsIn)) begin();
      const before = since;
      since += elapsed;
      if (since < galleonTakes) hear(before);
      const line = lines[said];
      if (since < galleonTakes && line !== undefined && since > line) {
        onTouch(said);
        said += 1;
      }
      show(seconds);
    },
  };
}
