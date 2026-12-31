import {
  BufferGeometry,
  Color,
  DodecahedronGeometry,
  DoubleSide,
  Float32BufferAttribute,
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
  batAt,
  batsCount,
  beats,
  doubloon,
  facesLamp,
  firesAt,
  galleonShot,
  galleonTakes,
  gunHeight,
  guns,
  isSeaFree,
  lines,
  onBoard,
  openAt,
  sailsAt,
  shotsBetween,
  splashesBetween,
  stoneAt,
  stonesCount,
} from '../../domain/life/galleon.ts';
import { roams } from '../camera/lookout.ts';
import { shapeOf } from './moving.ts';
import { glowMaterial } from './saucer.ts';
import { createSmoke } from './smoke.ts';
import { roundToy } from './toys.ts';
import { createFoam, createWake } from './water.ts';
import type { Wink, WinkOptions } from './wink.ts';

/** Where each sail hangs from, as `art/pieces/galleon.py` puts its yards. In the order in which they open. */
const yards = [
  ['fore', 1.23, 1.54],
  ['main', -0.07, 1.6],
  ['main-top', -0.07, 2.52],
  ['fore-top', 1.23, 2.26],
  ['jib', 1.18, 2.6],
  ['mizzen', -1.42, 2.17],
] as const;
/** These two have no yard to be rolled under: they go up from nothing. */
const hoisted: ReadonlySet<string> = new Set(['jib', 'mizzen']);
const flagAt = { x: -0.14, y: 2.92 } as const;
/** Lights that everybody can see from outside: the one of its stern, and what there is inside of the cave. */
const lantern = { x: -2.38, y: 1.97, z: 0 } as const;
const inTheDark = { x: -30.2, y: 1.7, z: 26.1 } as const;
const white = new Color('#ffffff');
const other = ([x, y, z]: readonly [number, number, number]) => [x, y, -z] as const;
/** Two wings of a metre, up: whoever moves them turns them over. It flies to the east. */
function wings(): BufferGeometry {
  const [nose, tail] = [
    [0.3, 0, 0],
    [-0.3, 0, 0],
  ] as const;
  const [tip, back] = [
    [0.12, 0.55, 1],
    [-0.35, 0.3, 0.62],
  ] as const;
  const faces = [
    [nose, tail, other(tip)],
    [nose, tip, tail],
    [tail, other(back), other(tip)],
    [tail, tip, back],
  ];
  return new BufferGeometry().setAttribute(
    'position',
    new Float32BufferAttribute(faces.flat(2), 3),
  );
}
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
  // Its planks are flat, and where each one looks does not travel: `faceted` in `optimise.ts`
  const skin = new MeshLambertMaterial({ vertexColors: true, side: DoubleSide, flatShading: true });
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
  ship.add(
    new Mesh(shapeOf(file, 'move_galleon'), skin),
    new Mesh(shapeOf(file, 'move_gold'), gold),
    new Mesh(shapeOf(file, 'move_glow'), new MeshBasicMaterial({ vertexColors: true })),
  );
  const flag = new Mesh(shapeOf(file, 'move_flag'), skin);
  flag.position.set(flagAt.x, flagAt.y, 0);
  ship.add(flag);
  const sails = yards.map(([name, x, y]) => {
    const sail = new Mesh(shapeOf(file, `move_sail-${name}`), skin);
    sail.position.set(x, y, 0);
    ship.add(sail);
    return { sail, isHoisted: hoisted.has(name) };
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

  const smoke = createSmoke(44);
  const bats = new InstancedMesh(
    wings(),
    new MeshBasicMaterial({ color: '#1c1520', side: DoubleSide }),
    batsCount,
  );

  /**
   * Lights that look at whoever looks at them: the coin, the lantern, the bottom of the cave, and the fire of each gun
   * at both sides.
   */
  const lights = new InstancedMesh(
    new PlaneGeometry(2, 2),
    glowMaterial(new Color('#ffb650')),
    3 + guns.length * 2,
  );
  const loose = new InstancedMesh(
    new DodecahedronGeometry(1),
    new MeshLambertMaterial({ color: '#8d877a' }),
    stonesCount,
  );
  for (const one of [lights, loose, bats]) roams(one);
  lights.renderOrder = 5;

  const place = new Matrix4();
  const big = new Vector3();
  let since = Infinity;
  let isWaiting = false;
  let said = 0;
  let trips = 0;
  /** Seconds until the next bit of mist. */
  let mist = 0;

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
    const inside = isOut ? shown * Math.max(0, 1 - (since - beats.comesOut) / 4) : 0;
    const dark = Math.min(1, inside) * (3.1 + Math.sin(seconds * 7) * 0.2);
    place.makeScale(dark, dark, 1);
    lights.setMatrixAt(2, place.setPosition(inTheDark.x, inTheDark.y, inTheDark.z));
    for (const [gun, ahead] of guns.entries()) {
      const age = isOut ? since - firesAt(gun) : -1;
      const fire = age < 0 || age > 0.35 ? 0.0001 : 1.5 * (1 - age / 0.35);
      for (const [number, way] of [1, -1].entries()) {
        const spot = onBoard(sailsAt(isOut ? since : 0), ahead, gunHeight, way * 0.86);
        place.makeScale(fire, fire, 1);
        lights.setMatrixAt(3 + gun * 2 + number, place.setPosition(spot.x, spot.y, spot.z));
      }
    }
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
    bats.visible = isOut && since > beats.trembles && since < beats.alongside;
    loose.visible = isOut && since > beats.trembles && since < beats.alongside;
    if (!isOut) return;
    const now = sailsAt(since);
    ship.position.set(now.x, now.y, now.z);
    ship.rotation.set(now.roll, now.turn, now.pitch);
    water.position.set(now.x, 0, now.z);
    water.rotation.y = now.turn;
    strength.value = now.shown * Math.max(0, 1 - Math.max(0, since - beats.comesOut - 2) / 3);
    flag.rotation.y = Math.sin(seconds * 2.3) * 0.2;
    flag.scale.x = 0.93 + Math.sin(seconds * 3.7) * 0.07;
    for (const [index, { sail, isHoisted }] of sails.entries()) {
      const open = openAt(since, index);
      sail.visible = !isHoisted || open > 0.02;
      if (isHoisted) {
        sail.scale.set(open, open, open * (1 + Math.sin(seconds * 1.7 + index) * 0.12));
        continue;
      }
      // Rolled up under its yard, and then the wind comes in. It never stops moving a little
      const breathes = 1 + Math.sin(seconds * 1.9 + index * 1.7) * 0.09;
      sail.scale.set(0.3 + open * 0.7 * breathes, 0.09 + open * 0.91, 1);
    }
    if (!loose.visible) return;
    for (let index = 0; index < batsCount; index++) {
      const bat = batAt(since, index);
      const {
        x,
        y,
        z,
        turn,
        wings: flap,
        size,
      } = bat ?? { x: 0, y: -50, z: 0, turn: 0, wings: 0, size: 0.001 };
      place.makeRotationY(turn).scale(big.set(size, size * flap, size));
      bats.setMatrixAt(index, place.setPosition(x, y, z));
    }
    bats.instanceMatrix.needsUpdate = true;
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
    mist = 0;
    isWaiting = false;
    onFilm({
      shot: (screen) => galleonShot(since, screen),
      sky: { moment: 'sunset', weather: 'clear' },
      score: 'galleon',
    });
  }

  /** What the cave breathes out, what the bow takes with it, and what the guns leave behind. */
  function breathe(elapsed: number, before: number): void {
    mist -= elapsed;
    const now = sailsAt(since);
    if (mist < 0 && since > beats.trembles - 0.6 && since < beats.opensSails) {
      mist = 0.17;
      const aside = Math.sin(since * 13.7);
      smoke.puff(
        { x: -33.2, y: 0.3 + Math.abs(aside) * 0.25, z: 27 + aside * 1.1 },
        { x: -1.5, y: 0.05, z: 0.42 + aside * 0.5 },
        1.25,
        5,
      );
    } else if (mist < 0 && since >= beats.opensSails && since < beats.alongside) {
      // Its bow falls on the first wave of the sea
      mist = 0.1;
      const way = Math.sin(since * 31) > 0 ? 1 : -1;
      const bow = onBoard(now, 1.9, 0.12, way * 0.3);
      const out = onBoard(now, 2.4, 0.9, way * 1.5);
      smoke.puff(bow, { x: out.x - bow.x, y: 0.9, z: out.z - bow.z }, 0.42, 1.1);
    }
    for (const gun of shotsBetween(before, since)) {
      const ahead = guns[gun] ?? 0;
      for (const way of [1, -1]) {
        const mouth = onBoard(now, ahead, gunHeight, way * 0.9);
        const out = onBoard(now, ahead + 0.6, gunHeight, way * 3.6);
        const goes = { x: out.x - mouth.x, y: 0.5, z: out.z - mouth.z };
        smoke.puff(mouth, goes, 1.5, 6);
        smoke.puff(mouth, { x: goes.x * 0.5, y: 0.9, z: goes.z * 0.5 }, 1.1, 5);
      }
      onSound('firework', { x: now.x, y: 1, z: now.z }, 0.95);
    }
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
    objects: [coin, perch, ship, water, froth, lights, loose, bats, smoke.mesh],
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
    paint({ night, seaFoam, haze }) {
      foam.value.copy(seaFoam);
      smoke.colour.value.copy(haze).lerp(white, 0.35);
      gold.emissiveIntensity = 0.5 + night * 0.6;
    },
    move(elapsed, seconds) {
      // It has waited for three hundred years: it can wait for a boat to go by
      if (isWaiting && isSeaFree(boatsIn)) begin();
      const before = since;
      since += elapsed;
      if (since < galleonTakes) {
        hear(before);
        breathe(elapsed, before);
      }
      smoke.move(elapsed);
      const line = lines[said];
      if (since < galleonTakes && line !== undefined && since > line) {
        onTouch(said);
        said += 1;
      }
      show(seconds);
    },
  };
}
