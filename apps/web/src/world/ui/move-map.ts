import type { MapMove } from '@bpaz/contracts';

import type { Steering } from '../scene/run-world.ts';

/** What a hand would do, for who asks for it with words. */
export function moveMap(steering: Steering, how: Exclude<MapMove, 'whole-country'>): void {
  switch (how) {
    case 'closer':
      steering.zoomBy(0.55);
      return;
    case 'farther':
      steering.zoomBy(1.8);
      return;
    case 'turn-left':
      steering.turn(0.8, 0);
      return;
    case 'turn-right':
      steering.turn(-0.8, 0);
      return;
    case 'north-up':
      steering.faceNorth();
      return;
    case 'from-above':
    case 'from-the-side':
      if (steering.isFromAbove !== (how === 'from-above')) steering.flip();
  }
}
