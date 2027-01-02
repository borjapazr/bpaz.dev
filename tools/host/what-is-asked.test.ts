import { describe, expect, test } from 'vitest';

import {
  type Answer,
  checks,
  reasonOf,
  wrongInHerWords,
  wrongInTheLimits,
} from './what-is-asked.ts';

const protection = {
  'content-type': 'text/html; charset=utf-8',
  'content-encoding': 'gzip',
  'content-security-policy': "default-src 'self'; script-src 'self'",
  'x-content-type-options': 'nosniff',
  'referrer-policy': 'strict-origin-when-cross-origin',
  'permissions-policy': 'camera=()',
  'cross-origin-opener-policy': 'same-origin',
  'cross-origin-embedder-policy': 'require-corp',
};
const page = (headers: Answer['headers'] = {}, status = 200): Answer => ({
  status,
  headers: { ...protection, ...headers },
  body: '<!DOCTYPE html>',
});
const to = (location: string) => page({ location }, 301);
function wrong(what: string, answer: Answer): string | null {
  const check = checks.find((one) => one.what === what);
  if (!check) throw new Error(`Nobody asks for ${what}`);
  return check.wrong(answer, 'bpaz.dev');
}

describe('what the site needs from whoever hosts it (OPS-01)', () => {
  test('a page is right as the site gives it, compressed on the way', () => {
    expect(wrong('a page, with its protection', page())).toBeNull();
    expect(wrong('nobody keeps a page', page({ 'cf-cache-status': 'DYNAMIC' }))).toBeNull();
  });

  test.each([
    ['somebody who takes its protection away', { 'permissions-policy': undefined }],
    ['somebody who writes another over it', { 'content-security-policy': 'upgrade-requests' }],
    ['nobody who compresses it', { 'content-encoding': undefined }],
  ])('%s is seen', (_, headers) => {
    expect(wrong('a page, with its protection', page(headers))).not.toBeNull();
  });

  test.each([
    ['of Cloudflare', { 'cf-cache-status': 'HIT' }],
    ['of others', { 'x-cache': 'Hit from a cache' }],
    ['of anybody, by its age', { age: '12' }],
  ])('a page that is kept is seen, in the words %s', (_, headers) => {
    expect(wrong('nobody keeps a page', page(headers))).not.toBeNull();
  });

  test('an agent that gets the page of a person is seen', () => {
    expect(wrong('the same address in Markdown, for an agent', page())).not.toBeNull();
  });

  test('another name leads to the good one, and to the same page', () => {
    expect(wrong('www leads to the short one', to('https://bpaz.dev/es'))).toBeNull();
    expect(wrong('www leads to the short one', to('https://bpaz.dev/'))).not.toBeNull();
  });

  test('her words come one by one, and not all at the end', () => {
    expect(wrongInHerWords([900, 1000, 1100, 1300])).toBeNull();
    expect(wrongInHerWords([4000, 4001, 4001, 4002])).not.toBeNull();
    expect(wrongInHerWords([])).not.toBeNull();
  });

  test('a closed door always says something, also when its error has no words', () => {
    expect(reasonOf(Object.assign(new AggregateError([]), { code: 'ECONNREFUSED' }))).toBe(
      'ECONNREFUSED',
    );
    expect(reasonOf(new Error(''))).not.toBe('');
  });

  test('whoever invents an address finds the same limit', () => {
    expect(wrongInTheLimits([200, 200, 429])).toBeNull();
    expect(wrongInTheLimits([200, 200, 200])).not.toBeNull();
  });
});
