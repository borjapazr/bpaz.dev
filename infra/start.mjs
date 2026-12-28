/**
 * What the image starts: the website, Jen, and one door for both. Whoever is outside only sees a port.
 *
 * - `/api` and `/.well-known` are for the assistant, and the rest is for the website.
 * - The recordings of the map are not in the image, because their licence does not let anybody hand them out.
 *   If there is a folder with them in `SOUNDS`, they are served, and without it the browser makes the sound.
 * - If any of the two falls, everything stops: whoever runs the container starts it again.
 *
 * It has no packages, and `tools/preview` uses it too: what is tried on a phone is what is deployed.
 */
import { spawn } from 'node:child_process';
import { createReadStream, existsSync } from 'node:fs';
import { createServer, request } from 'node:http';
import path from 'node:path';

const { env } = process;
const port = Number(env.PORT ?? 3000);
const sounds = env.SOUNDS ?? '/sounds';
const web = { file: env.WEB_FILE ?? 'web/server/index.mjs', port: port + 1000 };
/** With an empty `ASSISTANT_FILE` nobody starts her: she is already running somewhere else, as when working. */
const assistant = {
  file: env.ASSISTANT_FILE ?? 'assistant/main.mjs',
  port: Number(env.ASSISTANT_PORT ?? port + 1001),
};

const running = [web, assistant]
  .filter(({ file }) => file !== '')
  .map(({ file, port: own }) => {
    const child = spawn(process.execPath, [file], {
      stdio: 'inherit',
      env: { ...env, PORT: String(own), HOST: '127.0.0.1' },
    });
    child.on('exit', (code) => {
      stop(code ?? 1);
    });
    return child;
  });

let isStopping = false;
function stop(code) {
  if (isStopping) return;
  isStopping = true;
  for (const child of running) child.kill();
  process.exitCode = code;
  door.close();
  // Nobody waits for ever for a conversation that is still open
  setTimeout(() => process.exit(), 3000).unref();
}
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => stop(0));

const isForJen = (address) => /^\/(?:api|\.well-known)\//.test(address);

/** One of the recordings, if it is there. Their names have a hash, except for the one of the list. */
function sendSound(address, response) {
  const file = path.join(sounds, path.basename(address));
  if (!/^\/sounds\/[\da-z.-]+\.(?:json|mp3)$/.test(address) || !existsSync(file)) return false;
  const isList = file.endsWith('.json');
  response.writeHead(200, {
    'content-type': isList ? 'application/json' : 'audio/mpeg',
    'cache-control': isList ? 'no-cache' : 'public, max-age=31536000, immutable',
    'x-content-type-options': 'nosniff',
  });
  createReadStream(file).pipe(response);
  return true;
}

const door = createServer((asked, response) => {
  const address = (asked.url ?? '/').split('?')[0] ?? '/';
  if (sendSound(address, response)) return;
  const inside = request(
    {
      host: '127.0.0.1',
      port: isForJen(address) ? assistant.port : web.port,
      path: asked.url,
      method: asked.method,
      headers: asked.headers,
    },
    (answered) => {
      response.writeHead(answered.statusCode ?? 502, answered.headers);
      // As it comes: the words of Jen are not kept until the end
      answered.pipe(response);
    },
  );
  inside.on('error', () => {
    if (!response.headersSent) response.writeHead(502);
    response.end();
  });
  // Whoever goes away in the middle of an answer must not leave her talking to nobody
  response.on('close', () => inside.destroy());
  asked.pipe(inside);
});
door.listen(port, env.HOST ?? '0.0.0.0');
