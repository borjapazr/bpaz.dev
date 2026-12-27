/** Legs and arms go and come back this many times for each metre, and this far. */
const stride = 11;
const reach = 0.45;
/** Nobody walks slowly in the rain. */
const hurry = 1.5;

export interface Stroll {
  /** The angle of the left leg. The right one and both arms follow from it. */
  readonly swing: number;
  /** With the legs together one is a bit taller. */
  readonly rise: number;
}

export function strollAt(metres: number): Stroll {
  const swing = Math.sin(metres * stride) * reach;
  return { swing, rise: (reach - Math.abs(swing)) * 0.05 };
}

/** The pace of somebody, with the weather that there is. */
export const paceIn = (rain: number, speed: number): number => (rain > 0.5 ? speed * hurry : speed);
