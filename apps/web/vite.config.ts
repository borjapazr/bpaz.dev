import { resolve } from 'node:path';

import { tanstackStart } from '@tanstack/react-start/plugin/vite';
import react from '@vitejs/plugin-react';
import { nitro } from 'nitro/vite';
import { defineConfig } from 'vite';

import { compressWorld } from './build/compress-world.ts';
import { inProportion } from './build/in-proportion.ts';
import { nameMapCode } from './build/name-map-code.ts';
import { serveOwnLayer } from './build/serve-own-layer.ts';
import { versionOf } from './build/version-of.ts';
import { cacheAndSecurity } from './src/shared/headers.ts';
import { otherFiles, prerenderedPages } from './src/shared/i18n/prerendered-pages.ts';

export default defineConfig({
  define: {
    'import.meta.env.VITE_WORLD_VERSION': JSON.stringify(
      versionOf(resolve(import.meta.dirname, 'public/world')),
    ),
    'import.meta.env.VITE_PLAN_VERSION': JSON.stringify(
      versionOf(resolve(import.meta.dirname, 'public/blueprint')),
    ),
    'import.meta.env.VITE_TRAILER_VERSION': JSON.stringify(
      versionOf(resolve(import.meta.dirname, 'public/trailer')),
    ),
    // The one of the whole site is next to the folder, and is drawn with the others
    'import.meta.env.VITE_SHARE_VERSION': JSON.stringify(
      versionOf(resolve(import.meta.dirname, 'public/share')),
    ),
  },
  plugins: [
    serveOwnLayer(resolve(import.meta.dirname, '../..')),
    tanstackStart({
      // Pages are plain HTML files, made once. Only `/` needs a server, to choose the language
      prerender: {
        enabled: true,
        // The list has them all. Whoever follows links also finds the ones with a `?`, that are another way of
        // looking at a page that is already written, and puts them in the map of the site
        crawlLinks: false,
        failOnError: true,
        // It would add `/`, which is not a page
        autoStaticPathsDiscovery: false,
      },
      pages: [
        ...prerenderedPages,
        ...otherFiles.map((path) => ({ path, sitemap: { exclude: true } })),
        // A link to a file is not a page: it would be read as text and written over the good one
        {
          path: '/trailer/trailer.mp4',
          prerender: { enabled: false },
          sitemap: { exclude: true },
        },
      ],
      sitemap: { enabled: true, host: 'https://bpaz.dev' },
      importProtection: { behavior: 'error' },
    }),
    nitro({
      preset: 'node-server',
      routeRules: cacheAndSecurity,
      // What Caddy does in production
      devProxy: {
        '/api/**': 'http://localhost:3001',
        '/.well-known/**': 'http://localhost:3001',
      },
      compressPublicAssets: { brotli: true, gzip: true },
      hooks: {
        async 'vite:compile:before'({ options: { output } }) {
          await Promise.all([compressWorld(output.publicDir), nameMapCode(output.publicDir)]);
        },
      },
    }),
    react(),
  ],
  css: { postcss: { plugins: [inProportion] } },
  build: { target: 'es2024' },
  // The pages are written by asking this server for them. By its number: inside a container `localhost` is one address
  // for who listens and another one for who asks
  preview: { host: '127.0.0.1' },
});
