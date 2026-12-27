import { parchment as en } from './en.ts';
import { parchment as es } from './es.ts';
import { parchment as gl } from './gl.ts';
import type { ParchmentTexts } from './parchment-text.ts';

export { type NoteId, noteIds } from './parchment-text.ts';
export const parchmentTexts: ParchmentTexts = { es, gl, en };
