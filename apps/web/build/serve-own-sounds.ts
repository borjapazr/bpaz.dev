import { createReadStream, existsSync } from 'node:fs';
import path from 'node:path';

import type { Plugin } from 'vite';

/**
 * The recordings of the map. Their licence lets this site play them and does not let anybody hand out
 * the files, so they are not in this repository: `tools/sound/record.ts` leaves them in `.private/sounds`,
 * and in production Caddy serves the same folder.
 */
export function serveOwnSounds(root: string): Plugin {
  const folder = path.join(root, '.private/sounds');
  return {
    name: 'serve-own-sounds',
    apply: 'serve',
    configureServer({ middlewares }) {
      middlewares.use('/sounds', (request, response, next) => {
        const name = path.basename((request.url ?? '').split('?')[0] ?? '');
        const file = path.join(folder, name);
        if (!/^[\da-z.-]+\.(?:json|mp3)$/.test(name) || !existsSync(file)) {
          next();
          return;
        }
        response.writeHead(200, {
          'content-type': name.endsWith('.json') ? 'application/json' : 'audio/mpeg',
          'cache-control': 'no-store',
        });
        createReadStream(file).pipe(response);
      });
    },
  };
}
