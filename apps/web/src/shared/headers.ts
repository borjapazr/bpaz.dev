/**
 * Only this site can run code here, send data from here or put itself inside a frame.
 *
 * `unsafe-inline`: pages are files made beforehand, so their small scripts cannot carry a nonce.
 * The one of Cloudflare counts visits. Cloudflare puts it in the pages by itself, only on bpaz.dev, and it sends
 * what it counts to this same address: `connect-src` does not need anybody else.
 * `wasm-unsafe-eval` and `blob:`: the decoder of the pieces of the world.
 */
const contentSecurityPolicy = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval' https://static.cloudflareinsights.com",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "connect-src 'self' data: blob:",
  "worker-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join('; ');

const day = 86_400;

const cachedForever = { headers: { 'cache-control': `public, max-age=${365 * day}, immutable` } };
const cachedForADay = {
  headers: { 'cache-control': `public, max-age=${day}, stale-while-revalidate=${30 * day}` },
};

export const cacheAndSecurity = {
  '/**': {
    headers: {
      'content-security-policy': contentSecurityPolicy,
      'x-content-type-options': 'nosniff',
      'referrer-policy': 'strict-origin-when-cross-origin',
      'permissions-policy': 'camera=(), geolocation=(), microphone=(), payment=()',
      // Both together, and nobody else shares the memory of this page. With only the first one Safari complains in the
      // console. The only thing that comes from outside, the one that counts visits, says that anybody may have it
      'cross-origin-opener-policy': 'same-origin',
      'cross-origin-embedder-policy': 'require-corp',
    },
  },
  // Their names carry a hash of what is inside
  '/assets/**': cachedForever,
  // Their address says which version they are: `world/world-file.ts` and `shared/stage/plan-file.ts`
  '/world/**': cachedForever,
  '/blueprint/**': cachedForever,
  // The player asks for the version that there is, `shared/ui/trailer-file.ts`. Who comes by a link, for the one of today
  '/trailer/**': cachedForADay,
  // The recordings have a hash in their name, and their list does not
  '/sounds/**': cachedForever,
  '/sounds/list.json': { headers: { 'cache-control': 'no-cache' } },
  '/ahead.json': { headers: { 'cache-control': 'no-cache' } },
  // With nothing said, each browser keeps it for as long as it likes, and the site could not be installed
  '/*/site.webmanifest': { headers: { 'cache-control': 'no-cache' } },
} as const;
