/**
 * The styles are written in the pixels of a laptop, and this turns them into parts of the size of the letter of the page
 * (`rem`), which grows with the screen from there on. So on a big screen, or when somebody makes the page smaller,
 * everything grows together: letters, air, sheet, list and bar. On a laptop and under it nothing changes.
 *
 * What stays as it is written:
 * - Lines of one or two pixels, that would be blurred, and the widths of `@media`, which are about the screen.
 * - What is inside a drawing. There a pixel is not of the screen but of the drawing, that already grows whole: when it was
 *   turned, the head of Jen came off. Its strokes and its hinges are known by their name, and for anything else its rule
 *   says "units of the drawing" in a comment.
 *
 * The rule is in docs/design/system.md.
 */
const letter = 16;
const line = 2;

/** What is quoted, and the address of a picture, are not measures. */
const notMeasures = /url\([^)]*\)|"[^"]*"|'[^']*'/g;
const pixels = /(?<![\w.#-])(-?\d*\.?\d+)px\b/g;
/** These are only said inside a drawing. */
const ofDrawings = /^(?:stroke-|transform-origin$)/;
const says = /units of the drawing/;

const turn = (part: string): string =>
  part.replaceAll(pixels, (whole, amount: string) =>
    Math.abs(Number(amount)) <= line ? whole : `${Number((Number(amount) / letter).toFixed(4))}rem`,
  );

export function toProportion(value: string): string {
  let from = 0;
  let turned = '';
  for (const quoted of value.matchAll(notMeasures)) {
    turned += turn(value.slice(from, quoted.index)) + quoted[0];
    from = quoted.index + quoted[0].length;
  }
  return turned + turn(value.slice(from));
}

interface Declaration {
  readonly prop: string;
  value: string;
  readonly parent?: object | undefined;
}

/** For the styles of Vite. */
export const inProportion = {
  postcssPlugin: 'in-proportion',
  Declaration(declaration: Declaration): void {
    const { parent, prop, value } = declaration;
    if (!value.includes('px') || ofDrawings.test(prop) || isInADrawing(parent)) return;
    // The size of the letter of the page is what all the others are a part of
    if (prop === 'font-size' && parent && 'selector' in parent && parent.selector === 'html')
      return;
    declaration.value = toProportion(value);
  },
};

function isInADrawing(rule: object | undefined): boolean {
  if (!rule || !('nodes' in rule) || !Array.isArray(rule.nodes)) return false;
  return rule.nodes.some(
    (node: { readonly type?: string; readonly text?: string }) =>
      node.type === 'comment' && says.test(node.text ?? ''),
  );
}
