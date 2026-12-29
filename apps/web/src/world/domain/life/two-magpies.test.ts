import { readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';
import { z } from 'zod';

import { cameraPosition } from '../camera.ts';
import { behind, inFront, seated } from './riding.ts';
import {
  beats,
  flightAt,
  inTheSquare,
  meets,
  motoAt,
  readyAt,
  saysAt,
  tripOn,
  twoMagpiesShot,
  wayToTheSea,
} from './two-magpies.ts';

const points = z.array(z.number());
const { bus, cars } = z
  .object({ bus: z.object({ points }), cars: z.array(z.object({ points })) })
  .parse(
    JSON.parse(
      readFileSync(new URL('../../../../public/world/routes.json', import.meta.url), 'utf8'),
    ),
  );
const trip = tripOn(wayToTheSea(bus.points, cars[2]?.points ?? []));
const frames = Array.from({ length: Math.floor(trip.takes * 20) }, (_, frame) => frame / 20);

/** Just before the film jumps to another place of the way. */
const cuts = frames.filter((seconds) => trip.at(seconds).leg !== trip.at(seconds + 0.05).leg);

/** What each frame of a screen changes, for as long as the film has no cut. */
function framesBetween(from: number, to: number) {
  return Array.from({ length: Math.floor((to - from) * 60) }, (_, frame) => {
    const shot = twoMagpiesShot(trip, from + frame / 60, false);
    if (!shot) throw new Error('Nothing is filmed');
    return { ...shot.view, metres: trip.at(from + frame / 60).metres };
  });
}

describe('two magpies (LIF-06, LIF-16)', () => {
  it('takes her to him, and there she is not a magpie any more', () => {
    const last = flightAt(beats.isHer);
    expect(Math.hypot((last?.x ?? 0) - meets.x, (last?.z ?? 0) - meets.z)).toBeLessThan(0.1);
    expect(flightAt(beats.isHer + 0.1)).toBeNull();
  });

  it('does not leave her still from when she is called until she is there', () => {
    expect(readyAt(0.3).ready).toBeGreaterThan(0.8);
    expect(readyAt(beats.flies).crouch).toBe(1);
    const flies = frames.filter((seconds) => seconds > beats.flies && seconds < beats.isHer - 0.05);
    for (const seconds of flies) {
      const [now, next] = [flightAt(seconds), flightAt(seconds + 0.05)];
      if (!now || !next) throw new Error(`At ${seconds} s she is nowhere`);
      // At the slowest, as fast as somebody who runs
      expect(Math.hypot(next.x - now.x, next.y - now.y, next.z - now.z)).toBeGreaterThan(0.12);
      expect(Math.abs(next.turn - now.turn)).toBeLessThan(0.25);
    }
  });

  it('goes along the road, and only the film has a jump', () => {
    const steps = frames.slice(1).map((seconds) => {
      const [now, before] = [motoAt(trip, seconds), motoAt(trip, seconds - 0.05)];
      return Math.hypot(now.x - before.x, now.z - before.z);
    });
    expect(steps.filter((step) => step > 0.8)).toHaveLength(cuts.length);
    expect(motoAt(trip, trip.takes).speed).toBeCloseTo(0);
  });

  it('is of the size of the cars once it is on their roads', () => {
    const car = 0.9;
    const moto = 1.92;
    expect(motoAt(trip, beats.rides).size).toBe(1);
    for (const seconds of frames.filter((one) => trip.at(one).leg > 0)) {
      expect(motoAt(trip, seconds).size * moto).toBeLessThan(car);
    }
  });

  it('is followed by a camera that does not shake', () => {
    const from = [beats.rides, ...cuts.map((seconds) => seconds + 0.05)];
    const to = [...cuts, trip.takes - 0.1];
    for (const [index, start] of from.entries()) {
      const views = framesBetween(start, to[index] ?? start);
      const turns = views.slice(1).map((view, at) => view.azimuth - (views[at]?.azimuth ?? 0));
      expect(Math.max(...turns.map(Math.abs))).toBeLessThan(0.035);
      // How much it turns in a frame is almost what it turned in the one before
      const changes = turns.slice(1).map((turn, at) => Math.abs(turn - (turns[at] ?? 0)));
      expect(Math.max(...changes)).toBeLessThan(0.0012);
    }
  });

  it('shows the square before she is there', () => {
    const [before, after] = [inTheSquare - 0.05, inTheSquare + 0.05].map((seconds) =>
      twoMagpiesShot(trip, seconds, false),
    );
    expect(Math.abs((before?.view.x ?? 0) - (after?.view.x ?? 0))).toBeGreaterThan(1);
  });

  it('is filmed to the end, and everything is said', () => {
    for (const seconds of frames) {
      const shot = twoMagpiesShot(trip, seconds, false);
      const eye = shot ? cameraPosition(shot.view) : null;
      expect(eye?.y ?? 0).toBeGreaterThan(1.8);
    }
    expect(saysAt(trip).at(-1)).toBeLessThan(trip.takes - 4);
  });

  it('never bends anybody the wrong way', () => {
    for (const seat of [inFront, behind]) {
      const { left, legs = [] } = seated(seat);
      expect([...left, ...legs].every(Number.isFinite)).toBe(true);
      expect(legs[1]).toBeGreaterThan(0);
    }
  });
});
