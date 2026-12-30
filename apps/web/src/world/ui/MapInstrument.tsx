import type { PlaceId } from '@bpaz/contracts';
import { type CameraView, coastline, placesOnMap } from '@bpaz/map-data';
import { type PointerEvent, type Ref, useImperativeHandle, useRef, useState } from 'react';

import { useSiteText } from '../../shared/i18n/use-locale.ts';
import {
  dialCentre,
  dialRadius,
  type Heading,
  headingOf,
  metreOnDial,
  pointOnDial,
  pointOnMap,
  rimStart,
  sightOnDial,
  zoomOf,
} from '../domain/dial.ts';
import { nearestPlace } from '../domain/nearest-place.ts';
import type { Steering } from '../scene/run-world.ts';
import { ZoomRing } from './ZoomRing.tsx';

import styles from './MapInstrument.module.css';

export interface InstrumentHandle {
  /** Follows the camera. It goes straight to the drawing: React would be late to every frame. */
  show(view: CameraView): void;
}

interface MapInstrumentProps {
  readonly ref: Ref<InstrumentHandle>;
  readonly place: PlaceId | undefined;
  /** Null until the world is there. */
  readonly steering: () => Steering | undefined;
  readonly isAway: boolean;
  readonly onPlace: (id: PlaceId) => void;
  readonly onOverview: () => void;
}

const still = 4;
const degrees = 180 / Math.PI;
const towns = ['frades', 'ordes', 'santiago', 'arteixo', 'coruna', 'vigo', 'lighthouse'] as const;
const marks = Array.from({ length: 24 }, (_, index) => index).filter((index) => index > 0);

/** Where a finger is, with the centre of the dial at 0 and its edge at 60. */
function onDial({ currentTarget, clientX, clientY }: PointerEvent<HTMLElement>) {
  const box = currentTarget.getBoundingClientRect();
  return {
    x: ((clientX - box.left) / box.width - 0.5) * 2 * dialRadius,
    y: ((clientY - box.top) / box.height - 0.5) * 2 * dialRadius,
  };
}

