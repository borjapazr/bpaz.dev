import { boatKinds } from '@bpaz/map-data';
import { z } from 'zod';

import { insist } from '../../insist.ts';
import { worldFile } from '../../world-file.ts';

const points = z.array(z.number());

/** Where everything that moves goes: `public/world/routes.json`. Points come in centimetres. */
const routesSchema = z.object({
  cars: z.array(z.object({ many: z.number(), speed: z.number(), points })),
  bus: z.object({ stops: z.array(z.number()), points }),
  trucks: z.object({ points }),
  van: z.object({ points }),
  boats: z.array(z.object({ kind: z.enum(boatKinds), speed: z.number(), points })),
  /** Each one goes round and round, in the order of the models of `people.glb`. */
  people: z.array(z.object({ speed: z.number(), points })),
});
export type Routes = z.infer<typeof routesSchema>;

export async function loadRoutes(): Promise<Routes> {
  const response = await insist(() => fetch(worldFile('routes.json')));
  if (!response.ok) throw new Error(`No routes: ${response.status}`);
  return routesSchema.parse(await response.json());
}
