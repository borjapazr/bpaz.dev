import { z } from 'zod';

import { readWorldList } from '../../world-file.ts';

const points = z.array(z.number());

/** Where everything that moves goes: `public/world/routes.json`. Points come in centimetres. */
const routesSchema = z.object({
  cars: z.array(z.object({ many: z.number(), speed: z.number(), points })),
  bus: z.object({ stops: z.array(z.number()), points }),
  trucks: z.object({ points }),
  van: z.object({ points }),
  /** Each one goes round and round, in the order of the models of `people.glb`. */
  people: z.array(z.object({ speed: z.number(), points })),
});
export type Routes = z.infer<typeof routesSchema>;

export async function loadRoutes(): Promise<Routes> {
  return routesSchema.parse(await readWorldList('routes.json'));
}
