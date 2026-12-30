/**
 * What the image starts: the website, Jen, and one door for both. Whoever is outside only sees a port.
 *
 * - `/api` and `/.well-known` are for the assistant, and the rest is for the website.
 * - If any of the two falls, everything stops: whoever runs the container starts it again.
 *
 * It has no packages, and `tools/preview` uses it too: what is tried on a phone is what is deployed.
 */
import { spawn } from 'node:child_process';
import { createServer, request } from 'node:http';
import { connect } from 'node:net';
import { setTimeout as rest } from 'node:timers/promises';

const { env } = process;
const port = Number(env.PORT ?? 3000);
const web = {
  name: 'The website',
  file: env.WEB_FILE ?? 'web/server/index.mjs',
  port: port + 1000,
};
/** With an empty `ASSISTANT_FILE` nobody starts her: she is already running somewhere else, as when working. */
const assistant = {
  name: 'Jen',
  file: env.ASSISTANT_FILE ?? 'assistant/main.mjs',
  port: Number(env.ASSISTANT_PORT ?? port + 1001),
};

const ours = [web, assistant].filter(({ file }) => file !== '');
const running = ours.map(({ name, file, port: own }) => {
  const child = spawn(process.execPath, [file], {
    stdio: 'inherit',
    env: { ...env, PORT: String(own), HOST: '127.0.0.1' },
  });
  child.on('exit', (code, signal) => {
    if (!isStopping) console.error(`${name} has fallen (${signal ?? code}), and everything stops`);
    stop(code ?? 1);
  });
  return child;
});

let isStopping = false;
/** Nobody else comes in, whoever is inside is answered, and then the two of them go. */
function stop(code) {
  if (isStopping) return;
  isStopping = true;
  process.exitCode = code;
  door.close(leave);
  // Nobody waits for ever for a conversation that is still open
  setTimeout(leave, 3000).unref();
}
function leave() {
  for (const child of running) child.kill();
  setTimeout(() => process.exit(), 1000).unref();
}
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => stop(0));

const isForJen = (address) => /^\/(?:api|\.well-known)\//.test(address);

/**
 * Browsers only listen to `Cross-Origin-Opener-Policy`, and to the one that goes with it, over HTTPS or on this same
 * computer. Anywhere else, such as the phone of whoever is trying it on the wifi, they write an error in the console.
 * Whoever is in front says how the visitor came.
 */
const isTrusted = ({ headers }) =>
  headers['x-forwarded-proto'] === 'https' ||
  /^(?:localhost|127\.0\.0\.1)(?::|$)/.test(headers.host ?? '');

const door = createServer((asked, response) => {
  const address = (asked.url ?? '/').split('?')[0] ?? '/';
  const { name, port: behind } = isForJen(address) ? assistant : web;
  /** What has failed, and not to whom: that is what the page of privacy says. */
  const failed = (reason) => {
    console.error(`${name} has failed: ${asked.method} ${address}, ${reason}`);
  };
  const inside = request(
    {
      host: '127.0.0.1',
      port: behind,
      path: asked.url,
      method: asked.method,
      headers: asked.headers,
    },
    (answered) => {
      const headers = { ...answered.headers };
      if (!isTrusted(asked)) {
        delete headers['cross-origin-opener-policy'];
        delete headers['cross-origin-embedder-policy'];
      }
      const status = answered.statusCode ?? 502;
      if (status >= 500) failed(status);
      response.writeHead(status, headers);
      // As it comes: the words of Jen are not kept until the end
      answered.pipe(response);
    },
  );
  inside.on('error', (error) => {
    // Whoever has gone away has not failed
    if (!response.destroyed) failed(error.message);
    if (!response.headersSent) response.writeHead(502);
    response.end();
  });
  // Whoever goes away in the middle of an answer must not leave her talking to nobody
  response.on('close', () => inside.destroy());
  asked.pipe(inside);
});
// Whoever opens the door and says nothing, or says it a letter at a time, does not keep it open for the rest
door.headersTimeout = 10_000;
door.requestTimeout = 20_000;
door.maxConnections = 2000;

const answers = (own) =>
  new Promise((resolve) => {
    const knock = connect(own, '127.0.0.1', () => {
      knock.destroy();
      resolve(true);
    });
    knock.on('error', () => resolve(false));
  });
async function wakesUp({ port: own }) {
  // eslint-disable-next-line no-await-in-loop -- it knocks until somebody answers
  while (!(await answers(own))) await rest(50);
}
// Until there is somebody behind it, an open door only gives errors. Whoever is in front waits: see the `Caddyfile`
await Promise.all(ours.map(wakesUp));
if (!isStopping) door.listen(port, env.HOST ?? '0.0.0.0');
