import { describe, expect, it } from 'vitest';

import { actionSchema } from './action.ts';

describe('actions', () => {
  it('accepts a known place', () => {
    expect(actionSchema.parse({ type: 'go-to-place', place: 'lighthouse' })).toEqual({
      type: 'go-to-place',
      place: 'lighthouse',
    });
  });

  it('rejects a place that is not on the map', () => {
    expect(actionSchema.safeParse({ type: 'go-to-place', place: 'atlantis' }).success).toBe(false);
  });

  it('rejects a slug that could leave the site', () => {
    const attempt = { type: 'open-article', slug: '../../admin' };
    expect(actionSchema.safeParse(attempt).success).toBe(false);
  });
});
