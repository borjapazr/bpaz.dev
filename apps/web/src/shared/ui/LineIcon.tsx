import styles from './LineIcon.module.css';

const drawings = {
  home: 'M4 11.800 12 5l8 6.800M6.200 10.200V19h11.600v-8.800M10 19v-5h4v5M16.300 8.500V5h2v5.200',
  buoy: 'M12 2.800v2.700M9.600 5.500h4.800l2 8H7.600zM5 13.500h14l-1.600 3.400H6.600zM2.500 20.500c1.900-1.300 3.800-1.300 5.700 0s3.800 1.300 5.700 0 3.800-1.300 5.700 0',
  person:
    'M12 4.200a3.700 3.700 0 1 0 0 7.400 3.700 3.700 0 1 0 0-7.400M4.800 19.800c.5-4.200 3.300-6 7.200-6s6.700 1.800 7.200 6',
  arrow: 'M4 12h15M13 6l6 6-6 6',
  back: 'M20 12H5M11 6l-6 6 6 6',
  again: 'M5.200 12.500a6.900 6.900 0 1 0 2-5.200M4.800 4.500v4.300h4.300',
  close: 'M6 6l12 12M18 6 6 18',
  fold: 'M5 9.500l7 6 7-6',
} as const;

export type LineIconName = keyof typeof drawings;

/** Small drawings made with the same pen as the blueprint. They never carry the meaning alone. */
export function LineIcon({ name }: Readonly<{ name: LineIconName }>) {
  return (
    <svg className={styles['icon']} viewBox="0 0 24 24" aria-hidden="true">
      <path d={drawings[name]} />
    </svg>
  );
}
