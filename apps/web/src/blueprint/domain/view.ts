import { type Point, sheet } from './sheet.ts';

/** Which part of the sheet is in front, how close, and how much paper covers each side. */
export interface View {
  readonly focus: Point;
  readonly zoom: number;
  /** From 0, nothing covered, to 1. Text goes over the covered side. */
  readonly veilStart: number;
  readonly veilEnd: number;
}

export const viewNames = [
  'overview',
  'sea',
  'hillfort',
  'arteixo',
  'lighthouse',
  'buoys',
  'land',
] as const;
export type ViewName = (typeof viewNames)[number];

export const views: Record<ViewName, View> = {
  overview: { focus: { x: 1000, y: 500 }, zoom: 1, veilStart: 1, veilEnd: 0 },
  sea: { focus: { x: 560, y: 470 }, zoom: 1.5, veilStart: 1, veilEnd: 0 },
  hillfort: { focus: { x: 1330, y: 560 }, zoom: 1.75, veilStart: 0, veilEnd: 1 },
  arteixo: { focus: { x: 1010, y: 350 }, zoom: 1.8, veilStart: 1, veilEnd: 0 },
  lighthouse: { focus: { x: 850, y: 560 }, zoom: 2.1, veilStart: 1, veilEnd: 0 },
  buoys: { focus: { x: 480, y: 480 }, zoom: 1.9, veilStart: 1, veilEnd: 0 },
  land: { focus: { x: 1300, y: 370 }, zoom: 1.45, veilStart: 1, veilEnd: 0 },
};

export function isViewName(value: string | undefined): value is ViewName {
  return viewNames.some((name) => name === value);
}

const mix = (from: number, to: number, amount: number): number => from + (to - from) * amount;
const smooth = (amount: number): number => amount * amount * (3 - 2 * amount);

export function mixViews(from: View, to: View, amount: number): View {
  const t = smooth(Math.min(1, Math.max(0, amount)));
  return {
    focus: { x: mix(from.focus.x, to.focus.x, t), y: mix(from.focus.y, to.focus.y, t) },
    // Zoom is a proportion: mixing it as such keeps the speed even
    zoom: Math.exp(mix(Math.log(from.zoom), Math.log(to.zoom), t)),
    veilStart: mix(from.veilStart, to.veilStart, t),
    veilEnd: mix(from.veilEnd, to.veilEnd, t),
  };
}

export interface Milestone {
  readonly view: ViewName;
  /** Centre of the section, in pixels from the top of the page. */
  readonly centre: number;
}

/** The view for a scroll position: one smooth walk through the sections, with no jumps. */
export function viewAt(milestones: readonly Milestone[], centre: number): View {
  const [first] = milestones;
  if (!first) return views.overview;
  const next = milestones.findIndex((milestone) => milestone.centre > centre);
  if (next === 0) return views[first.view];
  const before = milestones[next === -1 ? milestones.length - 1 : next - 1] ?? first;
  const after = milestones[next];
  if (!after) return views[before.view];
  return mixViews(
    views[before.view],
    views[after.view],
    (centre - before.centre) / (after.centre - before.centre),
  );
}

export interface Placement {
  readonly scale: number;
  readonly x: number;
  readonly y: number;
}

/** Where the sheet falls on the screen. `x` and `y` are the position of its top left corner. */
export function placeSheet(width: number, height: number, view: View): Placement {
  const wide = width > 760;
  const fit = wide ? Math.min(2, Math.max(0.9, (1.55 * height) / width)) : 1.75;
  const scale = (height / fit / sheet.height) * view.zoom;
  const anchorX = width * (wide ? mix(0.5, 0.5 + 0.14 * (view.veilStart - view.veilEnd), 1) : 0.5);
  const anchorY = height * (wide ? 0.5 : 0.74);
  return { scale, x: anchorX - view.focus.x * scale, y: anchorY - view.focus.y * scale };
}
