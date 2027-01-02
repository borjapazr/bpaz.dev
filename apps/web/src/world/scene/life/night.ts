import type { SecretId } from '@bpaz/contracts';
import {
  CanvasTexture,
  Color,
  DoubleSide,
  type Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  type Object3D,
  PlaneGeometry,
  Vector3,
} from 'three';

import type { Point3 } from '../../domain/camera.ts';
import {
  hidingPlaces,
  lights,
  lightsAt,
  meadow,
  type NightGuestId,
  nightPlaces,
  type NightSky,
  nightTakes,
  riderAt,
  saucerAt,
  saucerSounds,
  whoMayCome,
} from '../../domain/life/night.ts';
import { portraitOf } from '../../domain/life/portrait.ts';
import { add } from '../../domain/vector.ts';
import { roams } from '../camera/lookout.ts';
import { extendMaterial } from '../materials/extend-material.ts';
import { streetLight } from '../materials/street-light.ts';
import type { Mood } from '../sky/moods.ts';
import { cowNamed } from './herd.ts';
import { type Moving, shapeOf } from './moving.ts';
import { createSaucer, glowMaterial } from './saucer.ts';
import { roundToy, type Toy, toyWhile } from './toys.ts';
import { createTrasno } from './trasno.ts';

/** Seconds until the first one comes, and between one and the next. */
const patience = { first: 14, least: 30, most: 70, called: 1.5, again: 4 } as const;
/** The corner where the trasno waits for who comes to see him: `secretViews` looks there. */
const cornerWhenCalled = 3;
/** How far the moon is drawn from whoever looks at it, and how big it is there. */
const moonAway = 700;
const moonRadius = 0.021 * moonAway;

interface Options {
  /** For who asks for less movement. */
  readonly isStill: boolean;
  readonly eye: () => Vector3;
  /** Whether a point is on the screen, with nothing of the page over it. */
  readonly isSeen: (at: Point3) => boolean;
  readonly heightAt: (x: number, z: number) => number;
  readonly onFound: (who: SecretId, saying: number) => void;
  /** Somebody comes, and it can be seen: with the moon there is no time to press anything. */
  readonly onCome: (who: NightGuestId, isSeen: boolean) => void;
  readonly onSound: (what: 'saucer' | 'beam', at: Point3) => void;
  /** The saucer is on its way. */
  readonly onBegin: () => void;
}

export interface Night extends Moving {
  readonly toys: readonly Toy[];
  /** Somebody has come only to see this one. Null when they have gone. */
  summon(who: NightGuestId | 'trasno' | null): void;
}

/** Somebody on a bike, with a basket and a hood, drawn against the light. */
function drawRider(): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const pen = canvas.getContext('2d');
  if (pen) {
    pen.strokeStyle = '#0a0d18';
    pen.fillStyle = '#0a0d18';
    pen.lineCap = 'round';
    const line = (width: number, ...points: readonly (readonly [number, number])[]) => {
      pen.lineWidth = width;
      pen.beginPath();
      for (const [x, y] of points) pen.lineTo(x, y);
      pen.stroke();
    };
    const disc = (x: number, y: number, radius: number) => {
      pen.beginPath();
      pen.arc(x, y, radius, 0, Math.PI * 2);
    };
    // Two wheels and the frame
    pen.lineWidth = 7;
    for (const x of [74, 176]) {
      disc(x, 186, 33);
      pen.stroke();
    }
    line(6, [74, 186], [118, 186], [98, 132], [158, 128], [118, 186]);
    line(6, [98, 132], [74, 186]);
    line(6, [176, 186], [154, 112], [172, 102]);
    // Whoever rides it: back, arms, legs and a hood
    line(17, [98, 122], [112, 70]);
    line(10, [112, 82], [162, 104]);
    line(10, [100, 124], [132, 142], [120, 182]);
    disc(119, 48, 17);
    pen.fill();
    pen.beginPath();
    pen.moveTo(98, 52);
    pen.quadraticCurveTo(100, 24, 126, 28);
    pen.lineTo(120, 44);
    pen.lineTo(106, 68);
    pen.fill();
    // The basket, and what looks out of it
    pen.fillRect(166, 86, 42, 30);
    pen.beginPath();
    pen.ellipse(188, 78, 14, 12, 0, 0, Math.PI * 2);
    pen.fill();
  }
  return new CanvasTexture(canvas);
}

/**
 * What only happens at night, and not every night: a saucer that takes a cow and brings it back, a
 * bike that crosses the moon, seven lights on the footbridge and a goblin that changes places when
 * nobody looks.
 */
