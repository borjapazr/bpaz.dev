import { describe, expect, it } from 'vitest';

import { type Listener, listenFrom, soundIds, type SoundOfNow } from './soundscape.ts';

const calmDay: SoundOfNow = { night: 0, rain: 0, wind: 0.1, mist: 0, festival: null };
const facingNorth = { right: { x: 1, z: 0 } };
const lighthouse: Listener = { x: -50, y: 9, z: 20, ...facingNorth };
const square: Listener = { x: 38, y: 7, z: 6, ...facingNorth };
const loudest = (listener: Listener, now: SoundOfNow) => {
  const heard = listenFrom(listener, now);
  return soundIds.toSorted((one, other) => heard[other].volume - heard[one].volume)[0];
};

describe('what is heard on the map (SND-01)', () => {
  it('is the sea at the lighthouse, and the fountain in the square', () => {
    expect(loudest(lighthouse, calmDay)).toBe('sea');
    expect(loudest(square, calmDay)).toBe('fountain');
  });

  it('gets closer when somebody comes closer', () => {
    const far = { ...lighthouse, y: 60, z: 60 };
    expect(listenFrom(lighthouse, calmDay).sea.volume).toBeGreaterThan(
      listenFrom(far, calmDay).sea.volume * 2,
    );
  });

  it('comes from its side', () => {
    const { sea } = listenFrom({ ...square, x: -20, z: 0 }, calmDay);
    expect(sea.side).toBeLessThan(-0.2);
  });

  it('has birds by day and crickets by night, and none of them in the rain', () => {
    const day = listenFrom(square, calmDay);
    const night = listenFrom(square, { ...calmDay, night: 1 });
    const storm = listenFrom(square, { ...calmDay, rain: 1, wind: 1 });
    expect([day.birds.volume > 0, day.crickets.volume]).toEqual([true, 0]);
    expect([night.birds.volume, night.crickets.volume > 0]).toEqual([0, true]);
    expect([storm.birds.volume, storm.crickets.volume]).toEqual([0, 0]);
    expect(storm.rain.volume).toBe(1);
  });

  it('has a foghorn only when there is fog', () => {
    expect(listenFrom(lighthouse, calmDay).foghorn.volume).toBe(0);
    expect(listenFrom(lighthouse, { ...calmDay, mist: 0.72 }).foghorn.volume).toBeGreaterThan(0.4);
  });

  it('has fire and cowbells only on their nights', () => {
    const beach: Listener = { x: 35, y: 3, z: -74, ...facingNorth };
    expect(listenFrom(beach, calmDay).fire.volume).toBe(0);
    expect(listenFrom(beach, { ...calmDay, festival: 'san-juan' }).fire.volume).toBeGreaterThan(
      0.2,
    );
    expect(
      listenFrom(square, { ...calmDay, festival: 'carnival' }).cowbells.volume,
    ).toBeGreaterThan(0.2);
  });

  it('never goes over the top', () => {
    const wild: SoundOfNow = { night: 1, rain: 1, wind: 1, mist: 1, festival: 'san-juan' };
    const volumes = [lighthouse, square].flatMap((who) =>
      Object.values(listenFrom(who, wild)).map(({ volume }) => volume),
    );
    expect(Math.max(...volumes)).toBeLessThanOrEqual(1);
  });
});
