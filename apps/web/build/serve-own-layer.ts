import { createReadStream, existsSync } from 'node:fs';

import type { Plugin } from 'vite';

/**
 * A layer of the map that is only on this computer: a piece that is being made, or that is not going
 * to be published. It is served while working and never built, so it cannot travel by mistake.
 *
 * Put it in `.private/world/own.glb`, which Git does not look at.
 */
export function serveOwnLayer(root: string): Plugin {
  const file = `${root}/.private/world/own.glb`;
  return {
    name: 'serve-own-layer',
    apply: 'serve',
    configureServer({ middlewares }) {
      middlewares.use('/world/own.glb', (_request, response) => {
        if (!existsSync(file)) {
          response.writeHead(204).end();
          return;
        }
        response.writeHead(200, {
          'content-type': 'model/gltf-binary',
          'cache-control': 'no-store',
        });
        createReadStream(file).pipe(response);
      });
    },
  };
}
