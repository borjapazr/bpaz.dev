import { globSync, readFileSync } from 'node:fs';
import { basename, join, resolve } from 'node:path';

import { describe, expect, it } from 'vitest';

import { papers, veiledPapers } from '../theme/theme.ts';

/** Everything that a visitor reads. The instruments of the map have their own sizes. */
const slices = ['home', 'writing', 'about', 'making', 'connect', 'privacy', 'shared', 'assistant'];
const source = resolve(import.meta.dirname, '../..');
const styles = globSync(`{${slices.join(',')}}/**/*.css`, { cwd: source }).map((file) => ({
  file,
  text: readFileSync(join(source, file), 'utf8').replaceAll(/\/\*[\s\S]*?\*\//g, ''),
}));

/** The declarations that match and are not allowed, with where they are. */
const against = (what: RegExp, isAllowed: (value: string, file: string) => boolean): string[] =>
  styles.flatMap(({ file, text }) =>
    [...text.matchAll(what)]
      .map(([, value = '']) => value.trim())
      .filter((value) => !isAllowed(value, file))
      .map((value) => `${file}: ${value}`),
  );

/** `--word` is the one under each drawing of the bar, that two pieces share. */
const isLetter = (value: string): boolean =>
  /var\(--t\d\)|^var\(--word\)$|clamp\(|^inherit$|max\(16px/.test(value) ||
  /^[\d.]+em$/.test(value);
const isCorner = (value: string): boolean =>
  /^(?:(?:var\(--r\d\)|0)\s*)+$|^50%$|em$|^2px$/.test(value) || value.split(' ').length === 4;
/** The instruments of the map are also in here, and one of them has a jump of its own. */
const jumps = new Set(['350', '420', '620', '760', '761', '901', '1000', '1080']);
const pages = new Set(['home', 'writing', 'about', 'making', 'connect', 'privacy']);
/** In a mask black is not a colour: it is what is seen. And a drawing has its own. */
const isColour = (value: string, file: string): boolean =>
  value === '#000' || !pages.has(file.split('/')[0] ?? '');

/** How much red, green or blue there is in `#rrggbb`. */
const part = (colour: string, at: number): number => Number.parseInt(colour.slice(at, at + 2), 16);

describe('the design system is followed (WEB-24). See docs/design/system.md', () => {
  it('finds the styles', () => {
    expect(styles.length).toBeGreaterThan(20);
  });

  it('has seven sizes of letter, and titles that grow with the screen', () => {
    expect(against(/font-size:([^;]+);/g, isLetter)).toEqual([]);
    expect(against(/font:([^;]+);/g, (value) => isLetter(value) || !/\dpx/.test(value))).toEqual(
      [],
    );
  });

  it('has four corners, round ones and the ones made by hand', () => {
    expect(against(/border-radius:([^;]+);/g, isCorner)).toEqual([]);
  });

  it('tells the browser the same paper that the page has', () => {
    const { text } = styles.find(({ file }) => file.endsWith('global.css')) ?? { text: '' };
    const [light, dark] = [...text.matchAll(/--paper: (#[\da-f]+)/g)].map(([, colour]) => colour);
    expect(papers).toEqual({ light, dark });

    // And what it paints with a window open is that paper, as dark as the rest of the page
    const [, ink = '', share = ''] =
      /--veiled: color-mix\(in srgb, (#\w{6}) (\d+)%, var\(--paper\)\)/.exec(text) ?? [];
    const behind = (paper: string) =>
      `#${[1, 3, 5]
        .map(
          (at) => (part(ink, at) * Number(share) + part(paper, at) * (100 - Number(share))) / 100,
        )
        .map((value) => Math.round(value).toString(16).padStart(2, '0'))
        .join('')}`;
    expect(veiledPapers).toEqual({ light: behind(papers.light), dark: behind(papers.dark) });
  });

  it('jumps at the same widths', () => {
    expect(against(/width\s*[<>]=?\s*(\d+)px/g, (value) => jumps.has(value))).toEqual([]);
  });

  it('keeps nothing that nobody wears', () => {
    const code = globSync('**/*.{ts,tsx}', { cwd: source })
      .map((file) => readFileSync(join(source, file), 'utf8'))
      .filter((text) => text.includes('.module.css'));
    const unworn = globSync('**/*.module.css', { cwd: source }).flatMap((file) => {
      const wearers = code.filter((text) => text.includes(`/${basename(file)}'`)).join('\n');
      const rules = readFileSync(join(source, file), 'utf8')
        .replaceAll(/\/\*[\s\S]*?\*\//g, '')
        .replaceAll(/:global\([^)]*\)|url\([^)]*\)/g, '');
      const names = [...rules.matchAll(/\.([a-z][\w-]*)/gi)].map(([, name = '']) => name);
      return [...new Set(names)]
        .filter((name) => !wearers.includes(`'${name}'`))
        .map((name) => `${file}: ${name}`);
    });
    expect(unworn).toEqual([]);
  });

  it('takes the colours of a page by their name', () => {
    expect(against(/(#[\da-f]{3,8}\b|rgb\([^)]*\))/gi, isColour)).toEqual([]);
  });
});
