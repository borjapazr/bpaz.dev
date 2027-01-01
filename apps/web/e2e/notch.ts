import type { Page } from '@playwright/test';

/** What a phone keeps for its camera and for the line at its foot, in pixels. */
export interface Notch {
  readonly left: number;
  readonly right: number;
  readonly bottom: number;
  /** Only without the bars of a browser: with them, the page begins under it. */
  readonly top?: number;
}

/** An iPhone 14 Pro lying down, with the bars of its browser. No browser of a computer has any of this. */
export const lyingDown = {
  safari: { size: [852, 331], notch: { left: 59, right: 59, bottom: 21 } },
  /** From 153 to 161 it lays the page beside the notch, and goes on saying how much it takes. */
  chrome: {
    size: [725, 331],
    notch: { left: 59, right: 0, bottom: 21 },
    agent:
      'Mozilla/5.0 (iPhone; CPU iPhone OS 26_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/160.0.8195.43 Mobile/15E148 Safari/604.1',
    screen: { width: 393, height: 852 },
  },
} as const;

/** The same phone in the hand, with the site installed. */
export const installed = {
  size: [393, 852],
  notch: { left: 0, right: 0, top: 59, bottom: 34 },
} as const;

/** Only Chromium can pretend it. */
export async function giveItANotch(
  page: Page,
  { left, right, bottom, top = 0 }: Notch,
): Promise<void> {
  const door = await page.context().newCDPSession(page);
  const most = { leftMax: left, rightMax: right, bottomMax: bottom, topMax: top };
  await door.send('Emulation.setSafeAreaInsetsOverride', {
    insets: { top, left, right, bottom, ...most },
  });
}
