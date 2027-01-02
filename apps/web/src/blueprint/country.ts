import type { SpotId } from '@bpaz/contracts';

import { drawingSeconds } from './domain/pen.ts';
import { openSea, roomForTheSea, type Point, type SheetName, sheets } from './domain/sheet.ts';
import { closeUps, frameOf, type Spot, type Square } from './domain/spots.ts';
import type { Strokes } from './domain/strokes.ts';
import { detail, tiles, tilesUnder, unnoticed } from './domain/tiles.ts';
import type { Placement } from './domain/view.ts';
import type { Picture } from './draw-light.ts';
import {
  buildPaths,
  clearPaper,
  drawFinished,
  drawGrowth,
  type LinePaper,
  putUnderneath,
  throwAway,
  uncover,
  type Underneath,
} from './draw-lines.ts';
import { loadCloseUp, loadStrokes, loadTile, loadWorldPicture } from './load-sheet.ts';

type DrawnName = SheetName | 'sea';

interface DrawnSheet {
  readonly name: DrawnName;
  readonly strokes: Strokes;
  readonly paths: readonly Path2D[];
  readonly growth: Float32Array;
  readonly startedAt: number;
}

/** The second sheet arrives when somebody is already looking that way: more pencils at once. */
const haste: Readonly<Record<DrawnName, number>> = { home: 1, east: 2, sea: 1 };
const names = ['home', 'east'] as const satisfies readonly SheetName[];

/** How big the usual close-up is. The big one is for a screen that asks for more. */
const closeUpPixels = 1000;
/** Pieces in detail that are kept at once. With more, the graphics card would be full of places that nobody looks at. */
const mostKept = 9;

/** Where the light is, in units of the sheet, and how many pixels of the screen each unit takes. */
export interface Look {
  readonly spot: Spot | null;
  readonly centre: Point;
  readonly radius: number;
  readonly density: number;
  /** On its way it only crosses things: what is worth bringing is where it stops. */
  readonly isStill: boolean;
}

/** The whole country, in sheets that arrive when they are looked at. */
export interface Country {
  bring(name: SheetName): Promise<void>;
  /** Whatever can be seen from here and has not arrived yet. */
  bringInSight(placement: Placement, width: number, margin: number): void;
  /** What is going to be seen in a moment: it travels while the drawing gets there. */
  prepare(spot: Spot, density: number): void;
  draw(paper: LinePaper, placement: Placement, now: number, again: boolean): void;
  /** What the light can show: the coloured sheets, the pieces in detail and, on top, the close-up of what it looks for. */
  picturesFor(look: Look): readonly Picture[];
  /** Lets go of its pictures. The ones that are looked at again come back from the cache of the browser. */
  rest(): void;
}

