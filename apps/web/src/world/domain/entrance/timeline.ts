import type { LayerFile } from '../../layers.ts';
import { pieces } from './pieces.ts';

/** The moments of the entrance, in seconds. The clock starts before zero, while the page leaves. */
export const moments = {
  start: -0.95,
  /** The drawing is left behind and the camera goes down to the lighthouse. */
  leavesTheSheet: 4.15,
  /** The five of them go to the lantern. */
  gather: 5.05,
  /** It lights up, and its light brings everything else. */
  ignite: 5.6,
  /**
   * The camera goes back with the light, and takes its time: faster than this, the white walls of the
   * coast go by like flashes. The test of WCAG 2.3.1 saw it in the trailer.
   */
  turnsBack: 5.86,
  end: 9.4,
} as const;

/** What a piece takes to come down. */
export const landingSeconds = 1.25;

const clamp = (value: number) => Math.min(1, Math.max(0, value));

/** Starts and ends with no speed and no pull: nothing in the entrance is sudden. */
export function ease(amount: number): number {
  const t = clamp(amount);
  return t * t * t * (t * (t * 6 - 15) + 10);
}

export function smoothstep(from: number, to: number, value: number): number {
  const t = clamp((value - from) / (to - from));
  return t * t * (3 - 2 * t);
}

/** The light of the lighthouse goes out slowly and gets faster: near things are the ones seen. */
const lightSeconds = 1.5;
const lightPower = 2.3;

export function lightReach(clock: number): number {
  return clock < moments.ignite
    ? 0
    : 1000 * ((clock - moments.ignite) / lightSeconds) ** lightPower;
}

/** When that light gets this far. */
export function lightArrives(distance: number): number {
  return moments.ignite + lightSeconds * (distance / 1000) ** (1 / lightPower);
}

/** How far down a part is: 1 where it starts to fall and 0 on the ground. */
export function heightLeft(clock: number, lands: number): number {
  return 1 - ease((clock - lands) / landingSeconds + 1);
}

/**
 * The clock never gets ahead of the network. If a piece has not arrived, time slows down just
 * before it has to fall, and goes on when it is there.
 */
export function createClock(isHere: (layer: LayerFile) => boolean): {
  readonly now: number;
  advance(elapsed: number): void;
  hurry(): void;
} {
  let now: number = moments.start;
  let speed = 1;
  let isHurrying = false;
  const waitingRoom = 0.35;

  const nextGap = () => {
    const missing = pieces.filter(({ layer }) => !isHere(layer));
    return Math.min(
      ...missing.map(({ lands }) => lands - landingSeconds),
      Number.POSITIVE_INFINITY,
    );
  };

  return {
    get now() {
      return now;
    },
    advance(elapsed) {
      const room = nextGap() - now;
      const wanted = isHurrying ? 7 : clamp(room / waitingRoom);
      speed += (wanted - speed) * (1 - Math.exp(-elapsed * 7));
      // It can only be late: a piece that is not here cannot be brought down
      now += isHurrying ? elapsed * speed : Math.min(elapsed * speed, Math.max(0, room));
    },
    hurry() {
      isHurrying = true;
    },
  };
}
