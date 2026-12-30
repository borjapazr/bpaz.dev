import type { Localised } from '@bpaz/contracts';

import { site as en } from './en.ts';
import { site as es } from './es.ts';
import { site as gl } from './gl.ts';
import type { SiteText } from './site-text.ts';

export const siteTexts: Localised<SiteText> = { es, gl, en };
export type {
  CareerStage,
  CuriosityFact,
  Project,
  SiteText,
  SourceKind,
  Suggestion,
} from './site-text.ts';
