import { secretIds, stampIds } from '@bpaz/contracts';

import { createMemory } from './memory.ts';

/** The secrets that this visitor has found. */
export const secretsMemory = createMemory('secrets', secretIds);
/** Whether the guided visit has already been offered. It is offered once; the button is always there. */
export const visitMemory = createMemory('visit', ['offered']);
/** The places where they have been. */
export const stampsMemory = createMemory('stamps', stampIds);
