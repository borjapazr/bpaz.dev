import { describe, expect, it } from 'vitest';

import { readVersion } from './version.ts';

describe('the version of the site (OPS-07)', () => {
  it('is a number of three parts', () => {
    expect(readVersion('1.10.0')).toBe('1.10.0');
  });

  it.each(['latest', 'edge', 'sha-1d454ca', '1.1', 'v1.1.0', '1.1.0"><b>', '', undefined, null, 1])(
    'is not %j',
    (name) => {
      expect(readVersion(name)).toBeNull();
    },
  );
});
