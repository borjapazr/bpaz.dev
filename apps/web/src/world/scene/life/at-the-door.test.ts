import { Group, Vector3 } from 'three';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { loadModel } from '../land/load-layer.ts';
import { createMood } from '../sky/moods.ts';
import { createAtTheDoor } from './at-the-door.ts';

vi.mock('../land/load-layer.ts', () => ({
  loadModel: vi.fn<typeof loadModel>(() => Promise.resolve(new Group())),
}));

const fairWeather = createMood();
const place = { x: 10, y: 0, z: 0, turn: 0 };
/** Somebody at their door, for who asks for less movement and looks from so many metres. */
function lookedAtFrom(metres: number) {
  const eye = new Vector3(place.x + metres, 0, 0);
  const somebody = createAtTheDoor(
    { file: 'somebody', place, size: 1, assemble: () => () => {}, poseAt: () => null },
    {
      eye: () => eye,
      hour: () => 12,
      isStill: true,
      join: () => {},
      onArrival: () => {},
      onTouch: () => {},
    },
  );
  return { eye, somebody };
}

describe('who is at their door, when nothing moves (LIF-23)', () => {
  beforeEach(() => vi.mocked(loadModel).mockClear());

  it('comes without being moved: their card was there, and they were not', () => {
    lookedAtFrom(8).somebody.paint(fairWeather);
    expect(loadModel).toHaveBeenCalledExactlyOnceWith('somebody');
  });

  it('comes when the map is looked at from near them, and not before', () => {
    const { eye, somebody } = lookedAtFrom(140);
    somebody.paint(fairWeather);
    expect(loadModel).not.toHaveBeenCalled();
    eye.x = place.x + 20;
    somebody.look?.();
    somebody.look?.();
    expect(loadModel).toHaveBeenCalledOnce();
  });
});
