import type { Localised } from '@bpaz/contracts';

import { places as en } from './en.ts';
import { places as es } from './es.ts';
import { places as gl } from './gl.ts';
import type { PlaceTexts } from './place-text.ts';

export const placeTexts: Localised<PlaceTexts> = { es, gl, en };
export type { PlaceLink, PlaceText, PlaceTexts } from './place-text.ts';
