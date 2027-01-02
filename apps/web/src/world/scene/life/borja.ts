import { borjaWalk } from '@bpaz/map-data';
import { Group, Vector3 } from 'three';

import { turnTowards } from '../../domain/camera.ts';
import { borjaPlace as spot } from '../../domain/life/brothers.ts';
import { tall } from '../../domain/life/game.ts';
import { glanceAt, handUp } from '../../domain/life/greeting.ts';
import { createWalk, type Outing } from '../../domain/life/outing.ts';
import type { Pose, Stance } from '../../domain/life/pose.ts';
import type { OnRoute } from '../../domain/life/route.ts';
import { smoothRoute } from '../../domain/life/smooth-route.ts';
import type { Mood } from '../sky/moods.ts';
import { createFigure, type Figure } from './figure.ts';
import { createShade } from './shade.ts';

const size = tall.borja;
const eyes = 0.8 * size;
/** From here on somebody has come to see him, and from there on they have gone. */
const comesNear = 24;
const goesAway = 30;
/** From this much rain he puts on his raincoat, the yellow one. */
const getsWet = 0.3;
/** Metres of two steps. */
const stride = 1.02;
/** How thick he is, lying on his back. */
const onTheGrass = 0.13;
/** On which side of him Copita goes: the one of the fountain, where there is nothing in her way. */
const besideHim = 0.62;

export interface Borja {
  readonly group: Group;
  /** Where she has to be to go with him. Null when he is in his place. */
  readonly beside: OnRoute | null;
  readonly hands: Figure['hands'];
  /** What he is doing with his brother, and where. Null when he is on his own. */
  join(stance: Stance | null): void;
  paint(mood: Mood): void;
  /** True when his shadow has to be drawn again: he has just left, or has just come back. */
  live(elapsed: number, seconds: number, eye: Vector3, canLeave: boolean): boolean;
  /** The same when nothing moves: with his brother, if somebody has come to see them, or in his place. */
  hold(): boolean;
}

const mix = (from: number, to: number, amount: number) => from + (to - from) * amount;

/**
 * Borja, in his square: he looks at whoever comes and says hello. When nobody does he goes for a walk
 * round the fountain, and when it rains he stays, in a yellow raincoat.
 */
