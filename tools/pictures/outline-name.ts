/**
 * Cleans the outlines of the name: `node tools/pictures/outline-name.ts`.
 *
 * A variable font builds its letters with pieces that lie over each other. Filled, nobody sees it.
 * Drawn as a line, as on the home page, each letter shows its insides: a triangle in the B, a cross
 * in the r. This joins the pieces of each letter and leaves what an engraver would mark: the
 * silhouette and its holes. A clean outline comes out as it went in, so it can be run again.
 */
import { writeFile } from 'node:fs/promises';

import paper from 'paper/dist/paper-core.js';

import {
  firstName,
  firstNameWidth,
  lastName,
  lastNameWidth,
  type Outline,
} from '../../apps/web/src/home/ui/name-outlines.ts';

const target = new URL('../../apps/web/src/home/ui/name-outlines.ts', import.meta.url);

paper.setup(new paper.Size(1, 1));

/** How much the line turns at a joint, in degrees. */
const turn = ({ handleIn, handleOut }: paper.Segment) =>
  Math.abs(handleIn.multiply(-1).getDirectedAngle(handleOut));

/**
 * Where the line starts and ends there is no joint, and on a corner that would be a notch. It
 * starts in the middle of the longest straight piece or, in a round one, where it turns the least.
 */
function startWhereItDoesNotShow(contour: paper.Path): paper.Path {
  contour.reduce({ simplify: true });
  const [straight] = contour.curves
    .filter((curve) => curve.isStraight())
    .toSorted((one, other) => other.length - one.length);
  const [smooth] = contour.segments.toSorted((one, other) => turn(one) - turn(other));
  const start =
    straight?.getLocationAtTime(0.5) ??
    contour.getLocationOf(smooth?.point ?? contour.firstSegment.point);
  if (start) contour.splitAt(start);
  contour.closePath();
  return contour;
}

const round = (value: number) => String(Math.round(value * 10) / 10);

const point = ({ x, y }: paper.Point) => `${round(x)} ${round(y)}`;

function write(contour: paper.Path): string {
  const start = contour.firstSegment.point;
  const steps = contour.curves.map((curve, index) => {
    const isLast = index === contour.curves.length - 1;
    if (curve.isStraight()) return isLast ? '' : `L${point(curve.point2)}`;
    const [first, second] = [curve.point1.add(curve.handle1), curve.point2.add(curve.handle2)];
    return `C${point(first)} ${point(second)} ${point(curve.point2)}`;
  });
  return `M${point(start)}${steps.join('')}Z`;
}

/** From the biggest to the smallest: the silhouette first, and then its holes. */
function clean({ contours }: Outline): string[] {
  const pieces = new paper.CompoundPath({ pathData: contours.join(''), fillRule: 'nonzero' });
  // With nothing: what is joined is itself, where its own pieces cross
  const joined = pieces.unite(new paper.Path());
  const paths = joined instanceof paper.CompoundPath ? joined.children : [joined];
  return paths
    .filter((path) => path instanceof paper.Path)
    .toSorted((one, other) => Math.abs(other.area) - Math.abs(one.area))
    .map((path) => write(startWhereItDoesNotShow(path)));
}

const list = (outlines: readonly Outline[]) =>
  outlines
    .map(
      (outline) => `  {
    letter: '${outline.letter}',
    x: ${outline.x},
    contours: [
${clean(outline)
  .map((contour) => `      '${contour}',`)
  .join('\n')}
    ],
  },`,
    )
    .join('\n');

await writeFile(
  target,
  `/**
 * Outlines of the name, taken from Piazzolla Black (SIL OFL). 1000 units per em, y grows upwards.
 * They let the name be traced before it is filled, with no wait for the font.
 *
 * \`tools/pictures/outline-name.ts\` cleans them: no line of a letter crosses another one.
 */
export interface Outline {
  readonly letter: string;
  readonly x: number;
  /** The silhouette first, and then its holes, in the order in which they are drawn. */
  readonly contours: readonly string[];
}

export const firstName: readonly Outline[] = [
${list(firstName)}
];
export const firstNameWidth = ${firstNameWidth};

export const lastName: readonly Outline[] = [
${list(lastName)}
];
export const lastNameWidth = ${lastNameWidth};
`,
);
