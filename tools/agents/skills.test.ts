import { readdirSync, readFileSync, realpathSync } from 'node:fs';
import path from 'node:path';

import { describe, expect, it } from 'vitest';
import { z } from 'zod';

const root = path.join(import.meta.dirname, '../..');
const installed = path.join(root, '.agents/skills');
const { skills } = z
  .object({ skills: z.record(z.string(), z.unknown()) })
  .parse(JSON.parse(readFileSync(path.join(root, 'skills-lock.json'), 'utf8')));
const names = Object.keys(skills).toSorted();

describe('the skills', () => {
  it('are exactly the ones in the lockfile', () => {
    expect(readdirSync(installed).toSorted()).toEqual(names);
  });

  it.each(names)('%s says what it is for', (name) => {
    const text = readFileSync(path.join(installed, name, 'SKILL.md'), 'utf8');
    const [, front = ''] = /^---\n([\s\S]+?)\n---/.exec(text) ?? [];
    expect(front).toMatch(new RegExp(`^name: ['"]?${name}['"]?$`, 'm'));
    expect(front).toMatch(/^description: ./m);
  });

  it.each(names)('%s is the same file for Claude Code', (name) => {
    expect(realpathSync(path.join(root, '.claude/skills', name))).toBe(path.join(installed, name));
  });
});
