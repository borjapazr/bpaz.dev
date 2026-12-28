import { z } from 'zod';

/**
 * Zod tries to write code on the go, to be faster, and our security policy does not let anybody do that in the
 * browser: it worked all the same, with a complaint in the panel of whoever looks. It has to be said before the first
 * schema is made, so this is the first thing that `index.ts` brings.
 */
if ('document' in globalThis) z.config({ jitless: true });
