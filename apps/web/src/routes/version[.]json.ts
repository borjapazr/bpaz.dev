import { readVersion } from '@bpaz/contracts';
import { createFileRoute } from '@tanstack/react-router';

/**
 * Which version this is. The image is built and tried before it has a number, and the number is the name that it gets
 * afterwards: only who starts it knows.
 */
export const Route = createFileRoute('/version.json')({
  server: {
    handlers: {
      GET: () =>
        Response.json(
          { version: readVersion(process.env['VERSION']) },
          { headers: { 'cache-control': 'no-cache' } },
        ),
    },
  },
});
