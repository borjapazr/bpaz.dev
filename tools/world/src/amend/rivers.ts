import type { Document, Primitive } from '@gltf-transform/core';

/** Rivers are ribbons: five points across, and a row every half a metre, from the source down. */
const across = 5;
const between = 0.5;
/** A river is born as a thread, and it takes this long to be one. In metres. */
const youth = 8;
const mouth = 3.5;
const seaLevel = 0.6;
/** Dry ground that is dug at each side, so that no corner of the land comes out of the water. */
const strand = 0.42;
const bank = 1.1;

const smooth = (value: number) => {
  const amount = Math.min(1, Math.max(0, value));
  return amount * amount * (3 - 2 * amount);
};

/** Half a metre of a river. */
export interface Stretch {
  readonly x: number;
  readonly z: number;
  readonly width: number;
  /** How high its water is. It never goes up. */
  readonly level: number;
  /** How much it comes down here: 0 is flat, and 1 is as steep as a roof. */
  readonly fall: number;
}
export type River = readonly Stretch[];

/** Its water from the source to the sea, as whoever drew the map thought it. */
export function readRivers(primitive: Primitive): readonly River[] {
  const position = primitive.getAttribute('POSITION');
  if (!position) return [];
  const rows = Array.from({ length: Math.floor(position.getCount() / across) }, (_, row) => {
    const at = (point: number) => position.getElement(row * across + point, []);
    const [x = 0, y = 0, z = 0] = at(2);
    const [[leftX = 0, , leftZ = 0], [rightX = 0, , rightZ = 0]] = [at(0), at(across - 1)];
    return { x, y, z, width: Math.hypot(leftX - rightX, leftZ - rightZ) };
  });
  const rivers: (typeof rows)[] = [];
  for (const [index, row] of rows.entries()) {
    const before = rows[index - 1];
    const isNew = !before || Math.hypot(row.x - before.x, row.z - before.z) > 1.5;
    if (isNew) rivers.push([row]);
    else rivers.at(-1)?.push(row);
  }
  return rivers.map((river) => {
    const meetsTheSea = (river.at(-1)?.y ?? 9) < seaLevel;
    let lowest = Infinity;
    const levels = river.map(({ y }) => (lowest = Math.min(lowest, y)));
    // A step of the paper is a rapid on the ground
    const levelAt = (index: number) => {
      const near = levels.slice(Math.max(0, index - 3), index + 4);
      return near.reduce((sum, level) => sum + level, 0) / near.length;
    };
    return river.map(({ x, z, width }, index): Stretch => {
      const toMouth = (river.length - 1 - index) * between;
      const open = meetsTheSea ? 1 - smooth(toMouth / mouth) : 0;
      const last = river.length - 1;
      const drop = levelAt(Math.max(0, index - 1)) - levelAt(Math.min(last, index + 1));
      const level = levelAt(index);
      return {
        x,
        z,
        width: width * (0.14 + 0.86 * smooth((index * between) / youth)) * (1 + 0.5 * open),
        // The last metres go under the sea, and the sea does the rest
        level: level + (-0.12 - level) * open,
        fall: Math.min(1, Math.max(0, drop / (between * 2) / 0.5)),
      };
    });
  });
}

/** How far a spot is from the water of a river, and how high that water is. Null if it is far. */
export type Shore = (
  x: number,
  z: number,
) => { readonly away: number; readonly level: number } | null;

export function shoreOf(rivers: readonly River[]): Shore {
  const size = 4;
  const cells = new Map<string, { readonly from: Stretch; readonly to: Stretch }[]>();
  for (const river of rivers) {
    for (const [index, to] of river.entries()) {
      const from = river[index - 1];
      if (!from) continue;
      const [column, row] = [Math.floor(to.x / size), Math.floor(to.z / size)];
      for (const i of [column - 1, column, column + 1]) {
        for (const j of [row - 1, row, row + 1]) {
          const known = cells.get(`${i},${j}`);
          if (known) known.push({ from, to });
          else cells.set(`${i},${j}`, [{ from, to }]);
        }
      }
    }
  }
  return (x, z) => {
    let closest: ReturnType<Shore> = null;
    for (const { from, to } of cells.get(`${Math.floor(x / size)},${Math.floor(z / size)}`) ?? []) {
      const [east, south] = [to.x - from.x, to.z - from.z];
      const length = east ** 2 + south ** 2 || 1;
      const along = Math.min(1, Math.max(0, ((x - from.x) * east + (z - from.z) * south) / length));
      const middle = Math.hypot(x - from.x - east * along, z - from.z - south * along);
      const away = middle - (from.width + (to.width - from.width) * along) / 2;
      if (closest && closest.away <= away) continue;
      closest = { away, level: from.level + (to.level - from.level) * along };
    }
    return closest;
  };
}

/** How high the ground is once the bed of the rivers is dug, given how high it was. */
export function digBed(shore: Shore, x: number, y: number, z: number): number {
  const near = shore(x, z);
  if (!near) return y;
  const bed = near.level - 0.06;
  return Math.min(y, bed + Math.max(0, y - bed) * smooth((near.away - strand) / bank));
}

/**
 * They came out of nowhere as wide as a road, went under the ground now and then, and ended in a
 * straight edge before the sea. Each point learns where it is on its river, and the website moves
 * the water with that: across, from -1 to 1; metres from the source, and how steep it is.
 */
export function layRivers(
  document: Document,
  primitive: Primitive,
  rivers: readonly River[],
): void {
  const position = primitive.getAttribute('POSITION');
  if (!position) return;
  const flow = new Float32Array(position.getCount() * 3);
  let row = 0;
  for (const river of rivers) {
    for (const [index, { x, z, width, level, fall }] of river.entries()) {
      const [before, after] = [river[index - 1] ?? river[index], river[index + 1] ?? river[index]];
      const [east, south] = [
        (after?.x ?? x) - (before?.x ?? x),
        (after?.z ?? z) - (before?.z ?? z),
      ];
      const length = Math.hypot(east, south) || 1;
      for (let point = 0; point < across; point++) {
        const side = (point / (across - 1)) * 2 - 1;
        const far = (side * width * 1.12) / 2;
        position.setElement(row * across + point, [
          x - (south / length) * far,
          // Its edges go under the ground, and so the shore is a clean line
          level - (Math.abs(side) === 1 ? 0.1 : 0),
          z + (east / length) * far,
        ]);
        flow.set([side, index * between, fall], (row * across + point) * 3);
      }
      row++;
    }
  }
  const buffer = document.getRoot().listBuffers()[0] ?? document.createBuffer();
  primitive.setAttribute(
    '_FLOW',
    document.createAccessor().setType('VEC3').setArray(flow).setBuffer(buffer),
  );
}
