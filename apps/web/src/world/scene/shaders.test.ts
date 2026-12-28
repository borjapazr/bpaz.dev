import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

const folder = import.meta.dirname;
const files = readdirSync(folder, { recursive: true, encoding: 'utf8' }).filter(
  (name) => name.endsWith('.ts') && !name.endsWith('.test.ts'),
);

/** What is raised to two in the shaders of a file. `Math.pow` is another thing, and that one knows. */
function squares(code: string): string[] {
  return [...code.matchAll(/(?<![.\w])pow\(/g)].flatMap(({ index }) => {
    const start = index + 'pow('.length;
    let depth = 0;
    let comma = start;
    let end = start;
    for (; depth > 0 || code[end] !== ')'; end++) {
      if (code[end] === '(') depth++;
      if (code[end] === ')') depth--;
      if (code[end] === ',' && depth === 0) comma = end;
    }
    return code.slice(comma + 1, end).trim() === '2.0' ? [code.slice(start, comma)] : [];
  });
}

describe('shaders', () => {
  it('are found', () => {
    expect(files.length).toBeGreaterThan(40);
    expect(squares('a = pow(abs(b - c), 2.0) * pow(d, 1.5) + Math.pow(e, 2.0);')).toEqual([
      'abs(b - c)',
    ]);
  });

  // In GLSL the power of a negative number is whatever each graphics card likes: some of the ones of Android say that it
  // is not a number, and then what should shine is black
  it.each(files)('%s squares nothing that can be negative', (name) => {
    for (const base of squares(readFileSync(join(folder, name), 'utf8'))) {
      expect(base).toMatch(/^(?:abs|max|clamp|random)\(/);
    }
  });
});
