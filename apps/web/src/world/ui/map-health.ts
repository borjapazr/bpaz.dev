import { z } from 'zod';

import { beginsLight, type Loss, type WayBack, wayBack } from '../domain/losses.ts';

/** The last times that the card was taken away, in this browser. */
const lossesKey = 'map-losses';
/** The map is open in this tab. A page that begins and finds it written is the one that comes after another that died. */
const openKey = 'map-open';
const kept = 4;

const lossesSchema = z.array(z.object({ at: z.number(), wasSeen: z.boolean() })).catch([]);

function read(): readonly Loss[] {
  try {
    return lossesSchema.parse(JSON.parse(localStorage.getItem(lossesKey) ?? '[]'));
  } catch {
    return [];
  }
}

function write(losses: readonly Loss[]): void {
  try {
    localStorage.setItem(lossesKey, JSON.stringify(losses.slice(-kept)));
  } catch {
    // Then each page finds out by itself
  }
}

/** What is written while the map is on the screen, and taken away when it is left as it should be. */
function mark(isOpen: boolean): void {
  try {
    if (isOpen) sessionStorage.setItem(openKey, 'true');
    else sessionStorage.removeItem(openKey);
  } catch {
    // Nobody will know that a page died, and it begins as always
  }
}

/**
 * Whether the page that was here before died with the map open. The browser loads it again by itself, and it says so. A tab
 * that has been copied has the same notes, and it has not died.
 */
function hasDied(): boolean {
  try {
    const [navigation] = performance.getEntriesByType('navigation');
    const isBack =
      navigation instanceof PerformanceNavigationTiming && navigation.type === 'reload';
    return isBack && sessionStorage.getItem(openKey) !== null;
  } catch {
    return false;
  }
}

const look = (): void => {
  mark(!document.hidden);
};
/** A page that is left, or loaded again, says goodbye. One that dies does not. */
const leave = (): void => {
  mark(false);
};

/**
 * How the map has gone in this browser. A phone that needs room takes the card away from the map, or closes the page with
 * all of it, and in both cases what cannot be done is to begin again as if nothing had happened. Nothing of this leaves
 * the browser.
 */
export const mapHealth = {
  /** How it has to begin. */
  begin(): WayBack {
    const isAfterADeath = hasDied();
    mark(false);
    if (isAfterADeath) return mapHealth.lost(true);
    return beginsLight(read(), Date.now()) ? 'lighter' : 'as-it-was';
  },
  lost(wasSeen: boolean): WayBack {
    const [before, loss] = [read(), { at: Date.now(), wasSeen }];
    write([...before, loss]);
    return wayBack(before, loss);
  },
  /** Writes down that it is open while somebody is looking at it. Gives back how to stop. */
  watch(): () => void {
    look();
    document.addEventListener('visibilitychange', look);
    addEventListener('pagehide', leave);
    return () => {
      document.removeEventListener('visibilitychange', look);
      removeEventListener('pagehide', leave);
      leave();
    };
  },
};
