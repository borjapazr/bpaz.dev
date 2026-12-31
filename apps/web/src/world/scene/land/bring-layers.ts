import type { Group } from 'three';

import { type Layer, layers } from '../../layers.ts';
import { nextTurn } from '../turns.ts';
import { closePictures } from './picture.ts';

interface Options {
  /** Everybody waits for all of them, behind the drawing: then more of them can travel at once. */
  readonly isGathering: () => boolean;
  /** `onPart` is told how much of it has arrived, from 0 to 1. Null when it does not come. */
  readonly load: (layer: Layer, onPart: (part: number) => void) => Promise<Group | null>;
  /** Its shaders are made and its pictures go to the card before it is seen. */
  readonly prepare: (piece: Group, layer: Layer) => Promise<void>;
  readonly settle: (piece: Group, layer: Layer) => void;
  /** It is in its place, or it is known that it will not come. */
  readonly onArrival: (layer: Layer, index: number) => void;
  readonly onProgress: (percent: number) => void;
  readonly isOver: () => boolean;
}

/** What travels first of a piece: how it is seen from afar, if it has that version. */
const weightOf = ({ weight, far }: Layer): number => far ?? weight;

/** How much of the map is here, for whoever is waiting for it. */
function createCount({ isGathering, onProgress }: Options) {
  const total = layers.reduce((sum, layer) => sum + weightOf(layer), 0);
  const parts = new Map<Layer, number>();
  let placed = 0;
  /** What has been said. Nobody has to see that there is less than before. */
  let most = 0;
  const say = () => {
    const arrived = layers.reduce(
      (sum, layer) => sum + weightOf(layer) * (parts.get(layer) ?? 0),
      0,
    );
    const share = arrived / total;
    // Not everything is travelling: what has arrived has to be put in its place, and that counts too
    const whole = isGathering() ? share * 0.85 + (placed / layers.length) * 0.14 : share;
    most = Math.max(most, Math.floor(whole * 100));
    onProgress(most);
  };
  return {
    travels(layer: Layer, part: number) {
      parts.set(layer, Math.max(parts.get(layer) ?? 0, part));
      say();
    },
    isPlaced(layer: Layer) {
      parts.set(layer, 1);
      placed += 1;
      say();
    },
  };
}

/** The visit has ended, and what was on its way has nowhere to go. */
async function sendBack(pieces: readonly Promise<Group | null>[]): Promise<void> {
  for (const piece of await Promise.all(pieces)) if (piece) closePictures(piece);
}

/**
 * Brings the pieces of the map in their order: what is seen first arrives first, also on a slow network, and the next
 * ones travel meanwhile. False when there is no ground: without it there is no world. Without a town there is a gap.
 */
export async function bringLayers(options: Options): Promise<boolean> {
  const { isGathering, load, prepare, settle, onArrival, isOver } = options;
  const count = createCount(options);
  const onTheWay: Promise<Group | null>[] = [];
  for (const [index, layer] of layers.entries()) {
    const until = index + (isGathering() ? 7 : 3);
    onTheWay.push(
      ...layers.slice(onTheWay.length, until).map((next) =>
        load(next, (part) => {
          count.travels(next, part);
        }),
      ),
    );
    // One after another: that is their order
    /* eslint-disable no-await-in-loop */
    const piece = await onTheWay[index];
    if (piece && !isOver()) {
      await prepare(piece, layer);
      await nextTurn();
    }
    if (isOver()) {
      await sendBack(onTheWay.slice(index));
      return true;
    }
    if (piece) {
      settle(piece, layer);
    } else if (index === 0) return false;
    /* eslint-enable no-await-in-loop */
    count.isPlaced(layer);
    onArrival(layer, index);
  }
  return true;
}
