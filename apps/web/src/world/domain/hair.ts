/** Layers of hair from near: with room to spend, in a hand, and where the map did not fit. */
export const layersOfHair = { plenty: 28, little: 14, least: 8 } as const;
/** Up to so many metres each one of them is a dot of the screen. Further away there are fewer. */
const near = 4.5;
const fewest = 3;
/** From here on an animal is four dots, and its hair none of them. */
const farthest = 70;

/** How many layers of its hair are drawn of an animal that is so many metres away. */
export const layersAt = (away: number, most: number): number =>
  away > farthest ? 0 : Math.max(fewest, Math.round(most * Math.min(1, near / away)));
