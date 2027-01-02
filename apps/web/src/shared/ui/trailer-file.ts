/**
 * The address of a file of `public/trailer`, with the version that it is of. They keep their name when they are made again,
 * and without this whoever had seen the old film, or was near somebody who had, got the old one for a day.
 */
export const trailerFile = (name: string): string =>
  `/trailer/${name}?v=${import.meta.env['VITE_TRAILER_VERSION']}`;
