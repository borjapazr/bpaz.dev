import { BufferGeometry, Float32BufferAttribute } from 'three';

/** Which side of the ribbon each corner is, and which end: 0 where it is now, 1 where it was. */
const corners = [
  [-1, 0],
  [1, 0],
  [1, 1],
  [-1, 1],
] as const;

/**
 * Many small things that fly, such as drops or sparks. Each one is a ribbon between where it is and where it was a moment
 * ago. Its shader reads in `position` which corner it is, and in `own` what makes it another one: when its turn comes, two
 * numbers that look like chance and are always the same, and whatever `more` says.
 */
export function createRibbons(
  count: number,
  more: (index: number) => readonly number[] = () => [],
): BufferGeometry {
  const [places, own, order]: [number[], number[], number[]] = [[], [], []];
  for (let index = 0; index < count; index++) {
    const first = index * corners.length;
    for (const [side, end] of corners) {
      places.push(side, end, 0);
      own.push(index / count, (index * 0.618) % 1, (index * 0.377) % 1, ...more(index));
    }
    order.push(first, first + 1, first + 2, first, first + 2, first + 3);
  }
  const shape = new BufferGeometry();
  shape.setIndex(order);
  shape.setAttribute('position', new Float32BufferAttribute(places, 3));
  shape.setAttribute('own', new Float32BufferAttribute(own, 3 + more(0).length));
  return shape;
}
