/**
 * The address of a file of `public/world`. It says which version of the map it is of, so the browser keeps it
 * for ever and a second visit asks for nothing. See `build/version-of.ts`.
 */
export const worldFile = (name: string): string =>
  `/world/${name}?v=${import.meta.env['VITE_WORLD_VERSION']}`;
