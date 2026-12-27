import { type PlaceId, placeIds } from './place-id.ts';
import type { SecretId } from './secret-id.ts';

/** The secrets that also leave a stamp. */
const stampedSecrets = ['copita', 'octopus', 'bikes'] as const satisfies readonly SecretId[];

/** Each place leaves its stamp on the credential, as on the Camino, and so do three secrets. */
export type StampId = PlaceId | (typeof stampedSecrets)[number];
export const stampIds: readonly StampId[] = [...placeIds, ...stampedSecrets];
export const isPlaceStamp = (id: StampId): id is PlaceId =>
  !stampedSecrets.some((secret) => secret === id);
