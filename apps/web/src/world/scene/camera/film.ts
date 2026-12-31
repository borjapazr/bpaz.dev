import type { CameraView } from '@bpaz/map-data';

import { flyBetween } from '../../domain/camera.ts';
import type { Daylight } from '../../domain/hours.ts';
import type { Screen, Shot } from '../../domain/life/ride-shots.ts';
import type { Score, ScoreId } from '../../domain/soundscape.ts';
import type { Hours, SkyChoice } from '../sky/hours.ts';
import type { Helm } from './steer.ts';

/** A scene of the map that the camera follows by itself, until it is over or somebody takes the map. */
export interface Film {
  /** What is seen now. Null when it is over. */
  shot(screen: Screen): Shot | null;
  /** Its hour. Without one it is a night with a full moon. */
  readonly sky?: Partial<SkyChoice>;
  readonly score?: ScoreId;
}

export interface Cinema {
  readonly isOn: boolean;
  /** How many times nearer the lens brings what it looks at. */
  readonly zoom: number;
  /** What has to be playing, if the sound is on. */
  readonly score: Score | null;
  begin(film: Film): void;
  /** Somebody has taken the map, or goes somewhere else: they stay where they are. */
  leave(): void;
  /** Moves the camera to where it is seen from. True while there is something to see. */
  update(elapsed: number): boolean;
}

interface Options {
  readonly helm: Pick<Helm, 'view' | 'flyTo'>;
  readonly hours: Pick<Hours, 'choice' | 'choose' | 'daylight' | 'mood'>;
  readonly isTall: () => boolean;
}

/** Seconds from where the visitor was to the first shot. After it there are cuts, as in the cinema. */
const goesIn = 1.8;
/** A night with a full moon, before midnight: the moon is low then. In July one has to wait for it. */
const nightOf = ({ sets }: Daylight) =>
  ({ hour: Math.max(22.6, sets + 1.3), weather: 'clear', moon: 0.5 }) as const;

/** Shows the scenes of the map: it brings the night, moves the camera and leaves everything as it was. */
export function createCinema({ helm, hours, isTall }: Options): Cinema {
  let film: Film | null = null;
  let from: CameraView = helm.view;
  let before: Hours['choice'] = hours.choice;
  let asked: Hours['choice'] = before;
  let since = 0;
  let zoom = 1;

  function end(): void {
    film = null;
    // Unless they have asked for another hour in the meantime
    if (hours.choice === asked) hours.choose(before);
  }
  return {
    get isOn() {
      return film !== null;
    },
    get zoom() {
      return zoom;
    },
    get score() {
      return film?.score ? { id: film.score, since, from: null } : null;
    },
    begin(next) {
      if (!film) {
        from = helm.view;
        before = hours.choice;
        hours.choose(next.sky ?? nightOf(hours.daylight));
        asked = hours.choice;
      }
      since = 0;
      film = next;
    },
    leave() {
      if (film) end();
    },
    update(elapsed) {
      const wasNear = zoom !== 1;
      if (!film) {
        zoom = Math.abs(zoom - 1) < 0.004 ? 1 : zoom + (1 - zoom) * (1 - Math.exp(-elapsed * 5));
        return wasNear;
      }
      since += elapsed;
      const shot = film.shot({ isTall: isTall(), moon: hours.mood.moon });
      if (!shot) {
        end();
        zoom = 1;
        helm.flyTo(from);
        return true;
      }
      zoom = shot.zoom;
      helm.flyTo(since < goesIn ? flyBetween(from, shot.view, since / goesIn) : shot.view, true);
      return true;
    },
  };
}
