import { privacy as en } from './en.ts';
import { privacy as es } from './es.ts';
import { privacy as gl } from './gl.ts';
import type { PrivacyTexts } from './privacy-text.ts';

export { type PrivacyId, privacyIds, type PrivacyText } from './privacy-text.ts';
export const privacyTexts: PrivacyTexts = { es, gl, en };
