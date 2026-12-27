import { type Point, sheet } from './sheet.ts';
import type { Spot } from './spots.ts';

/** Which part of the sheet is in front, how close, and how much paper covers each side. */
export interface View {
  readonly focus: Point;
  readonly zoom: number;
  /** From 0, nothing covered, to 1. Text goes over the covered side. */
  readonly veilStart: number;
  readonly veilEnd: number;
  /** On a phone, how much the drawing keeps to the window that the page opens for it. */
  readonly window: number;
  /** On a computer, how much the focus goes to the middle of what the page leaves free. */
  readonly room: number;
  /** How much the drawing has the screen for itself, with no page on top. */
  readonly alone: number;
}

export const viewNames = [
  'overview',
  'sea',
  'hillfort',
  'arteixo',
  'lighthouse',
  'offing',
  'land',
  'stage',
] as const;
export type ViewName = (typeof viewNames)[number];

const textAtStart = { veilStart: 1, veilEnd: 0, window: 0, room: 0, alone: 0 } as const;

export const views: Record<ViewName, View> = {
  overview: { ...textAtStart, focus: { x: 1000, y: 500 }, zoom: 1, window: 1 },
  sea: { ...textAtStart, focus: { x: 560, y: 470 }, zoom: 1.5 },
  hillfort: { ...textAtStart, focus: { x: 1330, y: 560 }, zoom: 1.75, veilStart: 0, veilEnd: 1 },
  arteixo: { ...textAtStart, focus: { x: 1010, y: 350 }, zoom: 1.8 },
  lighthouse: { ...textAtStart, focus: { x: 850, y: 560 }, zoom: 2.1 },
  // Every buoy, with the lighthouse at the end
  offing: { ...textAtStart, focus: { x: 575, y: 485 }, zoom: 1.08, room: 1 },
  land: { ...textAtStart, focus: { x: 1300, y: 370 }, zoom: 1.45, room: 1 },
  stage: { ...textAtStart, focus: { x: 1000, y: 490 }, zoom: 1, veilStart: 0, alone: 1 },
};

/** The same page looking at something in particular. */
export function viewOfSpot({ at, zoom }: Pick<Spot, 'at' | 'zoom'>, page: View): View {
  return { ...page, focus: at, zoom, room: 1 };
}

export function isViewName(value: string | undefined): value is ViewName {
  return viewNames.some((name) => name === value);
}

const mix = (from: number, to: number, amount: number): number => from + (to - from) * amount;
const smooth = (amount: number): number => amount * amount * (3 - 2 * amount);

export function mixViews(from: View, to: View, amount: number): View {
  const t = smooth(Math.min(1, Math.max(0, amount)));
  return {
    window: mix(from.window, to.window, t),
    room: mix(from.room, to.room, t),
    alone: mix(from.alone, to.alone, t),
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

/** A gap between the texts of a page, in pixels from the top of the screen. */
export interface Opening {
  readonly centre: number;
  readonly height: number;
}

/** What the page leaves free for the drawing, on the screen, and how it is reached. */
export interface Free {
  /** Only on a phone. */
  readonly opening: Opening | null;
  /** The middle of the free side. Only on a computer. */
  readonly room: Point | null;
}
const nothingFree: Free = { opening: null, room: null };

/** What has to fit in the opening, on the sheet: from the lighthouse to the cathedral. */
const throughTheWindow = { focus: { x: 1090, y: 415 }, width: 760 } as const;
/** A phone with a long window shows more sky and more sea, and not the same from closer. */
const tallestWindow = 800;

/**
 * With no page on top: from the lighthouse to the antenna, the country from side to side. On a
 * phone, only as far as the cathedral, or everything would be too small.
 */
function placeAlone(width: number, height: number): Placement {
  const isWide = width > 760;
  const scale = isWide
    ? Math.max((width / sheet.width) * 1.02, (height / sheet.height) * 0.92)
    : width / throughTheWindow.width;
  const focus = isWide ? { x: 1070, y: 495 } : throughTheWindow.focus;
  return {
    scale,
    x: width / 2 - focus.x * scale,
    y: height * (isWide ? 0.5 : 0.46) - focus.y * scale,
  };
}

/** Where the sheet falls on the screen. `x` and `y` are the position of its top left corner. */
export function placeSheet(
  width: number,
  height: number,
  view: View,
  free: Free = nothingFree,
): Placement {
  const page = placeUnderPage(width, height, view, free);
  if (view.alone === 0) return page;
  const alone = placeAlone(width, height);
  return {
    scale: Math.exp(mix(Math.log(page.scale), Math.log(alone.scale), view.alone)),
    x: mix(page.x, alone.x, view.alone),
    y: mix(page.y, alone.y, view.alone),
  };
}

function placeUnderPage(
  width: number,
  height: number,
  view: View,
  { opening, room }: Free,
): Placement {
  const wide = width > 760;
  const fit = wide ? Math.min(2, Math.max(0.9, (1.55 * height) / width)) : 1.75;
  const scale = (height / fit / sheet.height) * view.zoom;
  const side = wide ? width * (0.5 + 0.14 * (view.veilStart - view.veilEnd)) : width / 2;
  const middle = height * (wide ? 0.5 : 0.74);
  const anchorX = wide && room ? mix(side, room.x, view.room) : side;
  const anchorY = wide && room ? mix(middle, room.y, view.room) : middle;
  if (wide || !opening) {
    return { scale, x: anchorX - view.focus.x * scale, y: anchorY - view.focus.y * scale };
  }
  const { focus } = throughTheWindow;
  const close = Math.max(width / throughTheWindow.width, opening.height / tallestWindow);
  const between = (from: number, to: number) => mix(from, to, view.window);
  const mixed = Math.exp(between(Math.log(scale), Math.log(close)));
  return {
    scale: mixed,
    x: anchorX - between(view.focus.x, focus.x) * mixed,
    y: between(anchorY, opening.centre) - between(view.focus.y, focus.y) * mixed,
  };
}
