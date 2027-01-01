/**
 * The address of a file of `public/blueprint`: the drawing behind the pages, and the pictures under its light. It says
 * which version it is of, so the browser keeps it for ever. See `build/version-of.ts`.
 */
export const planFile = (name: string): string =>
  `/blueprint/${name}?v=${import.meta.env['VITE_PLAN_VERSION']}`;
