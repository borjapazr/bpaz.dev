import { beamTouches, type Light, poolEdge } from './domain/light.ts';
import type { Point } from './domain/sheet.ts';
import { dotsIn, solid } from './domain/stipple.ts';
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
 * Paints the light on its own canvas. The circle where it lands shows the coloured world, and on the
 * way there the drawing turns into it dot by dot: next to the lantern there is only warm light. `from` is where the paper of the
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
  if (showsWorld) paintWorld(paper, light, placement, pictures, strength, seconds);
  paintBeam(context, light, strength, showsWorld);
  context.restore();
}

/** What the light opens, in black. The world is seen through it. */
const mask = { canvas: null as OffscreenCanvas | null };
/** The dots are round anyway: with this they are, and cost half. */
const maskDensity = 1.5;

function maskOf(width: number, height: number): OffscreenCanvasRenderingContext2D | null {
  mask.canvas ??= new OffscreenCanvas(1, 1);
  const [wide, high] = [Math.round(width * maskDensity), Math.round(height * maskDensity)];
  if (mask.canvas.width !== wide || mask.canvas.height !== high) {
    Object.assign(mask.canvas, { width: wide, height: high });
  }
  return mask.canvas.getContext('2d');
}

/** From the lantern to the farthest edge of the circle: nothing else has to be painted. */
function frameOf({ source, pool, radius }: Light) {
  const reach = radius * 1.25;
  return {
    left: Math.min(source.x, pool.x - reach),
    top: Math.min(source.y, pool.y - reach),
    right: Math.max(source.x, pool.x + reach),
    bottom: Math.max(source.y, pool.y + reach),
  };
}

function paintWorld(
  { context, width, height }: LinePaper,
  light: Light,
  placement: Placement,
  pictures: readonly Picture[],
  strength: number,
  seconds: number,
): void {
  const holes = maskOf(width, height);
  if (!holes) return;
  holes.setTransform(maskDensity, 0, 0, maskDensity, 0, 0);
  holes.clearRect(0, 0, width, height);
  holes.beginPath();
  for (const { x, y, radius } of dotsIn(light, placement, { width, height }, strength)) {
    holes.moveTo(x + radius, y);
    holes.arc(x, y, radius, 0, Math.PI * 2);
  }
  // The heart of the circle opens at once, when most of the dots are there
  const heart = light.radius * solid * Math.min(1, Math.max(0, (strength - 0.35) / 0.5));
  for (const [index, point] of poolEdge({ ...light, radius: heart }, seconds).entries()) {
    if (index === 0) holes.moveTo(point.x, point.y);
    else holes.lineTo(point.x, point.y);
  }
  holes.closePath();
  holes.fill();

  const { left, top, right, bottom } = frameOf(light);
  context.save();
  context.beginPath();
  context.rect(left, top, right - left, bottom - top);
  context.clip();
  for (const { image, x, y, width: wide, height: high } of pictures) {
    context.drawImage(
      image,
      placement.x + x * placement.scale,
      placement.y + y * placement.scale,
      wide * placement.scale,
      high * placement.scale,
    );
  }
  context.restore();
  context.globalCompositeOperation = 'destination-in';
  context.drawImage(holes.canvas, 0, 0, width, height);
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
