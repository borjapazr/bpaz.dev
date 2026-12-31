import type { Document, Primitive } from '@gltf-transform/core';

type Colour = readonly [red: number, green: number, blue: number];

/** The three creams that the sketch gave to every wall of the square, and what granite is after the rain. */
const aged: readonly (readonly [clean: Colour, old: Colour])[] = [
  [
    [0.87, 0.74, 0.49],
    [0.5, 0.45, 0.35],
  ],
  [
    [0.77, 0.62, 0.38],
    [0.42, 0.375, 0.29],
  ],
  [
    [0.62, 0.49, 0.27],
    [0.33, 0.295, 0.23],
  ],
];

const isAlike = (one: Colour, [red, green, blue]: Colour) =>
  Math.abs(one[0] - red) + Math.abs(one[1] - green) + Math.abs(one[2] - blue) < 0.03;

/** Most of it is of one of the creams: a house next to it has a cornice of the same colour, and stays. */
function isOfTheSquare(colours: readonly Colour[]): boolean {
  const cream = colours.filter((colour) => aged.some(([clean]) => isAlike(clean, colour)));
  return cream.length > colours.length * 0.5;
}

const coloursOf = (primitive: Primitive): Colour[] => {
  const paint = primitive.getAttribute('COLOR_0');
  if (!paint) return [];
  return Array.from({ length: paint.getCount() }, (_, index): Colour => {
    const [red = 0, green = 0, blue = 0] = paint.getElement(index, []);
    return [red, green, blue];
  });
};

/** Flat, with a picture of its own, and as low as the ground: the paving of the square. */
function isPaving(primitive: Primitive, height: number): boolean {
  if (!primitive.getMaterial()?.getBaseColorTexture()) return false;
  const place = primitive.getAttribute('POSITION');
  if (!place) return false;
  const [low, high] = [place.getMin([]), place.getMax([])];
  const size = [0, 1, 2].map((axis) => (high[axis] ?? 0) - (low[axis] ?? 0));
  const [thin = 0, wide = 0, long = 0] = size.toSorted((a, b) => a - b);
  return thin < 0.05 && wide > 6 && long > 6 && height < 6;
}

/**
 * The cathedral and what is round it looked as if they had been finished this morning. Their stone gets
 * the colour of granite, and materials with a name: the website draws on them the blocks, the rain and the
 * lichen of eight hundred years. See `scene/materials/old-stone.ts`.
 */
export function ageStone(document: Document): number {
  const root = document.getRoot();
  const [stone, paving] = ['old-stone', 'old-paving'].map((name) =>
    document.createMaterial(name).setMetallicFactor(0).setRoughnessFactor(1),
  );
  if (!stone || !paving) return 0;
  let points = 0;
  for (const node of root.listNodes()) {
    const height = node.getWorldTranslation()[1];
    for (const primitive of node.getMesh()?.listPrimitives() ?? []) {
      if (isPaving(primitive, height)) {
        const picture = primitive.getMaterial()?.getBaseColorTexture() ?? null;
        primitive.setMaterial(paving.setBaseColorTexture(picture));
        continue;
      }
      const colours = coloursOf(primitive);
      const paint = primitive.getAttribute('COLOR_0');
      if (!paint || !isOfTheSquare(colours)) continue;
      for (const [index, colour] of colours.entries()) {
        const old = aged.find(([clean]) => isAlike(clean, colour))?.[1];
        if (!old) continue;
        const [, , , opacity = 1] = paint.getElement(index, []);
        paint.setElement(index, paint.getElementSize() === 4 ? [...old, opacity] : [...old]);
        points++;
      }
      primitive.setMaterial(stone);
    }
  }
  return points;
}
