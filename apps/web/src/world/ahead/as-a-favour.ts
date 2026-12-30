import type * as Ahead from './bring-ahead.ts';

/**
 * What comes ahead is a favour: its own code comes when it is going to be used, and if anything fails nobody is told.
 * Whoever needs those files asks for them again in their moment.
 */
export async function asAFavour(bring: (ahead: typeof Ahead) => Promise<void>): Promise<void> {
  try {
    await bring(await import('./bring-ahead.ts'));
  } catch {
    // Said above
  }
}
