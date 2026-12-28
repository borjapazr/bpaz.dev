/**
 * One of them by chance, as from a bag: it does not come out again until the bag is empty, and the last one of a bag is
 * never the first one of the next. In another language they are other phrases, and the bag is filled again.
 */
export function createDraw(chance: () => number = Math.random): (all: readonly string[]) => string {
  let bag: string[] = [];
  let source: readonly string[] | null = null;
  let last = '';
  return (all) => {
    if (source !== all || bag.length === 0) {
      source = all;
      bag = all.filter((one) => one !== last);
    }
    last = bag.splice(Math.floor(chance() * bag.length), 1)[0] ?? last;
    return last;
  };
}
