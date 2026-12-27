/** A text of the page, in pixels from its top. */
export interface Text {
  readonly top: number;
  readonly bottom: number;
}

export interface Reader {
  /** How much has been scrolled, and how much can be. */
  readonly scrolled: number;
  readonly most: number;
  /** Of the screen. */
  readonly height: number;
}

/**
 * The line where the eyes are. It goes down the screen while the page goes up, or the first and the
 * last text of a page would never have their turn.
 */
export function readingLine({ scrolled, most, height }: Reader): number {
  const progress = most > 0 ? Math.min(1, Math.max(0, scrolled / most)) : 0;
  return scrolled + height * (0.34 + 0.42 * progress);
}

/** Which text is being read: the one on the line or, between two, the closest. -1 when none is near. */
export function readNow(texts: readonly Text[], reader: Reader): number {
  const line = readingLine(reader);
  const away = texts.map(({ top, bottom }) => Math.max(0, top - line, line - bottom));
  const closest = Math.min(...away);
  return closest < reader.height * 0.3 ? away.indexOf(closest) : -1;
}
