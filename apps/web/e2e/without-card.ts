/** A browser that cannot draw in 3D, for `addInitScript`. It is also the quickest way to have the page of the map without its map. */
export const withoutCard = `
  const getContext = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (kind, ...rest) {
    return kind.startsWith('webgl') ? null : getContext.call(this, kind, ...rest);
  };`;
