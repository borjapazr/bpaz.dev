import { locales } from '@bpaz/contracts';
import { describe, expect, it } from 'vitest';

import { visitTexts } from './index.ts';
import { visitChapters, visitStepAt, visitStops } from './route.ts';

describe('the guided visit (NAV-13)', () => {
  it('goes from the first stop to the last one, and never twice through the same place', () => {
    const walked = [];
    for (let step = visitStepAt(visitStops[0]); step; step = visitStepAt(step.after ?? undefined)) {
      walked.push(step.place);
    }
    expect(walked).toEqual(visitStops);
    expect(new Set(walked).size).toBe(walked.length);
  });

  it('has a beginning and an end', () => {
    expect(visitStepAt(visitStops[0])?.before).toBeNull();
    expect(visitStepAt(visitStops.at(-1))?.after).toBeNull();
    expect(visitStepAt('terraces')).toBeNull();
    expect(visitStepAt(undefined)).toBeNull();
  });

  it('says where one is in each chapter', () => {
    expect(visitStepAt('santiago')).toMatchObject({ chapter: 'path', number: 2, total: 3 });
  });

  it.each(locales)('says something short at each stop, in %s', (locale) => {
    const { chapters, stops } = visitTexts[locale];
    for (const { id, stops: own } of visitChapters) {
      expect(chapters[id].length).toBeGreaterThan(3);
      expect(own.filter((stop) => stops[stop].length > 290)).toEqual([]);
    }
  });
});
