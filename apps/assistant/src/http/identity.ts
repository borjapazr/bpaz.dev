import { readVersion } from '@bpaz/contracts';

export const origin = 'https://bpaz.dev';

/** What the site says about itself to any agent. In one place, so that no card contradicts it. */
export const identity = {
  name: 'dev.bpaz/site',
  title: 'Borja Paz, software architect and AI builder',
  description:
    'What Borja Paz has published: his career, projects, articles and miniature Galicia.',
  /** The one of the site: who starts the image says it. The cards ask for a number, and without one this is none. */
  version: readVersion(process.env['VERSION']) ?? '0.0.0',
  websiteUrl: origin,
  icons: [{ src: `${origin}/favicon.svg`, mimeType: 'image/svg+xml', sizes: ['any'] }],
};