export function createBorja(parts: Group): Borja {
  const figure = createFigure(parts);
  const { head } = figure;
  const shade = createShade(1, 0.62, 0.5);
  shade.visible = false;
  const group = new Group();
  group.name = 'borja';
  group.position.set(spot.x, spot.y, spot.z);
  group.rotation.y = spot.turn;
  group.scale.setScalar(size);
  group.add(parts, shade);

  const way = smoothRoute(
    borjaWalk.map(([x, z]) => [x, spot.y, z]),
    true,
  );
  const walk = createWalk(way.length);
  const place = new Vector3(spot.x, spot.y + eyes, spot.z);
  let beside: OnRoute | null = null;
  let wasOut = false;
  let isRaining = false;
  let near = 0;
  let turned = 0;
  let facing: number = spot.turn;
  let together: Stance | null = null;

  function pose(up: number, seconds: number, phase: number, effort: number): void {
    const swing = Math.sin(phase) * 0.42;
    const own: Pose = {
      left: [
        mix(0.3, 0.12, effort),
        mix(-0.2, -swing, effort),
        mix(0.62, 0.3, effort),
        mix(0.62, 0.05, effort),
      ],
      right: [
        mix(0.12, 2.42, up),
        mix(0.04 + swing * effort, 0.12, up),
        mix(0.2, 0.18, up),
        mix(0.03, -0.42 + Math.sin(seconds * 9) * 0.34, up),
      ],
      crouch: 0,
      lean: 0,
      yaw: 0,
      pitch: 0,
    };
    figure.take(own, phase, effort);
    // Nobody is as still as a post
    parts.scale.y = 1 + Math.sin(seconds * 1.7) * 0.003;
    parts.rotation.z = Math.sin(seconds * 0.6) * 0.008 + Math.cos(phase) * 0.022 * effort;
  }

  /** What he does with his brother comes said, from the feet to where he looks. */
  function perform(stance: Stance): void {
    const { x, y, z, up, turn, pose: said, stride: phase, effort, lies = false } = stance;
    group.position.set(x, y + up + (lies ? onTheGrass : 0), z);
    group.rotation.set(lies ? -Math.PI / 2 : 0, turn, 0, 'YXZ');
    place.set(x, y + eyes, z);
    figure.take(said, phase, effort);
    parts.scale.y = 1;
    parts.rotation.z = 0;
    head.rotation.set(-said.pitch, said.yaw, 0);
    // The shade stays on the ground when he jumps
    shade.position.y = -up / size;
    shade.visible = !lies;
    facing = turn;
    turned = 0;
    beside = null;
  }

  /** The shadow of the map is not drawn again at each step: on his way he takes his own. */
  function changeShadow(isOut: boolean): void {
    shade.visible = isOut;
    parts.traverse((one) => {
      one.castShadow = !isOut;
    });
    wasOut = isOut;
  }

  function stand({ metres, isOut }: Outing): void {
    const here = isOut ? way.at(metres) : null;
    group.position.set(here?.x ?? spot.x, spot.y, here?.z ?? spot.z);
    place.set(group.position.x, spot.y + eyes, group.position.z);
    if (!here) {
      beside = null;
      return;
    }
    // The route says where the front of a car goes, and he looks out of its side
    const turn = here.turn + Math.PI / 2;
    beside = {
      ...here,
      turn,
      x: here.x - Math.cos(turn) * besideHim,
      z: here.z + Math.sin(turn) * besideHim,
    };
  }

  figure.wear(false);
  pose(0, 0, 0, 0);
  parts.traverse((one) => {
    one.castShadow = true;
    one.receiveShadow = true;
  });
  return {
    group,
    hands: figure.hands,
    get beside() {
      return beside;
    },
    join(stance) {
      if (!stance && together) {
        // Back in his place, and with nobody waiting for his hand to go up
        group.position.set(spot.x, spot.y, spot.z);
        group.rotation.set(0, spot.turn, 0);
        place.set(spot.x, spot.y + eyes, spot.z);
        shade.position.y = 0;
        near = 0;
      }
      together = stance;
    },
    paint({ rain }) {
      isRaining = rain > getsWet;
      figure.wear(isRaining);
    },
    hold() {
      if (together) perform(together);
      else if (wasOut) {
        pose(0, 0, 0, 0);
        head.rotation.set(0, 0, 0);
      }
      const isAnother = wasOut !== (together !== null);
      if (isAnother) changeShadow(together !== null);
      return isAnother;
    },
    live(elapsed, seconds, eye, canLeave) {
      if (together) {
        perform(together);
        if (wasOut) return false;
        changeShadow(true);
        return true;
      }
      const away = eye.distanceTo(place);
      const outing = walk.advance(elapsed, away < goesAway || isRaining, canLeave);
      const { metres, effort, isOut } = outing;
      stand(outing);
      if (away < comesNear && !isOut) near += elapsed;
      else if (away > goesAway) near = 0;
      const up = handUp(near);
      pose(up, seconds, (metres / stride) * Math.PI * 2, effort);
      const { yaw, pitch } = glanceAt(eye, {
        ...spot,
        x: place.x,
        y: place.y,
        z: place.z,
        turn: isOut ? facing : spot.turn,
      });
      const amount = 1 - Math.exp(-elapsed * 3.5);
      turned += (yaw - turned) * amount;
      // The head goes first, and the rest of the body follows a little
      const wanted = isOut && beside ? beside.turn : spot.turn + turned * 0.35;
      facing += turnTowards(facing, wanted) * (1 - Math.exp(-elapsed * 7));
      group.rotation.y = facing;
      head.rotation.y = turned * 0.65;
      head.rotation.x += (-pitch * 0.8 - head.rotation.x) * amount;
      head.rotation.z = up * 0.07;
      if (isOut === wasOut) return false;
      changeShadow(isOut);
      return true;
    },
  };
}