export function createNight(
  parts: Group,
  cows: Group,
  { isStill, eye, isSeen, heightAt, onFound, onCome, onSound, onBegin }: Options,
): Night {
  const skin = new MeshLambertMaterial({ vertexColors: true, side: DoubleSide });
  extendMaterial(skin, [streetLight]);
  const visitor = createSaucer();
  const { saucer, pool } = visitor;
  const place = new Matrix4();
  const size = new Vector3();
  const cow = new Mesh(shapeOf(cows, cowNamed('blonde')), skin);
  cow.position.set(meadow.x, meadow.y, meadow.z);
  cow.rotation.y = 0.8;

  const rider = new Mesh(
    new PlaneGeometry(1, 1),
    new MeshBasicMaterial({ map: drawRider(), transparent: true, depthWrite: false, fog: false }),
  );
  rider.scale.setScalar(moonRadius * 1.15);
  rider.renderOrder = 4;

  const lanterns = new InstancedMesh(shapeOf(parts, 'move_lantern'), skin, lights.count);
  const flames = new InstancedMesh(
    new PlaneGeometry(1.7, 1.7),
    glowMaterial(new Color('#ffc46a')),
    lights.count,
  );
  for (const one of [lanterns, flames]) roams(one);

  const goblin = createTrasno(parts);
  const trasno = goblin.group;

  const guests: Readonly<Record<NightGuestId, readonly Object3D[]>> = {
    saucer: [saucer, pool],
    moon: [rider],
    lights: [lanterns, flames],
  };
  const everybody = Object.values(guests).flat();
  for (const one of [...everybody, trasno]) one.visible = false;

  let sky: Mood | null = null;
  let here: NightGuestId | null = null;
  let called: NightGuestId | null = null;
  let last: NightGuestId | null = null;
  let since = 0;
  let waiting: number = patience.first;
  let hiding = 0;
  let sinceHidden = 0;
  let wasSeen = false;
  let wasHeard = false;

  const dark: NightSky = { night: 0, cloud: 1, rain: 0 };
  const moonNow = (): Point3 => {
    const { moon } = sky ?? {};
    return moon ? add(eye(), moon, moonAway) : eye();
  };

  function choose(): void {
    if (called) {
      here = called;
      since = 0;
      wasSeen = false;
      wasHeard = false;
      for (const one of guests[here]) one.visible = true;
      return;
    }
    const free = whoMayCome(sky ?? dark).filter(
      // What crosses the moon is only for who is looking at it
      (who) => who !== last && (who === 'moon' ? isSeen(moonNow()) : true),
    );
    const seen = free.filter((who) => who === 'moon' || isSeen(nightPlaces[who]));
    const candidates = seen.length > 0 ? seen : free;
    here = candidates[Math.floor(Math.random() * candidates.length)] ?? null;
    since = 0;
    wasSeen = false;
    wasHeard = false;
    if (!here) {
      last = null;
      waiting = patience.first;
      return;
    }
    for (const one of guests[here]) one.visible = true;
    if (here === 'saucer') onBegin();
    onCome(here, false);
  }

  function leave(): void {
    if (!here) return;
    for (const one of guests[here]) one.visible = false;
    if (here === 'moon' && wasSeen) onFound('moon', 0);
    last = here;
    here = null;
    cow.visible = true;
    cow.position.y = meadow.y;
    waiting = called
      ? patience.again
      : patience.least + Math.random() * (patience.most - patience.least);
  }

  function showSaucer(seconds: number): void {
    const pose = saucerAt(since);
    if (!pose) return;
    visitor.show(add(meadow, pose.at), pose.beam, meadow.y, seconds);
    cow.visible = pose.cow !== null;
    cow.position.y = meadow.y + (pose.cow ?? 0);
    cow.rotation.set(0, 0.8 + (pose.cow ?? 0) * 0.55, (pose.cow ?? 0) * 0.04);
  }

  function showRider(): void {
    const pose = riderAt(since);
    const { moon } = sky ?? {};
    if (!pose || !moon) return;
    const centre = moonNow();
    const flat = Math.hypot(moon.x, moon.z) || 1;
    // To the right of whoever looks at the moon
    const [east, south] = [-moon.z / flat, moon.x / flat];
    const far = pose.across * moonRadius;
    rider.position.set(
      centre.x + east * far,
      centre.y + pose.up * moonRadius,
      centre.z + south * far,
    );
    rider.lookAt(eye());
    rider.rotateZ(pose.lean);
    if (isStill || wasSeen || Math.abs(pose.across) > 1.6 || !isSeen(centre)) return;
    // Its music begins as it comes in, and it is seen when it has been in front of the moon
    if (!wasHeard) onCome('moon', true);
    wasHeard = true;
    wasSeen = Math.abs(pose.across) < 1;
  }

  function showLights(seconds: number): void {
    for (const [index, light] of lightsAt(since).entries()) {
      const shine = light?.shine ?? 0;
      const { x, y, z, turn } = light ?? { x: 0, y: -50, z: 0, turn: 0 };
      const sways = y + Math.sin(seconds * 1.4 + index) * 0.03;
      place.makeRotationY(turn).scale(size.setScalar(Math.max(0.001, shine) * 1.15));
      lanterns.setMatrixAt(index, place.setPosition(x, sways + 0.05, z));
      const flicker = 1 + Math.sin(seconds * 9 + index * 2.4) * 0.07;
      place.makeScale(shine * flicker, shine * flicker, 1);
      flames.setMatrixAt(index, place.setPosition(x, sways + 0.9, z));
    }
    for (const one of [lanterns, flames]) one.instanceMatrix.needsUpdate = true;
  }
  function hide(elapsed: number, seconds: number): void {
    const isNight = (sky?.night ?? 0) > 0.6;
    trasno.visible = isNight;
    if (!isNight) return;
    sinceHidden += elapsed;
    const [x, z] = hidingPlaces[hiding] ?? hidingPlaces[0];
    const ground = heightAt(x, z);
    trasno.position.set(x, ground, z);
    const { x: east, z: south } = eye();
    trasno.rotation.y = Math.atan2(east - x, south - z);
    goblin.live(seconds);
    if (sinceHidden < 12 || isSeen({ x, y: ground + 0.5, z })) return;
    sinceHidden = 0;
    hiding =
      (hiding + 1 + Math.floor(Math.random() * (hidingPlaces.length - 1))) % hidingPlaces.length;
  }

  function show(seconds: number): void {
    if (here === 'saucer') showSaucer(seconds);
    else if (here === 'moon') showRider();
    else if (here === 'lights') showLights(seconds);
  }

  /** Nothing moves: who has been called is there once it is dark, as in a photograph, and the goblin is in his corner. */
  function hold(): void {
    hide(0, 0);
    const isDark = (sky?.night ?? 0) > 0.75;
    if (here && (here !== called || !isDark)) leave();
    if (!called || !isDark) return;
    if (!here) choose();
    since = portraitOf(called);
    show(0);
  }

  const toyOf = (who: NightGuestId, centre: () => Point3, radius: number, saying = () => 0) =>
    toyWhile(
      () => here === who,
      roundToy(centre, radius, () => {
        onFound(who, saying());
      }),
    );
  /** On its way back with the cow it has something else to say. */
  const isBack = () => (since > nightTakes.saucer / 2 ? 1 : 0);
  /** From the ship to the grass there is only light. It is the biggest thing that is seen, and where a finger goes. */
  const isLit = () => (saucerAt(since)?.beam ?? 0) > 0.3;
  const middleOfTheLight = () => ({
    x: saucer.position.x,
    y: (saucer.position.y + meadow.y) / 2,
    z: saucer.position.z,
  });

  return {
    objects: [...everybody, cow, trasno],
    toys: [
      toyOf('saucer', () => saucer.position, 2, isBack),
      toyOf('saucer', () => cow.position, 1, isBack),
      toyWhile(isLit, toyOf('saucer', middleOfTheLight, 3, isBack)),
      toyOf('moon', () => rider.position, moonRadius * 0.8),
      toyOf(
        'lights',
        () => lightsAt(since).find((light) => light !== null) ?? nightPlaces.lights,
        2.2,
      ),
      toyWhile(
        () => trasno.visible,
        roundToy(
          () => trasno.position,
          0.55,
          () => {
            onFound('trasno', 0);
            // Found: he goes somewhere else as soon as nobody looks
            sinceHidden = 99;
          },
        ),
      ),
    ],
    summon(who) {
      if (who === 'trasno') {
        hiding = cornerWhenCalled;
        sinceHidden = 0;
      }
      const guest = who === 'trasno' ? null : who;
      if (guest === called) return;
      called = guest;
      if (guest === 'saucer') onBegin();
      if (!guest || here === guest) return;
      leave();
      waiting = patience.called;
    },
    paint(mood) {
      sky = mood;
      if (isStill) hold();
    },
    look() {
      if (isStill) hold();
    },
    move(elapsed, seconds) {
      hide(elapsed, seconds);
      if (!here) {
        // Who has been called waits for the night too: it falls while the camera is on its way
        if (!called || (sky?.night ?? 0) > 0.75) waiting -= elapsed;
        if (waiting < 0) choose();
        return;
      }
      const before = since;
      since += elapsed;
      if (here === 'saucer') {
        for (const { at, what } of saucerSounds) {
          if (before < at && since >= at) onSound(what, saucer.position);
        }
      }
      // With the first light of the day everybody goes home
      if (since > nightTakes[here] || (sky?.night ?? 0) < 0.4) leave();
      else show(seconds);
    },
  };
}
