import { placeTexts } from '@bpaz/content';
import { type PlaceId, placeIds } from '@bpaz/contracts';
import { Link, useNavigate } from '@tanstack/react-router';
import { useEffect, useRef, useState } from 'react';

import { useLocale, useSiteText } from '../../shared/i18n/use-locale.ts';
import { stageCover } from '../../shared/stage/stage-cover.ts';
import { ExternalLink } from '../../shared/ui/ExternalLink.tsx';
import type { World, WorldState } from '../scene/run-world.ts';

import styles from './WorldPage.module.css';

/**
 * The world, with its text. The text is in the HTML from the start; the 3D arrives on top of it,
 * by layers, and nothing is lost if it never does.
 */
export function WorldPage({ place }: Readonly<{ place: PlaceId | undefined }>) {
  const locale = useLocale();
  const navigate = useNavigate();
  const { world: text } = useSiteText();
  const canvas = useRef<HTMLCanvasElement>(null);
  const world = useRef<World | null>(null);
  const [state, setState] = useState<WorldState>('loading');
  const [percent, setPercent] = useState(0);
  const firstPlace = useRef(place);
  const open = useRef<(id: PlaceId) => void>(() => {});

  useEffect(() => {
    open.current = (id) => {
      void navigate({
        to: '/$locale/world/{-$place}',
        params: { locale, place: id },
        resetScroll: false,
      });
    };
  }, [locale, navigate]);

  useEffect(() => {
    let left = false;
    async function enter(): Promise<void> {
      // Three.js and the scene are downloaded only by who enters the world
      const { runWorld } = await import('../scene/run-world.ts');
      if (left || !canvas.current) return;
      world.current = runWorld({
        canvas: canvas.current,
        place: firstPlace.current,
        onProgress: setPercent,
        onPlace: (id) => {
          open.current(id);
        },
        onState: (next) => {
          setState(next);
          stageCover.set(next === 'ready' || next === 'complete');
        },
      });
    }
    void enter();
    return () => {
      left = true;
      world.current?.stop();
      world.current = null;
      stageCover.set(false);
    };
  }, []);

  useEffect(() => {
    world.current?.goTo(place);
  }, [place]);

  const placeText = place && placeTexts[locale][place];
  return (
    <div className={styles['world']} data-state={state} data-view="overview">
      <canvas ref={canvas} className={styles['canvas']} tabIndex={0} aria-label={text.hint} />
      <aside className={styles['card']} key={place ?? 'overview'}>
        {placeText ? (
          <>
            <Link to="/$locale/world/{-$place}" params={{ locale }} className={styles['back']}>
              {text.overview}
            </Link>
            <h1>{placeText.name}</h1>
            {placeText.paragraphs.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
            {placeText.links ? (
              <ul>
                {placeText.links.map((link) => (
                  <li key={link.href}>
                    <ExternalLink href={link.href}>{link.label}</ExternalLink>
                  </li>
                ))}
              </ul>
            ) : null}
          </>
        ) : (
          <>
            <h1>{text.title}</h1>
            <p>{text.lead}</p>
            <p className="note" aria-live="polite">
              {state === 'failed' ? text.failed : null}
              {state === 'loading' || state === 'ready' ? text.loading(percent) : null}
              {state === 'complete' ? (
                <>
                  <span className={styles['withMouse']}>{text.hint}</span>
                  <span className={styles['withFinger']}>{text.hintTouch}</span>
                </>
              ) : null}
            </p>
          </>
        )}
        <nav aria-label={text.places} className={styles['places']}>
          <h2>{text.places}</h2>
          <ul>
            {placeIds.map((id) => (
              <li key={id}>
                <Link
                  to="/$locale/world/{-$place}"
                  params={{ locale, place: id }}
                  resetScroll={false}
                >
                  {placeTexts[locale][id].name}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </aside>
    </div>
  );
}
