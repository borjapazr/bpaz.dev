/** What the cornfield is doing, in the order of the year. */
export const fieldStates = [
  'resting',
  'ploughed',
  'sown',
  'growing',
  'flowering',
  'full',
  'ripening',
  'harvest',
  'stubble',
] as const;
export type FieldState = (typeof fieldStates)[number];
