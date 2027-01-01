/**
 * The number of a version, if that is what it is. The image also goes with other names, `latest` or the one of a commit,
 * and nobody would know what to do with them.
 */
export const readVersion = (name: unknown): string | null =>
  typeof name === 'string' && /^\d+\.\d+\.\d+$/.test(name) ? name : null;
