import type { SecretId } from '@bpaz/contracts';
import { Group } from 'three';

import type { Point3 } from '../../domain/camera.ts';
import { plinth } from '../../domain/life/chase.ts';
import { post } from '../../domain/life/crane.ts';
import { dinosetoPlace } from '../../domain/life/dinoseto.ts';
import { doubloon } from '../../domain/life/galleon.ts';
import { clearing } from '../../domain/life/granary.ts';
import { mooring } from '../../domain/life/speedboat.ts';
import { loadModel } from '../land/load-layer.ts';
import { createDinoseto } from './dinoseto.ts';
import { createExplorer } from './explorer.ts';
import { createFighter } from './fighter.ts';
import { createGalleon } from './galleon.ts';
import { createGranary } from './granary.ts';
import type { Moving } from './moving.ts';
import { createSpeedboat } from './speedboat.ts';
import type { Toys } from './toys.ts';
import type { Wink, WinkOptions } from './wink.ts';

const winkIds = [
  'torc',
  'granary',
  'dinoseto',
  'crane',
  'speedboat',
  'galleon',
] as const satisfies readonly SecretId[];
export type WinkId = (typeof winkIds)[number];
export const isWink = (secret: SecretId): secret is WinkId =>
  winkIds.some((wink) => wink === secret);

interface Plan {
  readonly at: Point3;
  /** From how near somebody could tell that it is there. Until then, it does not travel. */
  readonly reach: number;
  bring(options: WinkOptions): Promise<Wink>;
}

const plans: Readonly<Record<WinkId, Plan>> = {
  torc: {
    at: plinth,
    reach: 80,
    bring: async (options) =>
      createExplorer(await Promise.all([loadModel('explorer'), loadModel('castro')]), options),
  },
  granary: {
    at: clearing,
    reach: 95,
    bring: async (options) => createGranary(await loadModel('granary'), options),
  },
  dinoseto: {
    at: dinosetoPlace,
    // The whole city can see it, and it has always been there
    reach: Infinity,
    bring: async (options) => createDinoseto(await loadModel('dinoseto'), options),
  },
  crane: {
    at: post,
    reach: 80,
    bring: async (options) => createFighter(await loadModel('fighter'), options),
  },
  speedboat: {
    at: mooring,
    reach: 110,
    bring: async (options) => createSpeedboat(await loadModel('speedboat'), options),
  },
  galleon: {
    at: doubloon,
    reach: 90,
    bring: async (options) => createGalleon(await loadModel('galleon'), options),
  },
};

interface Options extends Omit<WinkOptions, 'onTouch' | 'onScene' | 'onSound'> {
  readonly toys: Toys;
  readonly onTouch: (wink: WinkId, saying: number) => void;
  readonly onScene: (wink: WinkId) => void;
  readonly onSound: (wink: WinkId, ...what: Parameters<WinkOptions['onSound']>) => void;
  /** Something has come: the shadows and the picture are old. */
  readonly onArrival: (wink: WinkId) => void;
}

/** What the films left on the map. Each one comes when somebody is near enough to see it. */
export function createWinks({
  toys,
  onTouch,
  onScene,
  onSound,
  onArrival,
  ...options
}: Options): Moving & {
  summon(wink: WinkId | null): void;
  onFoot(): readonly Point3[];
} {
  const all = new Group();
  const here: Wink[] = [];
  const left = new Set<WinkId>(winkIds);
  let called: WinkId | null = null;

  async function bring(id: WinkId): Promise<void> {
    left.delete(id);
    try {
      const wink = await plans[id].bring({
        ...options,
        onTouch(saying) {
          onTouch(id, saying);
        },
        onScene() {
          onScene(id);
        },
        onSound(...what) {
          onSound(id, ...what);
        },
      });
      all.add(...wink.objects);
      toys.add(...wink.toys);
      here.push(wink);
      onArrival(id);
    } catch (error) {
      console.warn(`The map goes on without the ${id}`, error);
    }
  }
  function look(): void {
    const { x, y, z } = options.eye();
    for (const id of left) {
      const { at, reach } = plans[id];
      if (id === called || Math.hypot(at.x - x, at.y - y, at.z - z) < reach) void bring(id);
    }
  }
  look();
  return {
    objects: [all],
    summon(wink) {
      called = wink;
      look();
    },
    onFoot: () => here.flatMap((wink) => wink.onFoot?.() ?? []),
    paint(mood) {
      for (const wink of here) wink.paint(mood);
    },
    move(elapsed, seconds) {
      if (left.size > 0) look();
      for (const wink of here) wink.move(elapsed, seconds);
    },
  };
}
