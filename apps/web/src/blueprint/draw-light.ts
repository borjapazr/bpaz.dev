import { shrink } from '../shared/stage/card-accounts.ts';
import type { Light } from './domain/light.ts';
import type { Opening, Placement } from './domain/view.ts';
import { fragmentShader, mostPictures, vertexShader } from './light-shader.ts';

/** A piece of the coloured world, with the place it takes on the sheet. */
export interface Picture {
  readonly image: ImageBitmap;
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  /** When it arrived. It comes out over what there was, and nobody sees it change. */
  readonly since: number;
}

interface Scene {
  readonly light: Light;
  readonly placement: Placement;
  readonly pictures: readonly Picture[];
  /** From 0, off, to 1. */
  readonly strength: number;
  readonly seconds: number;
  /** Where the paper of the page ends: a light that came out on its other side would be a stain. */
  readonly from: number;
  /** What the texts of a phone leave free now, one under the other. Null when they are not over the drawing: all is free. */
  readonly openings: readonly Opening[] | null;
}

/** What shines round the lantern, in pixels. */
const halo = 120;
/** What a picture takes to come out, in seconds. */
const comingOut = 0.5;

/** The light on its own canvas. */
export interface LightPainter {
  resize(width: number, height: number, density: number): void;
  /** The colours of the page: they change with its theme. */
  dress(): void;
  draw(scene: Scene): void;
  /** Gives back the room that a picture takes. */
  forget(image: ImageBitmap): void;
  /** Nobody sees it: it gives back all the room, until it has a size again. */
  rest(): void;
}

/** Null when there is no graphics card to ask: the drawing is complete without its light. */
export function createLightPainter(canvas: HTMLCanvasElement): LightPainter | null {
  const gl = canvas.getContext('webgl2', { antialias: false, depth: false, stencil: false });
  const program = gl && build(gl);
  if (!gl || !program) return null;
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(gl.getAttribLocation(program, 'corner'));
  gl.vertexAttribPointer(gl.getAttribLocation(program, 'corner'), 2, gl.FLOAT, false, 0, 0);

  const at = (name: string) => gl.getUniformLocation(program, name);
  const uniforms = {
    screen: at('screen'),
    density: at('density'),
    seconds: at('seconds'),
    strength: at('strength'),
    source: at('source'),
    pool: at('pool'),
    sun: at('sun'),
    night: at('night'),
    places: at('places'),
    here: at('here'),
    openings: at('openings'),
    horizon: at('horizon'),
  };
  gl.uniform1iv(
    at('pictures'),
    Array.from({ length: mostPictures }, (_, index) => index),
  );
  const textures = new Map<ImageBitmap, WebGLTexture>();
  const places = new Float32Array(mostPictures * 4);
  const here = new Float32Array(mostPictures);
  const edges = new Float32Array(4);
  let size = { width: 0, height: 0, density: 1 };
  let isClean = true;

  function hang({ image }: Picture, index: number): void {
    if (!gl) return;
    gl.activeTexture(gl.TEXTURE0 + index);
    const known = textures.get(image);
    const texture = known ?? gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    if (known) return;
    textures.set(image, texture);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.generateMipmap(gl.TEXTURE_2D);
    // The graphics card has its own copy from here on
    image.close();
  }

  const painter: LightPainter = {
    resize(width, height, density) {
      size = { width, height, density };
      canvas.width = Math.round(width * density);
      canvas.height = Math.round(height * density);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(uniforms.screen, width, height);
      gl.uniform1f(uniforms.density, density);
      isClean = true;
    },
    dress() {
      const style = getComputedStyle(document.documentElement);
      const [red, green, blue] = colourOf(style.getPropertyValue('--paper'));
      gl.uniform3fv(uniforms.sun, colourOf(style.getPropertyValue('--sun')));
      gl.uniform1f(uniforms.night, red + green + blue < 1.5 ? 1 : 0);
    },
    draw({ light, placement, pictures, strength, seconds, from, openings }) {
      const isOut = strength <= 0.01 || pictures.length === 0;
      if (isOut && isClean) return;
      gl.disable(gl.SCISSOR_TEST);
      gl.clear(gl.COLOR_BUFFER_BIT);
      isClean = isOut;
      if (isOut) return;
      const { source, pool, radius } = light;
      // From the lantern to the farthest edge: nothing else has to be calculated
      const reach = radius * 1.6;
      const left = Math.max(from, 0, Math.min(source.x - halo, pool.x - reach));
      const right = Math.min(size.width, Math.max(source.x + halo, pool.x + reach));
      const top = Math.max(0, Math.min(source.y - halo, pool.y - reach));
      const bottom = Math.min(size.height, Math.max(source.y + halo, pool.y + reach));
      if (right <= left || bottom <= top) return;
      const pixels = (value: number) => Math.round(value * size.density);
      gl.enable(gl.SCISSOR_TEST);
      gl.scissor(
        pixels(left),
        pixels(size.height - bottom),
        pixels(right - left),
        pixels(bottom - top),
      );
      places.fill(0);
      for (const [index, picture] of pictures.slice(-mostPictures).entries()) {
        hang(picture, index);
        const { scale } = placement;
        places.set(
          [
            placement.x + picture.x * scale,
            placement.y + picture.y * scale,
            picture.width * scale,
            picture.height * scale,
          ],
          index * 4,
        );
        here[index] = Math.min(1, (seconds - picture.since / 1000) / comingOut);
      }
      gl.uniform4fv(uniforms.places, places);
      gl.uniform1fv(uniforms.here, here);
      gl.uniform2f(uniforms.source, source.x, source.y);
      gl.uniform3f(uniforms.pool, pool.x, pool.y, radius);
      gl.uniform1f(uniforms.seconds, seconds);
      gl.uniform1f(uniforms.strength, strength);
      const open = openings ?? [{ centre: size.height / 2, height: size.height + 200 }];
      for (const index of [0, 1]) {
        // One that is not there is out of the screen
        const { centre, height } = open[index] ?? { centre: -300, height: 0 };
        edges[index * 2] = centre - height / 2;
        edges[index * 2 + 1] = centre + height / 2;
      }
      gl.uniform2fv(uniforms.openings, edges);
      // Half a dot inside: its very edge belongs to nobody
      gl.uniform1f(uniforms.horizon, placement.y + 0.5 / size.density);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    forget(image) {
      gl.deleteTexture(textures.get(image) ?? null);
      textures.delete(image);
      image.close();
    },
    rest() {
      for (const texture of textures.values()) gl.deleteTexture(texture);
      textures.clear();
      shrink(canvas);
    },
  };
  painter.dress();
  return painter;
}

function build(gl: WebGL2RenderingContext): WebGLProgram | null {
  const program = gl.createProgram();
  for (const [kind, source] of [
    [gl.VERTEX_SHADER, vertexShader],
    [gl.FRAGMENT_SHADER, fragmentShader],
  ] as const) {
    const shader = gl.createShader(kind);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (gl.getProgramParameter(program, gl.LINK_STATUS)) return program;
  console.warn('The lighthouse stays off', gl.getProgramInfoLog(program));
  return null;
}

/** `#rrggbb` as three numbers from 0 to 1. */
function colourOf(hex: string): [number, number, number] {
  const value = Number.parseInt(hex.trim().slice(1), 16);
  return [(value >> 16) / 255, ((value >> 8) & 255) / 255, (value & 255) / 255];
}