/** A compass with the map inside, and the zoom round its edge: one thing to move around with. */
export function MapInstrument({
  ref,
  place,
  steering,
  isAway,
  onPlace,
  onOverview,
}: MapInstrumentProps) {
  const { world } = useSiteText();
  const text = world.controls;
  const land = useRef<SVGGElement>(null);
  const north = useRef<SVGTextElement>(null);
  const sight = useRef<SVGGElement>(null);
  const slice = useRef<SVGPathElement>(null);
  const zoom = useRef<{ show(zoom: number): void }>(null);
  const azimuth = useRef(0);
  const [heading, setHeading] = useState<Heading>('north');
  const [isAbove, setIsAbove] = useState(false);

  useImperativeHandle(ref, () => ({
    show(view) {
      azimuth.current = view.azimuth;
      const angle = view.azimuth * degrees;
      land.current?.setAttribute('transform', `rotate(${angle.toFixed(2)})`);
      north.current?.setAttribute('transform', `rotate(${(-angle).toFixed(2)} 0 -43)`);
      const { x, y, length } = sightOnDial(view);
      const wide = length * 0.42;
      sight.current?.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)})`);
      slice.current?.setAttribute(
        'd',
        `M0 0L${-wide} ${-length}A${length} ${length} 0 0 1 ${wide} ${-length}Z`,
      );
      zoom.current?.show(zoomOf(view.distance));
      setHeading(headingOf(view.azimuth));
      setIsAbove(view.elevation > 1.3);
    },
  }));

  const drag = useRef<{ x: number; y: number; moved: number; onRim: boolean } | null>(null);

  function grab(event: PointerEvent<HTMLElement>) {
    event.currentTarget.setPointerCapture(event.pointerId);
    const point = onDial(event);
    drag.current = { ...point, moved: 0, onRim: Math.hypot(point.x, point.y) > rimStart };
  }

  function move(event: PointerEvent<HTMLElement>) {
    const from = drag.current;
    if (!from) return;
    const to = onDial(event);
    const moved = from.moved + Math.hypot(to.x - from.x, to.y - from.y);
    drag.current = { ...to, moved, onRim: from.onRim };
    if (moved < still) return;
    if (from.onRim) {
      // The edge turns like a wheel: what you grab stays under your finger
      const angle = Math.atan2(to.y, to.x) - Math.atan2(from.y, from.x);
      steering()?.turn(Math.atan2(Math.sin(angle), Math.cos(angle)), 0);
    } else steering()?.turn((to.x - from.x) * 0.012, (to.y - from.y) * 0.008);
  }

  function release() {
    const point = drag.current;
    drag.current = null;
    if (!point || point.moved >= still) return;
    if (point.onRim) {
      steering()?.faceNorth();
      return;
    }
    const { x, z } = pointOnMap(point, azimuth.current);
    const near = nearestPlace(x, z);
    if (near) onPlace(near);
    else steering()?.lookAt(x, z);
  }

  const here = pointOnDial(placesOnMap[place ?? 'borja'].wide);
  return (
    <fieldset className={styles['instrument']} aria-label={text.label}>
      <ZoomRing
        ref={zoom}
        label={text.zoom}
        onZoom={(value) => {
          steering()?.zoomTo(value);
        }}
      />
      <button
        type="button"
        className={styles['dial']}
        aria-label={text.compass(text.headings[heading])}
        title={text.turn}
        onPointerDown={grab}
        onPointerMove={move}
        onPointerUp={release}
        onPointerCancel={() => {
          drag.current = null;
        }}
        onKeyDown={(event) => {
          const turn = { ArrowLeft: 0.26, ArrowRight: -0.26 }[event.key];
          if (turn) steering()?.turn(turn, 0);
          if (event.key === 'Enter' || event.key === ' ') steering()?.faceNorth();
        }}
      >
        <svg viewBox="-60 -60 120 120" aria-hidden="true">
          <circle className={styles['rim']} r="51.500" />
          <g ref={land} data-part="land">
            {marks.map((index) => (
              <path
                key={index}
                className={styles['mark']}
                d={index % 6 === 0 ? 'M0 -51.800V-56.400' : 'M0 -54.200V-56.400'}
                transform={`rotate(${index * 15})`}
              />
            ))}
            <path className={styles['needle']} d="M0 -59L6.500 -47.500H-6.500Z" />
            <text ref={north} className={styles['north']} y="-39.800">
              {text.north}
            </text>
            <path
              className={styles['land']}
              d={coastline}
              transform={`scale(${metreOnDial}) translate(${-dialCentre.x} ${-dialCentre.z})`}
            />
            {towns.map((id) => {
              const { x, y } = pointOnDial(placesOnMap[id].wide);
              return <circle key={id} className={styles['town']} cx={x} cy={y} r="1.500" />;
            })}
            {place ? <circle className={styles['here']} cx={here.x} cy={here.y} r="3" /> : null}
          </g>
          <g ref={sight} data-part="sight" className={styles['sight']}>
            <path ref={slice} />
            <circle r="2.600" />
          </g>
        </svg>
      </button>
      <button
        type="button"
        className={styles['overview']}
        data-away={isAway}
        tabIndex={isAway ? 0 : -1}
        aria-hidden={!isAway}
        aria-label={world.overview}
        title={world.overview}
        onClick={onOverview}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          {/* Nothing in the middle: at this size a frame with something inside was an angry face */}
          <path d="M4 9.500V4h5.500M14.500 4H20v5.500M20 14.500V20h-5.500M9.500 20H4v-5.500" />
          <path d="M4.500 4.500l5 5M19.500 4.500l-5 5M19.500 19.500l-5-5M4.500 19.500l5-5" />
        </svg>
      </button>
      <button
        type="button"
        className={styles['flip']}
        aria-label={isAbove ? `3D, ${text.fromTheSide}` : `2D, ${text.fromAbove}`}
        title={isAbove ? text.fromTheSide : text.fromAbove}
        onClick={() => {
          steering()?.flip();
        }}
      >
        {isAbove ? '3D' : '2D'}
      </button>
    </fieldset>
  );
}
