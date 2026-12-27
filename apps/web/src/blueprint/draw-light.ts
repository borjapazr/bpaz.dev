import { beamTouches, type Light, poolEdge } from './domain/light.ts';
import type { Point } from './domain/sheet.ts';
import type { Placement } from './domain/view.ts';
import type { LinePaper } from './draw-lines.ts';

/** A piece of the coloured world, with the place it takes on the sheet. */
export interface Picture {
  readonly image: ImageBitmap;
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

const beamWidths = [1, 0.9, 0.8, 0.68, 0.54] as const;

/**
 * Paints the light on its own canvas. The circle where it lands shows the coloured world; on the
 * way there it is just light, warm and see-through, over the drawing. `from` is where the paper of the
 * page ends: a beam that came out on its other side would be a stain on the margin.
 */
export function drawLight(
  paper: LinePaper,
  light: Light,
  placement: Placement,
  pictures: readonly Picture[],
  strength: number,
  seconds: number,
  from: number,
): void {
  const { context, width, height, density } = paper;
  context.setTransform(density, 0, 0, density, 0, 0);
  context.clearRect(0, 0, width, height);
  if (strength <= 0.01) return;
  context.save();
  context.beginPath();
  context.rect(from, 0, width - from, height);
  context.clip();

  const showsWorld = pictures.length > 0;
  if (showsWorld) paintPool(context, light, placement, pictures, strength, seconds);
  paintBeam(context, light, strength, showsWorld);
  context.restore();
}

function paintPool(
  context: CanvasRenderingContext2D,
  light: Light,
  placement: Placement,
  pictures: readonly Picture[],
  strength: number,
  seconds: number,
): void {
  const { pool, radius } = light;
  // The world first, only around the pool
  const reach = radius * 1.2;
  context.save();
  context.beginPath();
  context.rect(pool.x - reach, pool.y - reach, reach * 2, reach * 2);
  context.clip();
  for (const { image, x, y, width, height } of pictures) {
    context.drawImage(
      image,
      placement.x + x * placement.scale,
      placement.y + y * placement.scale,
      width * placement.scale,
      height * placement.scale,
    );
  }
  context.restore();

  // Then the mask that leaves only the pool: solid in the middle, watercolour at the edge
  const mask = context.createRadialGradient(
    pool.x,
    pool.y,
    radius * 0.7,
    pool.x,
    pool.y,
    radius * 1.04,
  );
  mask.addColorStop(0, `rgb(0 0 0 / ${strength})`);
  mask.addColorStop(0.55, `rgb(0 0 0 / ${strength * 0.86})`);
  mask.addColorStop(1, 'rgb(0 0 0 / 0)');
  context.globalCompositeOperation = 'destination-in';
  context.fillStyle = mask;
  context.beginPath();
  for (const [index, point] of poolEdge(light, seconds).entries()) {
    if (index === 0) context.moveTo(point.x, point.y);
    else context.lineTo(point.x, point.y);
  }
  context.closePath();
  context.fill();
  context.globalCompositeOperation = 'source-over';
}

function paintBeam(
  context: CanvasRenderingContext2D,
  light: Light,
  strength: number,
  withPool: boolean,
): void {
  const touches = beamTouches(light);
  if (!touches) return;
  const { source, pool } = light;
  const glow = context.createLinearGradient(source.x, source.y, pool.x, pool.y);
  glow.addColorStop(0, `rgb(255 205 46 / ${0.17 * strength})`);
  glow.addColorStop(withPool ? 0.72 : 1, `rgb(255 205 46 / ${0.07 * strength})`);
  glow.addColorStop(1, 'rgb(255 205 46 / 0)');
  // Behind what is already painted: the light never tints the world that it reveals
  context.globalCompositeOperation = 'destination-over';
  context.fillStyle = glow;
  // Several beams, one inside another: the sides fade instead of being cut with a knife
  const middle = { x: (touches[0].x + touches[1].x) / 2, y: (touches[0].y + touches[1].y) / 2 };
  for (const width of beamWidths) {
    const side = (touch: Point): Point => ({
      x: middle.x + (touch.x - middle.x) * width,
      y: middle.y + (touch.y - middle.y) * width,
    });
    const [left, right] = [side(touches[0]), side(touches[1])];
    context.beginPath();
    context.moveTo(source.x, source.y);
    context.lineTo(left.x, left.y);
    context.lineTo(pool.x, pool.y);
    context.lineTo(right.x, right.y);
    context.closePath();
    context.fill();
  }
  context.globalCompositeOperation = 'source-over';
}
