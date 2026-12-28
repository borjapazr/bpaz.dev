import type { MomentOfDay, PlaceId } from '@bpaz/contracts';

/**
 * The guided visit. It goes round the map without coming back on itself: from the village to the
 * town, down to Vigo, up to Arteixo, out to the lighthouse and home by the south and the east. No
 * place is there twice, so the address of a place says at which stop somebody is.
 */
export const visitChapters = [
  { id: 'land', stops: ['frades', 'farm', 'hairdressers', 'house', 'horreo', 'ordes', 'workshop'] },
  { id: 'path', stops: ['vigo', 'santiago', 'inditex'] },
  { id: 'words', stops: ['lighthouse', 'harbour'] },
  { id: 'wander', stops: ['hillfort', 'furancho', 'antenna', 'fiesta', 'coruna'] },
] as const satisfies readonly { readonly id: string; readonly stops: readonly PlaceId[] }[];

type Chapter = (typeof visitChapters)[number];
export type ChapterId = Chapter['id'];
export type VisitStop = Chapter['stops'][number];

export const visitStops: readonly VisitStop[] = visitChapters.flatMap(({ stops }) => [...stops]);

/** Where it begins. */
export const firstStop = visitChapters[0].stops[0];

/** It begins at noon, and the evening falls on the way: some places are for the night. */
const hours: Partial<Record<VisitStop, MomentOfDay>> = {
  furancho: 'sunset',
  antenna: 'night',
  fiesta: 'night',
  coruna: 'sunrise',
};

export interface VisitStep {
  readonly place: VisitStop;
  readonly chapter: ChapterId;
  /** Which one of its chapter it is, from 1, and how many there are. */
  readonly number: number;
  readonly total: number;
  readonly moment: MomentOfDay;
  readonly before: VisitStop | null;
  readonly after: VisitStop | null;
}

/** Null when the visit does not go through there. */
export function visitStepAt(place: PlaceId | undefined): VisitStep | null {
  const index = visitStops.findIndex((stop) => stop === place);
  const stop = visitStops[index];
  const chapter = visitChapters.find(({ stops }) => stops.some((one) => one === stop));
  if (!stop || !chapter) return null;
  return {
    place: stop,
    chapter: chapter.id,
    number: chapter.stops.findIndex((one) => one === stop) + 1,
    total: chapter.stops.length,
    moment: hours[stop] ?? 'midday',
    before: visitStops[index - 1] ?? null,
    after: visitStops[index + 1] ?? null,
  };
}
