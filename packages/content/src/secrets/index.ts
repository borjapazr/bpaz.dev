import { secrets as en } from './en.ts';
import { secrets as es } from './es.ts';
import { secrets as gl } from './gl.ts';
import type { SecretTexts } from './secret-text.ts';

export type { SecretText } from './secret-text.ts';
export const secretTexts: SecretTexts = { es, gl, en };
