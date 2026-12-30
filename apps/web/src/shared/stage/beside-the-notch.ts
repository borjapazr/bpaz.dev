interface Screen {
  /** What the browser says that it is. */
  readonly agent: string;
  /** The long side of the phone, in pixels of the page. */
  readonly long: number;
  /** How wide the page has been laid out. */
  readonly page: number;
}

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

/** Tells it to the styles, for as long as the phone is like this. See `--beyond-start` in `global.css`. */
export function tellWhereTheNotchIs(): () => void {
  const root = document.documentElement;
  const look = () => {
    const isLying = matchMedia('(orientation: landscape)').matches;
    const { width, height } = screen;
    const is = {
      agent: navigator.userAgent,
      long: Math.max(width, height),
      page: root.clientWidth,
    };
    root.toggleAttribute('data-beside-the-notch', isLying && isBesideTheNotch(is));
  };
  look();
  addEventListener('resize', look);
  return () => {
    removeEventListener('resize', look);
  };
}
