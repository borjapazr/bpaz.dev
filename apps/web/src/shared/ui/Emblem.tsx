import type { Article } from '@bpaz/content';

const drawings: Record<Article['emblem'], string> = {
  lamp: 'M24 8V5M18.500 15a5.500 5.500 0 0 1 11 0M18.500 15h11v6h-11zM15.500 21h17M18.500 21l-3.500 21h18l-3.500-21M17.400 28h13.200M16.200 35h15.600M12.500 15.500 5 12.500M12.500 19l-8 1.500M35.500 15.500l7.500-3M35.500 19l8 1.500M11 42h26',
  graph:
    'M24 6a4 4 0 1 0 0 8 4 4 0 1 0 0-8M10 20a4 4 0 1 0 0 8 4 4 0 1 0 0-8M38 18a4 4 0 1 0 0 8 4 4 0 1 0 0-8M17 35a4 4 0 1 0 0 8 4 4 0 1 0 0-8M33 34a4 4 0 1 0 0 8 4 4 0 1 0 0-8M21 13l-8 8M27 13l8 6M12 28l4 7M21 39h8M34 34l3-8M14 24h20',
  windows: 'M6 10h27v20H6zM6 15h27M10 20h12M10 24h8M21 23h21v16H21zM21 28h21M25 33h10',
  hexagon:
    'M24 5l16 9.5v19L24 43 8 33.500v-19zM24 15l8 4.600v9L24 33l-8-4.400v-9zM24 5v10M40 33.500L32 28.600M8 33.500l8-4.900',
  rack: 'M11 6h26v36H11zM11 15h26M11 24h26M11 33h26M16 10.500h2M22 10.500h10M16 19.500h2M22 19.500h10M16 28.500h2M22 28.500h10M16 37.500h2M22 37.500h10',
  cursor: 'M13 6l6 32 7-12 13-4zM26 26l9 14M6 42c4-3 7-3 11 0s7 3 11 0',
  drop: 'M24 5c-3 8-13 16.500-13 25.500a13 13 0 0 0 26 0C37 21.500 27 13 24 5zM17 31.500a7 7 0 0 0 5.500 6.500',
};

/** Where each one begins and ends in its square, from side to side and with its stroke. */
const sides: Record<Article['emblem'], readonly [from: number, to: number]> = {
  lamp: [3.5, 44.5],
  graph: [5, 43],
  windows: [5, 43],
  hexagon: [7, 41],
  rack: [10, 38],
  cursor: [5, 40],
  drop: [10, 38],
};

interface EmblemProps {
  readonly name: Article['emblem'];
  /** With no air of its own at the sides: it begins in the same line as the words under it. */
  readonly isTight?: boolean;
}

/** The sign an article carries on its buoy, in the list and on its page. */
export function Emblem({ name, isTight = false }: EmblemProps) {
  const [from, to] = isTight ? sides[name] : [0, 48];
  return (
    <svg className="emblem" viewBox={`${from} 0 ${to - from} 48`} aria-hidden="true">
      <path d={drawings[name]} />
    </svg>
  );
}
