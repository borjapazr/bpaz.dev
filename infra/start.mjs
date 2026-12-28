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

const { env } = process;
const port = Number(env.PORT ?? 3000);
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

/**
 * Browsers only listen to `Cross-Origin-Opener-Policy` over HTTPS or on this same computer. Anywhere else, such as
 * the phone of whoever is trying it on the wifi, they write an error in the console. Whoever is in front says how the
 * visitor came.
 */
const isTrusted = ({ headers }) =>
  headers['x-forwarded-proto'] === 'https' ||
  /^(?:localhost|127\.0\.0\.1)(?::|$)/.test(headers.host ?? '');

const door = createServer((asked, response) => {
  const address = (asked.url ?? '/').split('?')[0] ?? '/';
  const inside = request(
    {
      host: '127.0.0.1',
      port: isForJen(address) ? assistant.port : web.port,
      path: asked.url,
      method: asked.method,
      headers: asked.headers,
    },
    (answered) => {
      const headers = { ...answered.headers };
      if (!isTrusted(asked)) delete headers['cross-origin-opener-policy'];
      response.writeHead(answered.statusCode ?? 502, headers);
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
// Whoever opens the door and says nothing, or says it a letter at a time, does not keep it open for the rest
door.headersTimeout = 10_000;
door.requestTimeout = 20_000;
door.maxConnections = 2000;
door.listen(port, env.HOST ?? '0.0.0.0');
