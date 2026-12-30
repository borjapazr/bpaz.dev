import { type Ref, useImperativeHandle, useRef } from 'react';

import { useSiteText } from '../../shared/i18n/use-locale.ts';
import type { BuilderPose } from '../domain/entrance/builder-paths.ts';
import { builders } from '../domain/entrance/builders.ts';

import styles from './Builders.module.css';

export interface BuildersHandle {
  show(poses: readonly BuilderPose[]): void;
}

interface BuildersProps {
  readonly ref: Ref<BuildersHandle>;
  /** Null while there is nothing to skip yet. */
  readonly onSkip: (() => void) | null;
}

const px = (value: number) => `${value.toFixed(1)}px`;

interface Label {
  readonly x: number;
  readonly y: number;
  readonly width: number;
}

/** What is left between two labels. */
const between = 8;
/** How much of the way out of another label is done in each drawing. */
const haste = 0.16;

/** A label stays on the screen and moves softly out of the way of the ones already placed. */
function placeLabel(
  label: HTMLElement,
  pose: BuilderPose,
  placed: Label[],
  before: number | undefined,
): number {
  const width = label.offsetWidth;
  const labelHeight = label.offsetHeight + between;
  const x = Math.min(pose.x + 17, innerWidth - width - 12);
  let y = Math.min(pose.y + 19, innerHeight - labelHeight - 16);
  for (const other of placed) {
    const isOver = x < other.x + other.width && other.x < x + width;
    if (isOver && Math.abs(other.y - y) < labelHeight) {
      y = other.y + (y >= other.y ? labelHeight : -labelHeight);
    }
  }
  placed.push({ x, y, width });
  const wanted = y - pose.y;
  const down = before === undefined ? wanted : before + (wanted - before) * haste;
  label.style.transform = `translate(${px(x - pose.x)}, ${px(down)})`;
  return down;
}

/** On a phone half of the country is out of the screen, and so is whoever builds it. */
const isOnScreen = ({ x, y }: BuilderPose) =>
  x > 0 && x < innerWidth - 8 && y > 0 && y < innerHeight;

/**
 * The five agents and the box of what each one is bringing. They move sixty times a second, so they are moved by hand and not by React.
 */
export function Builders({ ref, onSkip }: BuildersProps) {
  const { entrance } = useSiteText().world;
  const layer = useRef<HTMLDivElement>(null);

  useImperativeHandle(ref, () => {
    const find = (name: string) => [
      ...(layer.current?.querySelectorAll<HTMLElement>(`[data-${name}]`) ?? []),
    ];
    const arrows = find('arrow');
    const frames = find('frame');
    const downs: number[] = [];
    /** From 0 to 1, how much each one has to say. Who works where nobody looks says nothing, and is in nobody's way. */
    const speaks: number[] = [];
    return {
      show(poses) {
        const labels: Label[] = [];
        for (const [index, arrow] of arrows.entries()) {
          const pose = poses[index];
          arrow.style.opacity = pose?.opacity.toFixed(3) ?? '0';
          const box = frames[index];
          const frame = pose?.frame;
          if (box) {
            box.style.opacity = frame?.opacity.toFixed(3) ?? '0';
            if (frame) {
              box.style.transform = `translate(${px(frame.x)}, ${px(frame.y)})`;
              box.style.width = px(frame.width);
              box.style.height = px(frame.height);
            }
          }
          const label = arrow.querySelector<HTMLElement>('[data-label]');
          const what = label?.querySelector('small');
          if (!pose || !label || !what) continue;
          arrow.style.transform = `translate(${px(pose.x)}, ${px(pose.y)})`;
          const name = entrance.built[pose.builds];
          if (what.textContent !== name) what.textContent = name;
          const isHere = isOnScreen(pose);
          const before = speaks[index] ?? 0;
          const speaking = before + (Number(isHere) - before) * haste;
          speaks[index] = speaking;
          label.style.opacity = (pose.labelOpacity * speaking).toFixed(3);
          if (isHere) downs[index] = placeLabel(label, pose, labels, downs[index]);
        }
      },
    };
  }, [entrance]);

  return (
    <div className={styles['layer']}>
      <output className="visually-hidden">{entrance.label}</output>
      <div ref={layer} aria-hidden="true">
        {builders.map(({ name, colour }) => (
          <div key={name} data-frame className={styles['frame']} style={{ color: colour }}>
            <i />
            <i />
            <i />
            <i />
          </div>
        ))}
        {builders.map(({ name, colour }) => (
          <div key={name} data-arrow className={styles['arrow']}>
            <svg viewBox="0 0 17 19">
              <path d="M1 1l5 16.500 3.200-6.600L16 8.600z" fill={colour} />
            </svg>
            <span data-label style={{ background: colour }}>
              <strong>{name}</strong>
              <small />
            </span>
          </div>
        ))}
      </div>
      {onSkip ? (
        <button type="button" className={styles['skip']} onClick={onSkip}>
          {entrance.skip}
        </button>
      ) : null}
    </div>
  );
}
