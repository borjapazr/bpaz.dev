import { expect, test } from 'vitest';

import { greetTerminal } from './greet-terminal.ts';

const visit = (agent: string) =>
  greetTerminal(new Request('https://bpaz.dev/', { headers: { 'user-agent': agent } }));

test('a terminal gets the profile as JSON (WEB-16)', async () => {
  const profile: unknown = await visit('curl/8.7.1')?.json();
  expect(profile).toMatchObject({ name: 'Borja Paz Rodríguez' });
});

test('the profile has no email: it would end in every list of spam', async () => {
  expect(await visit('curl/8.7.1')?.text()).not.toContain('@');
});

test('a browser goes on to the website', () => {
  expect(visit('Mozilla/5.0 (Macintosh)')).toBeNull();
});
