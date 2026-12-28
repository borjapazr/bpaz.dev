import { describe, expect, it } from 'vitest';

import { createPace } from './pace.ts';
import { visitorOf } from './visitor.ts';

describe('how often one may call (SEC-06)', () => {
  it('lets each one in up to their limit, and says how long they have to wait', () => {
    let time = 1000;
    const pace = createPace({ perVisitor: 3, everybody: 100 }, () => time);
    expect([1, 2, 3].map(() => pace.knock('ana'))).toEqual([0, 0, 0]);
    time += 20_000;
    expect(pace.knock('ana')).toBe(40);
    expect(pace.knock('brais')).toBe(0);
    time += 40_000;
    expect(pace.knock('ana')).toBe(0);
  });

  it('has a limit for everybody, and who is out does not use it up', () => {
    const pace = createPace({ perVisitor: 2, everybody: 4 }, () => 0);
    for (let call = 0; call < 50; call++) pace.knock('ana');
    expect(pace.knock('brais')).toBe(0);
    expect(pace.knock('carme')).toBe(0);
    expect(pace.knock('dani')).toBeGreaterThan(0);
  });
});

describe('who is calling (SEC-06)', () => {
  it('is the same with all the addresses of the same block', () => {
    const house = visitorOf('2001:db8:1:2:aaaa:bbbb:cccc:dddd');
    expect(visitorOf('2001:0db8:0001:0002::1')).toBe(house);
    expect(visitorOf('2001:db8:1:3::1')).not.toBe(house);
  });

  it('knows the short ways of writing one', () => {
    expect(visitorOf('::1')).toBe('0:0:0:0::/64');
    expect(visitorOf('fe80::1%en0')).toBe('fe80:0:0:0::/64');
    expect(visitorOf('::ffff:203.0.113.7')).toBe('203.0.113.7');
    expect(visitorOf('203.0.113.7')).toBe('203.0.113.7');
    expect(visitorOf(undefined)).toBe(visitorOf(''));
  });
});
