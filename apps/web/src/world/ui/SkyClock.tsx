import { festivalTexts } from '@bpaz/content';
import { type FestivalId, festivalIds, weatherIds } from '@bpaz/contracts';
import { Link } from '@tanstack/react-router';
import { useId, useRef, useState } from 'react';

import { useLocale, useSiteText } from '../../shared/i18n/use-locale.ts';
import { wholeMap } from '../../shared/i18n/whole-map.ts';
import { LineIcon, type LineIconName } from '../../shared/ui/LineIcon.tsx';
import { galicianTime } from '../domain/hours.ts';
import { festivalOn } from '../domain/year.ts';
import type { SkyChoice, SkyNow } from '../scene/hours.ts';

import styles from './SkyClock.module.css';

interface SkyClockProps {
  readonly now: SkyNow;
  /** The one that is on the map because somebody asked for it. */
  readonly festival: FestivalId | undefined;
  readonly onChoose: (choice: Partial<SkyChoice>) => void;
  /** Back to the hour, the weather and the day that it is. */
  readonly onNow: () => void;
}

const pad = (value: number) => String(value).padStart(2, '0');

function asClock(hour: number): string {
  const minutes = Math.floor(hour * 60 + 1e-6);
  return `${pad(Math.floor(minutes / 60) % 24)}:${pad(minutes % 60)}`;
}

const at = (hour: number) => `${((hour / 24) * 100).toFixed(1)}%`;

/** The day itself behind the hour: night, sunrise, midday and sunset, where they fall today. */
function colourOfTheDay({ rises, sets }: SkyNow['daylight']): string {
  return `linear-gradient(90deg, #0b1a4a ${at(rises - 1.4)}, #e79a92 ${at(rises)},
    #8fc1ee ${at(rises + 1.7)} ${at(sets - 2.2)}, #ffc07d ${at(sets)}, #0b1a4a ${at(sets + 1.4)})`;
}

/** The hour of the map, under its compass. Pressing it opens the sky: another hour, weather or day. */
export function SkyClock({ now, festival, onChoose, onNow }: SkyClockProps) {
  const locale = useLocale();
  const { sky } = useSiteText().world;
  const [today] = useState(() => festivalOn(galicianTime(new Date()).day));
  const panel = useId();
  const sheet = useRef<HTMLDialogElement>(null);
  const { hour, weather, isReal, daylight } = now;
  const isNight = hour < daylight.rises || hour > daylight.sets;
  const icons: Record<typeof weather, LineIconName> = {
    clear: isNight ? 'moon' : 'sun',
    clouds: 'clouds',
    drizzle: 'drizzle',
    rain: 'rain',
    fog: 'fog',
    storm: 'storm',
  };
  const clock = asClock(hour);
  return (
    <>
      <button
        type="button"
        className={styles['clock']}
        popoverTarget={panel}
        aria-label={sky.label(clock, sky.weathers[weather])}
        title={sky.title}
        data-real={isReal}
      >
        <LineIcon name={icons[weather]} />
        {clock}
      </button>
      <dialog
        ref={sheet}
        id={panel}
        popover="auto"
        className={styles['panel']}
        aria-label={sky.title}
      >
        <div className={styles['inside']}>
          <h2>{sky.title}</h2>
          <p className="note">{isReal ? sky.real : sky.chosen}</p>
          <label className={styles['hour']}>
            <span>
              {sky.hour} <strong>{clock}</strong>
            </span>
            <input
              type="range"
              min={0}
              max={23.75}
              step={0.25}
              value={hour}
              aria-valuetext={clock}
              style={{ background: colourOfTheDay(daylight) }}
              onChange={(event) => {
                onChoose({ hour: event.target.valueAsNumber });
              }}
            />
          </label>
          <fieldset>
            <legend>{sky.weather}</legend>
            {weatherIds.map((id) => (
              <button
                key={id}
                type="button"
                aria-pressed={id === weather}
                onClick={() => {
                  onChoose({ weather: id });
                }}
              >
                <LineIcon name={id === 'clear' ? 'sun' : icons[id]} />
                {sky.weathers[id]}
              </button>
            ))}
          </fieldset>
          <nav aria-label={sky.year} className={styles['year']}>
            <h3>{sky.year}</h3>
            {today ? <p className="note">{sky.today(festivalTexts[locale][today].name)}</p> : null}
            {festivalIds.map((id) => (
              <Link
                key={id}
                to="/$locale/world/{-$place}"
                params={wholeMap(locale)}
                search={{ festival: id }}
                resetScroll={false}
                aria-current={id === festival ? 'page' : undefined}
                data-today={id === today}
                onClick={() => {
                  // It would cover what somebody has just asked to see
                  sheet.current?.hidePopover();
                }}
              >
                {festivalTexts[locale][id].name}
              </Link>
            ))}
          </nav>
          {isReal ? null : (
            <button type="button" className={styles['now']} onClick={onNow}>
              <LineIcon name="again" />
              {sky.now}
            </button>
          )}
        </div>
      </dialog>
    </>
  );
}
