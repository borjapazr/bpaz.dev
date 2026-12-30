import type { Locale } from '@bpaz/contracts';

/** Its own documentation, and the one in Spanish where there is one. */
type Address = string | { readonly es: string; readonly en: string };

/** What the site is made with, as its texts name it. */
const documentation: Readonly<Record<string, Address>> = {
  'TanStack Start': 'https://tanstack.com/start/latest/docs/framework/react/overview',
  'React 19': { es: 'https://es.react.dev', en: 'https://react.dev' },
  TypeScript: 'https://www.typescriptlang.org/docs/',
  OpenStreetMap: 'https://www.openstreetmap.org/about',
  'Terrain Tiles': 'https://registry.opendata.aws/terrain-tiles/',
  'Open-Meteo': 'https://open-meteo.com/',
  'Three.js': 'https://threejs.org/docs/',
  Python: { es: 'https://docs.python.org/es/3/', en: 'https://docs.python.org/3/' },
  Blender: 'https://docs.blender.org/api/current/',
  Mastra: 'https://mastra.ai/docs',
  WebMCP: 'https://webmachinelearning.github.io/webmcp/',
  MCP: 'https://modelcontextprotocol.io',
  A2A: 'https://a2a-protocol.org',
  'AG-UI': 'https://docs.ag-ui.com',
  A2UI: 'https://a2ui.org',
  Markdown: 'https://commonmark.org',
  'Claude Code': {
    es: 'https://code.claude.com/docs/es/overview',
    en: 'https://code.claude.com/docs/en/overview',
  },
};

const escaped = Object.keys(documentation)
  // The longest first: there is an MCP inside WebMCP
  .toSorted((one, other) => other.length - one.length)
  .map((name) => name.replaceAll('.', String.raw`\.`));
const names = new RegExp(`(${escaped.join('|')})`);

export interface Linked {
  readonly text: string;
  /** Where its documentation is, if this piece is the name of something. */
  readonly href?: string;
}

/** A text in pieces, where each thing that the site is made with leads to its documentation. */
export const withDocumentation = (text: string, locale: Locale): readonly Linked[] =>
  text
    .split(names)
    .filter((piece) => piece !== '')
    .map((piece) => {
      const address = documentation[piece];
      if (address === undefined) return { text: piece };
      if (typeof address === 'string') return { text: piece, href: address };
      return { text: piece, href: locale === 'en' ? address.en : address.es };
    });
