import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

const folder = import.meta.dirname;
const files = readdirSync(folder, { recursive: true, encoding: 'utf8' }).filter(
  (name) => name.endsWith('.ts') && !name.endsWith('.test.ts'),
);

/** What each call to a function of the shaders is given. `Math.pow` is another thing, and that one knows. */
function callsTo(name: string, code: string): string[][] {
  return [...code.matchAll(new RegExp(`(?<![.\\w])${name}\\(`, 'g'))].map(({ index }) => {
    const given = [''];
    let depth = 0;
    for (let at = index + name.length + 1; depth > 0 || code[at] !== ')'; at++) {
      const letter = code[at] ?? ')';
      if (letter === '(') depth++;
      if (letter === ')') depth--;
      if (letter === ',' && depth === 0) given.push('');
      else given[given.length - 1] += letter;
    }
    return given.map((one) => one.trim());
  });
}

/** What is raised to two. */
const squares = (code: string) =>
  callsTo('pow', code).flatMap(([base = '', power]) => (power === '2.0' ? [base] : []));

/** The ones that go from more to less: with numbers, or from something to a part of it. */
const backwards = (code: string) =>
  callsTo('smoothstep', code).filter(
    ([from = '', to = '']) =>
      Number(from) >= Number(to) ||
      to === '0.0' ||
      (to.startsWith(`${from} `) && /^(?:- |\* 0\.)/.test(to.slice(from.length + 1))),
  );

describe('shaders', () => {
  it('are found', () => {
    expect(files.length).toBeGreaterThan(40);
    expect(squares('a = pow(abs(b - c), 2.0) * pow(d, 1.5) + Math.pow(e, 2.0);')).toEqual([
      'abs(b - c)',
    ]);
    expect(
      backwards(
        'smoothstep(0.9, 0.1, x) + smoothstep(0.1, 0.9, max(a, b)) + smoothstep(a, a * 0.5, x)',
      ),
    ).toHaveLength(2);
  });

  // In GLSL the power of a negative number is whatever each graphics card likes: some of the ones of Android say that it
  // is not a number, and then what should shine is black
  it.each(files)('%s squares nothing that can be negative', (name) => {
    for (const base of squares(readFileSync(join(folder, name), 'utf8'))) {
      expect(base).toMatch(/^(?:abs|max|clamp|random)\(/);
    }
  });

  // The language only says what happens from less to more. The other way round works in most graphics cards, and the rest
  // may do as they like: `1.0 - smoothstep(less, more, x)` is the same in all of them. Those of the code are not GLSL
  it.each(files.filter((name) => name !== 'sky/moods.ts'))('%s fades from less to more', (name) => {
    expect(backwards(readFileSync(join(folder, name), 'utf8'))).toEqual([]);
  });
});
