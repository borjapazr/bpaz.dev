import { Group, type Object3D } from 'three';

import type { Point3 } from '../../domain/camera.ts';
import { glanceAt } from '../../domain/life/greeting.ts';
import { mixPoses, type Pose, type Stance } from '../../domain/life/pose.ts';
import type { Visitor } from '../../domain/life/shed.ts';
import { createFigure, type Figure } from '../figure.ts';

/** How to look at whoever has come, from where somebody's eyes are. */
export function visitorOf(eye: Point3, who: Stance, size: number, sinceTouched: number): Visitor {
  const eyes = { ...who, y: who.y + 0.8 * size };
  return {
    glance: glanceAt(eye, eyes),
    away: Math.hypot(eye.x - eyes.x, eye.y - eyes.y, eye.z - eyes.z),
    sinceTouched,
  };
}

export interface Walker {
  readonly figure: Figure;
  /** What holds a thing in a hand: it is where the palm is. */
  hold(name: string, side: 'left' | 'right'): Object3D | undefined;
  /** Goes there and takes that pose, in no hurry: nobody changes from one to another at once. */
  go(stance: Stance | null, elapsed: number): void;
}

/** Somebody of `art/pieces` who goes from one place to another. Their file is in metres of the map. */
export function createWorker(parts: Group, size: number): Walker {
  const body = new Group();
  const { parent } = parts;
  // A figure is put together at the origin, and it is already on the map
  parts.removeFromParent();
  const figure = createFigure(parts);
  body.add(parts);
  body.scale.setScalar(size);
  parent?.add(body);
  let now: Pose | null = null;
  let turn = 0;
  let effort = 0;
  return {
    figure,
    hold(name, side) {
      const thing = parts.getObjectByName(name);
      if (!thing) return undefined;
      // It was modelled round the palm that takes it
      const held = new Group();
      held.add(thing);
      figure.hands[side].add(held);
      return held;
    },
    go(stance, elapsed) {
      body.visible = stance !== null;
      if (!stance) {
        now = null;
        return;
      }
      const soon = now ? 1 - Math.exp(-elapsed * 9) : 1;
      now = now ? mixPoses(now, stance.pose, soon) : stance.pose;
      const aside = stance.turn - turn;
      turn += Math.atan2(Math.sin(aside), Math.cos(aside)) * soon;
      effort += (stance.effort - effort) * soon;
      figure.take(now, stance.stride, effort);
      figure.head.rotation.set(-now.pitch, now.yaw, 0, 'YXZ');
      // `take` leaves its own height in the figure: the ground is of the body
      body.position.set(stance.x, stance.y + stance.up, stance.z);
      body.rotation.y = turn;
    },
  };
}
