export const origin = 'https://bpaz.dev';

/** What the site says about itself to any agent. In one place, so that no card contradicts it. */
export const identity = {
  name: 'dev.bpaz/site',
  title: 'Borja Paz, software architect and AI builder',
  description:
    'What Borja Paz has published: his career, projects, articles and miniature Galicia.',
  version: '1.0.0',
  websiteUrl: origin,
  icons: [{ src: `${origin}/favicon.svg`, mimeType: 'image/svg+xml', sizes: ['any'] }],
};
