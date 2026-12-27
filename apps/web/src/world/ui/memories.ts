import { secretIds, stampIds } from '@bpaz/contracts';

import { createMemory } from './memory.ts';

/** The secrets that this visitor has found. */
export const secretsMemory = createMemory('secrets', secretIds);
/** The places where they have been. */
export const stampsMemory = createMemory('stamps', stampIds);
