import type { PerspectiveCamera, Scene, WebGLRenderer } from 'three';

import type { Pace } from '../domain/pace.ts';
import { createRehearsal } from '../domain/rehearsal.ts';
import type { Frame } from './camera/frame.ts';
import type { Due } from './due.ts';
import type { Painter } from './painter.ts';
import type { Hours } from './sky/hours.ts';

/** Seconds that a visitor waits for everything to be here. After that, the map opens with what there is. */
const patience = 10;
/** Dots of the picture for each one of the page, while nobody is looking. */
export const unseen = 0.25;

interface Options {
  readonly renderer: WebGLRenderer;
  readonly scene: Scene;
  readonly camera: PerspectiveCamera;
  readonly frame: Frame;
  readonly painter: Painter;
  readonly pace: Pace;
  readonly hours: Pick<Hours, 'arrive'>;
  readonly due: Due;
  /** Nobody sees it until all of it is here and it has been drawn. */
  readonly isWanted: boolean;
  /** Puts the camera where it is going to be looked at from. */
  readonly look: () => void;
  /** How much of the land is here. */
  readonly arrival: () => {
    readonly isEnough: boolean;
    readonly isAllHere: boolean;
    /** And it is also known how high everything is. */
    readonly isMeasured: boolean;
  };
  readonly onReady: () => void;
}

export interface Opening {
  /** Nobody sees the map yet. */
  readonly isOn: boolean;
  /** Pieces are still arriving, and it has not been drawn whole. */
  readonly isGathering: boolean;
  /** The card knows how to draw what is here from the beginning. Before that, drawing is the page stuck waiting for it. */
  readonly isWarm: boolean;
  /** In this frame it is going to look at what has just arrived, and there is no room for anything else that is heavy. */
  readonly isLooking: boolean;
  /** Something has arrived that the card has not seen yet. */
  hear(): void;
  /** One step more, in each frame until somebody sees the map. In milliseconds. */
  goOn(now: number): void;
}

/** What happens before the map is seen: it is looked at as it arrives, and rehearsed once all of it is here. */
export function createOpening({
  renderer,
  scene,
  camera,
  frame,
  painter,
  pace,
  hours,
  due,
  isWanted,
  look,
  arrival,
  onReady,
}: Options): Opening {
  const rehearsal = createRehearsal(isWanted);
  const began = performance.now();
  let isWarm = false;
  let hasNews = false;
  // It learns by itself, without stopping anybody
  void (async () => {
    await renderer.compileAsync(scene, camera);
    isWarm = true;
  })();

  const isLooking = () => rehearsal.isGathering && hasNews && isWarm;

  /** The rest lands while they look. */
  function openAsItIs(): void {
    rehearsal.leave();
    frame.fit(pace.sharpness);
    if (arrival().isEnough) onReady();
  }

  /** Small and with no shadows, for nobody: what has just arrived goes to the card now, and not all at the end. */
  function sketch(): void {
    hasNews = false;
    if (frame.isOld || renderer.getPixelRatio() !== unseen) frame.fit(unseen);
    look();
    const cost = painter.drawAndWait(false);
    if (!rehearsal.looked(cost)) return;
    // There is no card here, or as if there were none. Then it is better to see the map as it arrives, with no scene
    pace.expect(cost);
    openAsItIs();
  }

  /** The first drawing of all is the dearest: the textures travel to the card, and the shadows with them. */
  function rehearse(): void {
    hours.arrive();
    // Its shadows are as fine as they will be, and the picture is small: nobody is looking
    frame.fit(rehearsal.isFirst ? unseen : pace.sharpness);
    look();
    const isWithShadows = due.shadows;
    due.shadows = false;
    const cost = painter.drawAndWait(isWithShadows);
    if (!rehearsal.played(cost)) return;
    pace.expect(cost);
    onReady();
  }

  return {
    get isOn() {
      return rehearsal.isOn;
    },
    get isGathering() {
      return rehearsal.isGathering;
    },
    get isWarm() {
      return isWarm;
    },
    get isLooking() {
      return isLooking();
    },
    hear() {
      hasNews = true;
    },
    goOn(now) {
      const { isAllHere, isMeasured, isEnough } = arrival();
      if (isAllHere && isMeasured) {
        rehearse();
        return;
      }
      if (isLooking()) sketch();
      // On a slow network, a map with four towns is better than a drawing with a percentage
      const isTired = now - began > patience * 1000 && isEnough;
      if (isTired && !isAllHere) openAsItIs();
    },
  };
}
