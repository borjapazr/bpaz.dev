import { festivals as en } from './en.ts';
import { festivals as es } from './es.ts';
import type { FestivalTexts } from './festival-text.ts';
import { festivals as gl } from './gl.ts';

export type { FestivalText } from './festival-text.ts';
export const festivalTexts: FestivalTexts = { es, gl, en };
