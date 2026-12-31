import { filesOf, layers } from '../layers.ts';

/** What several pieces wear, and the first of them waits for. */
const worn = ['rock.avif', 'shore.avif', 'lamps.avif'];

/** With these the map opens, though half of it is still on its way. */
const firstPieces = 5;

/**
 * What the map asks for to open, in its order. In a hand only the beginning: it is what is waited for the most, and there
 * nobody knows whose data they are.
 */
export function neededToOpen(isInHand: boolean): readonly string[] {
  const pieces = isInHand ? layers.slice(0, firstPieces) : layers;
  return [
    ...worn,
    ...pieces.flatMap((layer) => {
      const { model, picture } = filesOf(layer, { isAfar: true, isInHand });
      return picture === null ? [model] : [model, picture];
    }),
  ];
}

/** What a browser says of its network, the ones that say something. */
export interface Network {
  readonly saveData?: boolean | undefined;
  readonly effectiveType?: string | undefined;
}

/** Nobody spends the data of who has asked to save them, nor the ones of a network that has none to spare. */
export const maySpend = ({ saveData = false, effectiveType = '4g' }: Network): boolean =>
  !saveData && effectiveType === '4g';

/** A smaller file says more about how far the server is than about how wide the way is. */
const enoughToTell = 50_000;
/** Bytes in a millisecond: a megabit and a half in a second. */
const leastSpeed = 190;

/** What has just travelled says what the browser does not: here, each file would be in the way of who reads. */
export const isSlow = (bytes: number, milliseconds: number): boolean =>
  bytes > enoughToTell && bytes / milliseconds < leastSpeed;
