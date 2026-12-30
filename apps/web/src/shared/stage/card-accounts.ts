/** What a graphics card makes when it is asked to, and keeps until it is told to forget it. */
interface Kind {
  /** Deletes all the ones that are left. */
  close(): void;
  readonly open: number;
}

export interface CardAccounts {
  /** How many things of the page are on the card. */
  readonly open: number;
  /** Gives all of them back. Whoever was still on their way finds it closed: what they ask for goes as it comes. */
  close(): void;
}

/** How to leave each card as it was. While working, the same one comes back with another map. */
const undo = new WeakMap<WebGL2RenderingContext, () => void>();

/**
 * Writes down everything that is asked of a card, to give all of it back in the end.
 *
 * It looks like what a browser does by itself, and Safari does not. It keeps everything that a page has asked for until
 * somebody tidies up, and that may be never: giving the card back with `loseContext` is not enough, and it even stops one
 * from deleting anything afterwards. Each visit to the map left three hundred megabytes behind, and at the third one the
 * phone took the card away. three.js deletes what it has drawn, and not what has only been taken there.
 */
export function keepAccounts(card: WebGL2RenderingContext): CardAccounts {
  const kinds: Kind[] = [];
  let isClosed = false;
  function account<Asked extends readonly unknown[], Made>(
    make: (...asked: Asked) => Made,
    forget: (one: Made | null) => void,
  ) {
    const all = new Set<Made>();
    kinds.push({
      get open() {
        return all.size;
      },
      close() {
        for (const one of all) forget(one);
        all.clear();
      },
    });
    return [
      (...asked: Asked): Made => {
        const one = make(...asked);
        if (isClosed) forget(one);
        else if (one) all.add(one);
        return one;
      },
      (one: Made | null): void => {
        if (one) all.delete(one);
        forget(one);
      },
    ] as const;
  }

  undo.get(card)?.();
  /* oxlint-disable typescript/unbound-method -- each one is tied to its card right here */
  const { createTexture, deleteTexture, createBuffer, deleteBuffer } = card;
  const { createRenderbuffer, deleteRenderbuffer, createFramebuffer, deleteFramebuffer } = card;
  const { createVertexArray, deleteVertexArray, createProgram, deleteProgram } = card;
  const { createShader, deleteShader } = card;
  undo.set(card, () => {
    Object.assign(card, { createTexture, deleteTexture, createBuffer, deleteBuffer });
    Object.assign(card, { createRenderbuffer, deleteRenderbuffer });
    Object.assign(card, { createFramebuffer, deleteFramebuffer });
    Object.assign(card, { createVertexArray, deleteVertexArray });
    Object.assign(card, { createProgram, deleteProgram, createShader, deleteShader });
  });
  [card.createTexture, card.deleteTexture] = account(
    createTexture.bind(card),
    deleteTexture.bind(card),
  );
  [card.createBuffer, card.deleteBuffer] = account(
    createBuffer.bind(card),
    deleteBuffer.bind(card),
  );
  [card.createRenderbuffer, card.deleteRenderbuffer] = account(
    createRenderbuffer.bind(card),
    deleteRenderbuffer.bind(card),
  );
  [card.createFramebuffer, card.deleteFramebuffer] = account(
    createFramebuffer.bind(card),
    deleteFramebuffer.bind(card),
  );
  [card.createVertexArray, card.deleteVertexArray] = account(
    createVertexArray.bind(card),
    deleteVertexArray.bind(card),
  );
  [card.createProgram, card.deleteProgram] = account(
    createProgram.bind(card),
    deleteProgram.bind(card),
  );
  [card.createShader, card.deleteShader] = account<[type: number], WebGLShader | null>(
    createShader.bind(card),
    deleteShader.bind(card),
  );
  /* oxlint-enable typescript/unbound-method */

  return {
    get open() {
      return kinds.reduce((sum, { open }) => sum + open, 0);
    },
    close() {
      isClosed = true;
      for (const kind of kinds) kind.close();
    },
  };
}

/** The picture of a canvas that nobody sees any more takes as much as all of what it had in it. */
export function shrink(canvas: HTMLCanvasElement): void {
  canvas.width = 1;
  canvas.height = 1;
}
