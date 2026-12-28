import { readFileSync } from 'node:fs';

import { expect, test } from 'vitest';

const read = (file: string) => readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');
const inMise = (tool: string) => new RegExp(`^${tool} = "(.+)"$`, 'm').exec(read('mise.toml'))?.[1];

test('mise.toml and package.json ask for the same pnpm', () => {
  expect(JSON.parse(read('package.json'))).toHaveProperty(
    'packageManager',
    `pnpm@${inMise('pnpm')}`,
  );
});

test('images are built with the Node.js of mise.toml', () => {
  expect(read('infra/Dockerfile')).toContain(`node:${inMise('node')}-`);
});

test('the server runs the Caddy that checks its settings', () => {
  expect(read('infra/compose.yaml')).toContain(`image: caddy:${inMise('caddy')}-`);
});

test('CI runs the browsers of the Playwright that is installed', () => {
  const box = /mcr\.microsoft\.com\/playwright:v([\d.]+)-/.exec(read('.github/workflows/ci.yml'));
  expect(JSON.parse(read('package.json'))).toHaveProperty(
    ['devDependencies', '@playwright/test'],
    box?.[1],
  );
});
