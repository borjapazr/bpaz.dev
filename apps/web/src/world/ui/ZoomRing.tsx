import { type PointerEvent, type Ref, useImperativeHandle, useRef } from 'react';

import styles from './ZoomRing.module.css';

interface ZoomRingProps {
  readonly ref: Ref<{ show(zoom: number): void }>;
  readonly label: string;
  /** From 0, far away, to 1, up close. */
  readonly onZoom: (zoom: number) => void;
}

/** The ring goes round a dial of radius 60. Angles in degrees, from the middle of the right side. */
const radius = 77;
const end = 52;
const reach = 37;
const step = 0.1;

const at = (angle: number) => {
  const radians = (angle * Math.PI) / 180;
  return { x: Math.cos(radians) * radius, y: Math.sin(radians) * radius };
};
const arc = (angle: number) => {
  const { x, y } = at(angle);
  return `M${x} ${-y}A${radius} ${radius} 0 0 1 ${x} ${y}`;
};
const plus = at(-end);
const minus = at(end);

/** The zoom, as a ring round the compass: the upper end comes closer and the lower one goes away. */
export function ZoomRing({ ref, label, onZoom }: ZoomRingProps) {
  const field = useRef<HTMLInputElement>(null);
  const knob = useRef<SVGGElement>(null);
  const zoom = useRef(0);
  const isHeld = useRef(false);

  useImperativeHandle(ref, () => ({
    show(value) {
      zoom.current = value;
      knob.current?.setAttribute('transform', `rotate(${reach - value * reach * 2})`);
      if (field.current && document.activeElement !== field.current) {
        field.current.value = String(Math.round(value * 100));
      }
    },
  }));

  function follow(event: PointerEvent<SVGSVGElement>) {
    const box = event.currentTarget.getBoundingClientRect();
    const across = Math.abs(event.clientX - (box.left + box.width / 2));
    const down = event.clientY - (box.top + box.height / 2);
    const angle = (Math.atan2(down, across) * 180) / Math.PI;
    if (Math.abs(angle) > reach + 6 && !isHeld.current) {
      onZoom(zoom.current - Math.sign(angle) * step);
      return;
    }
    isHeld.current = true;
    onZoom(Math.min(1, Math.max(0, 0.5 - angle / (reach * 2))));
  }

  const letGo = () => {
    isHeld.current = false;
  };

  return (
    <div className={styles['zoom']}>
      <input
        ref={field}
        type="range"
        name="zoom"
        min="0"
        max="100"
        defaultValue="0"
        aria-label={label}
        onInput={(event) => {
          onZoom(event.currentTarget.valueAsNumber / 100);
        }}
      />
      <svg
        viewBox="-94 -94 188 188"
        aria-hidden="true"
        onPointerDown={(event) => {
          event.currentTarget.setPointerCapture(event.pointerId);
          follow(event);
        }}
        onPointerMove={(event) => {
          if (isHeld.current) follow(event);
        }}
        onPointerUp={letGo}
        onPointerCancel={letGo}
      >
        <path className={styles['edge']} d={arc(end)} />
        <path className={styles['band']} d={arc(end)} />
        <path className={styles['track']} d={arc(reach)} />
        <path
          className={styles['sign']}
          d={`M${plus.x - 5} ${plus.y}h10M${plus.x} ${plus.y - 5}v10M${minus.x - 5} ${minus.y}h10`}
        />
        <g ref={knob}>
          <rect
            className={styles['knob']}
            x={radius - 10}
            y="-5"
            width="20"
            height="10"
            rx="3.500"
          />
        </g>
      </svg>
    </div>
  );
}