export function createCountry(
  calm: boolean,
  signal: AbortSignal,
  forget: (image: ImageBitmap) => void,
): Country {
  const drawn = new Map<DrawnName, DrawnSheet>();
  const coloured = new Map<SheetName | SpotId, Picture>();
  const inDetail = new Map<string, Picture>();
  const asked = new Set<string>();

  /** Decoration that does not arrive is not missed, and only who works on it has to know. */
  const once = async (key: string, load: () => Promise<void>): Promise<void> => {
    if (asked.has(key)) return;
    asked.add(key);
    try {
      await load();
    } catch (error) {
      if (import.meta.env.DEV && !signal.aborted) console.warn(error);
    }
  };

  const bring = (name: DrawnName) =>
    once(name, async () => {
      const strokes = await loadStrokes(name, signal);
      drawn.set(name, {
        name,
        strokes,
        paths: buildPaths(strokes),
        growth: new Float32Array(strokes.count),
        startedAt: performance.now(),
      });
    });
  const colour = (name: SheetName) =>
    once(`colour ${name}`, async () => {
      const { from, to } = sheets[name];
      const image = await loadWorldPicture(name, signal);
      const since = performance.now();
      coloured.set(name, { image, x: from, y: 0, width: to - from, height: 1000, since });
    });
  const comeCloser = (spot: Spot, isBig: boolean) =>
    once(`closer ${spot.id}`, async () => {
      const image = await loadCloseUp(spot.picture, isBig, signal);
      const { x, y, side } = frameOf(spot);
      const since = performance.now();
      coloured.set(spot.id, { image, x, y, width: side, height: side, since });
    });
  const detailOf = (id: string) =>
    once(`detail ${id}`, async () => {
      const image = await loadTile(id, signal);
      const tile = tiles.find((other) => other.id === id);
      if (!tile) return;
      for (const [oldest, { image: old }] of inDetail) {
        if (inDetail.size < mostKept) break;
        inDetail.delete(oldest);
        asked.delete(`detail ${oldest}`);
        forget(old);
      }
      inDetail.set(id, { image, ...tile, since: performance.now() });
    });

  /** The pieces that are under the light, for a screen that shows more than what the sheet has. */
  const closeTo = ({ spot, centre, radius, density, isStill }: Look): readonly Picture[] => {
    if (density < detail.sheet * unnoticed || isThrifty()) return [];
    const under = tilesUnder(centre, radius);
    const isCovered =
      spot !== null && coloured.has(spot.id) && isInside(frameOf(spot), centre, radius);
    if (isStill && !isCovered) for (const { id } of under) void detailOf(id);
    return under.flatMap(({ id }) => {
      const picture = inDetail.get(id);
      if (!picture) return [];
      // The last one to be seen is the last one to go
      inDetail.delete(id);
      inDetail.set(id, picture);
      return picture;
    });
  };

  /** What the pen uncovers, and of which sheets it is. It is there only while something is being drawn. */
  let underneath: Underneath | null = null;
  let isOf = '';
  /** The hand has stopped, or it has to begin on papers of another size. */
  const clearTheTable = (): void => {
    if (underneath) throwAway(underneath);
    underneath = null;
  };
  /** All that is in sight as it will be, and nothing of it uncovered. */
  const layOut = (paper: LinePaper, here: readonly DrawnSheet[], placement: Placement): void => {
    const { width, height } = paper.context.canvas;
    const was = underneath?.pen.context.canvas;
    if (was?.width !== width || was.height !== height) {
      clearTheTable();
      underneath = putUnderneath(paper);
    }
    if (!underneath) return;
    const { finished, pen } = underneath;
    for (const hidden of [finished, pen]) clearPaper(hidden);
    for (const { paths, growth } of here) {
      drawFinished({ ...finished, ink: paper.ink }, paths, placement);
      growth.fill(0);
    }
  };

  let inSight: readonly SheetName[] = ['home'];
  let isSeaInSight = false;
  return {
    bring,
    bringInSight({ x, scale }, width, margin) {
      inSight = names.filter((name) => {
        const { from, to } = sheets[name];
        return x + from * scale < width && x + to * scale > 0;
      });
      for (const name of inSight) void bring(name);
      // It comes after the country, which is what everybody has come to see
      isSeaInSight =
        margin > roomForTheSea &&
        x + openSea.to * scale > 0 &&
        x + openSea.from * scale < width &&
        drawn.has('home');
      if (isSeaInSight) void bring('sea');
    },
    prepare(spot, density) {
      const name = spot.at.x > sheets.home.to ? 'east' : 'home';
      void bring(name);
      void colour(name);
      if (!closeUps.includes(spot.id)) return;
      void comeCloser(
        spot,
        density > (closeUpPixels / frameOf(spot).side) * unnoticed && !isThrifty(),
      );
    },
    draw(paper, placement, now, again) {
      const seconds = (sheet: DrawnSheet) => ((now - sheet.startedAt) / 1000) * haste[sheet.name];
      const isDone = (sheet: DrawnSheet) => calm || seconds(sheet) >= drawingSeconds;
      const shown: readonly DrawnName[] = isSeaInSight ? ['sea', ...inSight] : inSight;
      const here = shown.flatMap((name) => drawn.get(name) ?? []);
      const whose = here.map(({ name }) => name).join();
      const isAnother = again || whose !== isOf;
      isOf = whose;
      const isGrowing = !here.every(isDone);
      if (isGrowing && isAnother) layOut(paper, here, placement);
      if (!isGrowing || !underneath) {
        // The last stroke is a good moment to paint all of it again, clean. And with no room for what is underneath, it
        // is there from the beginning
        if (isAnother || underneath) {
          clearPaper(paper);
          for (const { paths } of here) drawFinished(paper, paths, placement);
        }
        clearTheTable();
        return;
      }
      const { pen } = underneath;
      const grown = here.map((sheet) =>
        drawGrowth(pen, sheet.strokes, placement, seconds(sheet), sheet.growth),
      );
      if (isAnother || grown.includes(true)) uncover(paper, underneath);
    },
    picturesFor(look) {
      for (const name of inSight) void colour(name);
      const sheetsHere = inSight.flatMap((name) => coloured.get(name) ?? []);
      // What is seen closer is a square, and with nothing around it its edges would be seen
      if (sheetsHere.length === 0) return [];
      const closer = look.spot && coloured.get(look.spot.id);
      return [...sheetsHere, ...closeTo(look), ...(closer ? [closer] : [])];
    },
    rest() {
      for (const { image } of [...coloured.values(), ...inDetail.values()]) image.close();
      coloured.clear();
      inDetail.clear();
      clearTheTable();
      // What is drawn with lines weighs nothing, and it stays
      for (const key of asked) if (key.includes(' ')) asked.delete(key);
    },
  };
}

function isInside({ x, y, side }: Square, centre: Point, radius: number): boolean {
  return (
    centre.x - radius > x &&
    centre.x + radius < x + side &&
    centre.y - radius > y &&
    centre.y + radius < y + side
  );
}

/** Whoever pays for each byte, or waits for it, sees the same with less detail. */
function isThrifty(): boolean {
  const { connection } = navigator as Navigator & {
    readonly connection?: { readonly saveData?: boolean; readonly effectiveType?: string };
  };
  return connection?.saveData === true || /2g|3g/.test(connection?.effectiveType ?? '');
}
