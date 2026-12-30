/** Pixels of the map that are out of what the browser says that is its screen, and are seen all the same. */
export interface Over {
  readonly above: number;
  readonly below: number;
}
const nothing: Over = { above: 0, below: 0 };
/** What the hour and the camera of a phone take, and the bar of Safari when it is as big as it gets. */
const standing: Over = { above: 72, below: 72 };
/** Lying down there is only a line at the foot, and its bar is at the top. */
const lying: Over = { above: 72, below: 24 };

/** The other browsers of an iPhone say their name, and their bars are of paint: nothing is seen under them. */
const ofPaint = /\b(?:CriOS|FxiOS|EdgiOS|OPiOS|OPT|GSA|DuckDuckGo|YaBrowser)\//;

/**
 * Safari on an iPhone has bars of glass. Under them, and under the hour, one sees what there is of the page, and it does
 * not count them as screen: the map ended where they began, and there were two strips of another colour.
 */
export function overOf(agent: string, isOfApple: boolean, isLying: boolean): Over {
  if (!isOfApple || ofPaint.test(agent)) return nothing;
  return isLying ? lying : standing;
}

export const overTheScreen = (): Over =>
  overOf(
    navigator.userAgent,
    CSS.supports('-webkit-touch-callout', 'none'),
    matchMedia('(orientation: landscape)').matches,
  );
