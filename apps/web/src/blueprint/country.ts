import type { SpotId } from '@bpaz/contracts';

import { drawingSeconds } from './domain/pen.ts';
import { type SheetName, sheets } from './domain/sheet.ts';
import { closeUps, frameOf, type Spot } from './domain/spots.ts';
import type { Strokes } from './domain/strokes.ts';
import type { Placement } from './domain/view.ts';
import type { Picture } from './draw-light.ts';
import { buildPaths, clearPaper, drawFinished, drawGrowth, type LinePaper } from './draw-lines.ts';
import { loadCloseUp, loadStrokes, loadWorldPicture } from './load-sheet.ts';

interface DrawnSheet {
  readonly name: SheetName;
  readonly strokes: Strokes;
  readonly paths: readonly Path2D[];
  readonly growth: Float32Array;
  readonly startedAt: number;
  finished: boolean;
}

/** The second sheet arrives when somebody is already looking that way: more pencils at once. */
const haste: Readonly<Record<SheetName, number>> = { home: 1, east: 2 };
const names = ['home', 'east'] as const satisfies readonly SheetName[];

/** The whole country, in sheets that arrive when they are looked at. */
export interface Country {
  bring(name: SheetName): Promise<void>;
  /** Whatever can be seen from here and has not arrived yet. */
  bringInSight(placement: Placement, width: number): void;
  /** What is going to be seen in a moment: it travels while the drawing gets there. */
  prepare(spot: Spot): void;
  draw(paper: LinePaper, placement: Placement, now: number, again: boolean): void;
  /** What the light can show: the coloured sheets and, on top, the close-up of what it looks for. */
  picturesFor(spot: Spot | null): readonly Picture[];
  drop(): void;
}

export function createCountry(calm: boolean, signal: AbortSignal): Country {
  const drawn = new Map<SheetName, DrawnSheet>();
  const coloured = new Map<SheetName | SpotId, Picture>();
  const asked = new Set<string>();

  /** Decoration that does not arrive is not missed, and nobody has to know. */
  const once = async (key: string, load: () => Promise<void>): Promise<void> => {
    if (asked.has(key)) return;
    asked.add(key);
    try {
      await load();
    } catch (error) {
      if (!signal.aborted) console.warn(error);
    }
  };

  const bring = (name: SheetName) =>
    once(name, async () => {
      const strokes = await loadStrokes(name, signal);
      drawn.set(name, {
        name,
        strokes,
        paths: buildPaths(strokes),
        growth: new Float32Array(strokes.count),
        startedAt: performance.now(),
        finished: false,
      });
    });
  const colour = (name: SheetName) =>
    once(`colour ${name}`, async () => {
      const { from, to } = sheets[name];
      const image = await loadWorldPicture(name, signal);
      coloured.set(name, { image, x: from, y: 0, width: to - from, height: 1000 });
    });
  const comeCloser = (spot: Spot) =>
    once(`closer ${spot.id}`, async () => {
      const image = await loadCloseUp(spot.id, signal);
      const { x, y, side } = frameOf(spot);
      coloured.set(spot.id, { image, x, y, width: side, height: side });
    });

  let inSight: readonly SheetName[] = ['home'];
  return {
    bring,
    bringInSight({ x, scale }, width) {
      inSight = names.filter((name) => {
        const { from, to } = sheets[name];
        return x + from * scale < width && x + to * scale > 0;
      });
      for (const name of inSight) void bring(name);
    },
    prepare(spot) {
      const name = spot.at.x > sheets.home.to ? 'east' : 'home';
      void bring(name);
      void colour(name);
      if (closeUps.includes(spot.id)) void comeCloser(spot);
    },
    draw(paper, placement, now, again) {
      const seconds = (sheet: DrawnSheet) => ((now - sheet.startedAt) / 1000) * haste[sheet.name];
      const isDone = (sheet: DrawnSheet) => calm || seconds(sheet) >= drawingSeconds;
      const here = inSight.flatMap((name) => drawn.get(name) ?? []);
      // The last stroke of a sheet is a good moment to paint it again, clean
      const from = again || here.some((sheet) => !sheet.finished && isDone(sheet));
      if (from) clearPaper(paper);
      for (const sheet of here) {
        if (isDone(sheet)) {
          if (from) drawFinished(paper, sheet.paths, placement);
          sheet.finished = true;
        } else {
          if (from) sheet.growth.fill(0);
          drawGrowth(paper, sheet.strokes, placement, seconds(sheet), sheet.growth);
        }
      }
    },
    picturesFor(spot) {
      for (const name of inSight) void colour(name);
      const closer = spot && coloured.get(spot.id);
      return [...inSight.flatMap((name) => coloured.get(name) ?? []), ...(closer ? [closer] : [])];
    },
    drop() {
      for (const { image } of coloured.values()) image.close();
    },
  };
}
