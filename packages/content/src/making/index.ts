import { making as en } from './en.ts';
import { making as es } from './es.ts';
import { making as gl } from './gl.ts';
import type { MakingTexts } from './making-text.ts';

export { type MakingId, makingIds, type MakingText } from './making-text.ts';
export const makingTexts: MakingTexts = { es, gl, en };

/** Where the site is built in the open. */
export const repository = 'https://github.com/borjapazr/bpaz.dev';
