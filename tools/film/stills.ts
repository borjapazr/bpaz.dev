/**
 * Pictures of the README that a visitor has to earn: which shot, at what second, and their name. They come from the film
 * (`publish.ts`) or from the set, on their own (`shoot.ts --stills`), when the map has changed and the film has not.
 */
export const wantedStills = [
  ['village', 0.1, 'village'],
  ['cows', 0.5, 'cows'],
  ['speedboat', 1.75, 'speedboat'],
  ['forge', 1.1, 'forge'],
  ['duel', 0.64, 'duel'],
  ['letters', 0.95, 'letters'],
  ['whale', 1.35, 'whale'],
  ['bikes', 0.9, 'bikes'],
  ['tractor', 1.35, 'tractor'],
] as const;
