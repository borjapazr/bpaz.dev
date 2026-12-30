import styles from './Magpie.module.css';

export type Mood = 'calm' | 'thinking' | 'talking';

/** Jen. The parts with a class are the ones that move. */
export function Magpie({ mood = 'calm' }: Readonly<{ mood?: Mood }>) {
  return (
    <svg className={styles['jen']} data-mood={mood} viewBox="0 0 168 128" aria-hidden="true">
      <g className={styles['body']}>
        <OpenWing name="far" />
        <g className={styles['tail']}>
          <path d="M66 78C44 84 22 95 1 110c-2 3 1 6 5 5 24-4 47-13 67-26Z" fill="#12161d" />
          <path d="M64 80C44 87 24 97 7 110c22-5 43-13 61-24Z" fill="#1c6f62" />
          <path d="M62 83C46 89 32 96 20 104c16-4 31-10 45-18Z" fill="#2b5fb8" />
        </g>
        <g
          className={styles['legs']}
          stroke="#12161d"
          strokeWidth="3.600"
          strokeLinecap="round"
          fill="none"
        >
          <path d="M88 96l-2 22M86 118l-9 5M86 118l3 6M86 118l10 4M100 95l3 22M103 117l-8 6M103 117l4 6M103 117l10 3" />
        </g>
        <path
          d="M58 82C58 60 78 38 104 38c20 0 30 14 28 32-2 20-20 33-42 32-18-1-32-8-32-20Z"
          fill="#12161d"
        />
        <path
          d="M80 98c14 8 38 4 48-16 4-9 4-20 0-28 0 20-14 34-36 36-6 1-11 4-12 8Z"
          fill="#fbfaf5"
        />
        <g className={styles['wing']}>
          <path d="M118 56C98 46 72 58 52 82c-3 5 1 9 7 7 28-3 52-13 59-33Z" fill="#17407e" />
          <path d="M116 57c-12-5-26-3-38 4 6 8 22 9 38-4Z" fill="#fbfaf5" />
          <path
            d="M110 68C96 78 78 83 60 86M112 74c-10 8-26 13-42 15"
            stroke="#4f9be0"
            strokeWidth="3"
            fill="none"
            strokeLinecap="round"
          />
        </g>
        <OpenWing name="near" />
        <g className={styles['head']}>
          <path
            d="M103 50c-6-20 6-38 26-38 18 0 28 13 26 28-2 14-14 24-28 24-12 0-21-5-24-14Z"
            fill="#12161d"
          />
          <path d="M108 40c0-15 9-26 22-26-9 5-14 14-14 25Z" fill="#2c4d74" />
          <path
            className={styles['beak']}
            d="M150 40c7 0 12 1 16 4-5 4-11 5-17 3Z"
            fill="#2a2f38"
          />
          <path d="M149 28c9 1 16 7 19 15-7-1-14-1-20 0Z" fill="#4a515e" />
          <circle cx="137" cy="34" r="7.400" fill="#fffdf4" />
          <g>
            <circle className={styles['iris']} cx="138.200" cy="34" r="5.700" />
            <circle cx="138.600" cy="34" r="2.900" fill="#161a22" />
            <circle cx="140.200" cy="32.200" r="1.500" fill="#fff" />
          </g>
          <circle className={styles['lid']} cx="137" cy="34" r="8" fill="#12161d" />
        </g>
      </g>
    </svg>
  );
}

/**
 * A wing as it is when it is open: black fingers with white inside, and the blue of what is next to the body. It is drawn
 * up from her shoulder, and only seen while she flies: who carries her moves it.
 */
function OpenWing({ name }: Readonly<{ name: 'near' | 'far' }>) {
  const isFar = name === 'far';
  return (
    <g className={styles['open']} data-wing={name}>
      <g transform={isFar ? 'translate(119 57) scale(1.14)' : 'translate(108 61) scale(1.24)'}>
        <path
          d="M12 5C16-15 11-36-2-53c-7-9-17-17-30-21 1 6 2 11 4 16-6-4-13-6-20-6 2 6 5 11 9 16-7-2-13-2-19 0 4 6 8 11 14 15-6 0-11 2-16 6C-50-13-36-1-18 6Z"
          fill={isFar ? '#1c2430' : '#12161d'}
        />
        <path
          d="M-3-45c-6-9-14-17-24-22 2 9 8 18 17 26ZM-11-37c-9-10-19-17-30-20 4 9 13 18 25 25ZM-17-29c-11-8-23-12-34-12 6 8 17 14 30 17Z"
          fill={isFar ? '#c9ccd2' : '#fbfaf5'}
        />
        <path d="M-21-21c-13-6-25-6-33 0C-45-11-33-4-19 1c6-6 5-15-2-22Z" fill="#17407e" />
        <path
          d="M-48-20c8 1 18 5 26 11M-41-12c7 1 14 4 21 8"
          stroke="#4f9be0"
          strokeWidth="2.4"
          fill="none"
          strokeLinecap="round"
        />
      </g>
    </g>
  );
}
