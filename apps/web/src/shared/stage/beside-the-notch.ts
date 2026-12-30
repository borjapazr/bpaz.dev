interface Screen {
  /** What the browser says that it is. */
  readonly agent: string;
  /** The long side of the phone, in pixels of the page. */
  readonly long: number;
  /** How wide the page has been laid out. */
  readonly page: number;
}

/** What every page asks of the browser. */
export const wholeScreen = 'width=device-width, initial-scale=1, viewport-fit=cover';

/** The versions with the fault. It is mended in the next one: https://chromium-review.googlesource.com/9011028 */
const [first, last] = [153, 161];
/** What Chrome keeps for its own buttons when the phone lies down takes less than this. With the notch too, more. */
const itsOwnButtons = 80;

/**
 * Chrome on an iPhone lying down puts the page beside the notch, although the page has asked for the whole screen, and
 * goes on telling how much the notch takes. What is read was moved away twice, and the map left a white strip.
 */
export function isBesideTheNotch({ agent, long, page }: Screen): boolean {
  const version = Number(/ CriOS\/(\d+)/.exec(agent)?.[1]);
  return version >= first && version <= last && long - page > itsOwnButtons;
}

/** Tells it to the styles. See `--beyond-start` in `global.css`. */
export function lookForTheNotch(): void {
  const root = document.documentElement;
  const { width, height } = screen;
  const isBeside =
    matchMedia('(orientation: landscape)').matches &&
    isBesideTheNotch({
      agent: navigator.userAgent,
      long: Math.max(width, height),
      page: root.clientWidth,
    });
  root.toggleAttribute('data-beside-the-notch', isBeside);
  // The map is wider than the page there, and a phone would make everything smaller for it to fit
  const meta = document.querySelector<HTMLMetaElement>('meta[name=viewport]');
  const wanted = isBeside ? `${wholeScreen}, minimum-scale=1` : wholeScreen;
  if (meta && meta.content !== wanted) meta.content = wanted;
}

/** For as long as the phone is turned one way and the other. */
export function followTheNotch(): () => void {
  lookForTheNotch();
  addEventListener('resize', lookForTheNotch);
  return () => {
    removeEventListener('resize', lookForTheNotch);
  };
}
