import {
  CircleGeometry,
  type Color,
  CylinderGeometry,
  DoubleSide,
  type IUniform,
  Mesh,
  PlaneGeometry,
  ShaderMaterial,
} from 'three';

/** Soft noise, for foam and spray. */
export const spray = `float grain(vec2 at) { return fract(sin(dot(at, vec2(127.1, 311.7))) * 43758.5453); }
  float spray(vec2 at) {
    vec2 cell = floor(at);
    vec2 inside = fract(at);
    inside *= inside * (3.0 - 2.0 * inside);
    return mix(
      mix(grain(cell), grain(cell + vec2(1.0, 0.0)), inside.x),
      mix(grain(cell + vec2(0.0, 1.0)), grain(cell + vec2(1.0, 1.0)), inside.x),
      inside.y);
  }`;

interface Water {
  readonly foam: IUniform<Color>;
  readonly seconds: IUniform<number>;
  /** From 0 to 1. */
  readonly strength: IUniform<number>;
}

/** The water that opens behind a boat. */
export function createWake(
  length: number,
  colour: { value: Color },
  seconds: { value: number },
): Mesh {
  const wake = new Mesh(
    new PlaneGeometry(length, length * 0.42).rotateX(-Math.PI / 2),
    new ShaderMaterial({
      uniforms: { foam: colour, seconds },
      transparent: true,
      depthWrite: false,
      vertexShader: `varying vec2 at; void main() {
        at = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
      fragmentShader: `uniform vec3 foam; uniform float seconds; varying vec2 at; void main() {
        float behind = 1.0 - at.x;
        float side = abs(at.y - 0.5) * 2.0;
        float arm = (1.0 - smoothstep(0.0, 0.16, abs(side - behind * 0.9))) * (1.0 - smoothstep(0.1, 1.0, behind));
        float churn = (1.0 - smoothstep(0.0, 0.22, side)) * (1.0 - smoothstep(0.0, 0.55, behind));
        float broken = 0.65 + 0.35 * sin(at.x * 60.0 + seconds * 6.0 + side * 9.0);
        gl_FragColor = vec4(foam, (arm * 0.55 + churn * 0.6) * broken);
        #include <colorspace_fragment>
      }`,
    }),
  );
  wake.position.set(-length / 2 + 1, 0.05, 0);
  wake.renderOrder = 2;
  return wake;
}

/** The sea that boils over somebody who is coming up. */
export function createFoam(radius: number, { foam, seconds, strength }: Water): Mesh {
  const patch = new Mesh(
    new CircleGeometry(radius, 40).rotateX(-Math.PI / 2),
    new ShaderMaterial({
      uniforms: { foam, seconds, strength },
      transparent: true,
      depthWrite: false,
      vertexShader: `varying vec2 at; varying vec2 place; void main() {
        at = uv * 2.0 - 1.0;
        vec4 world = modelMatrix * vec4(position, 1.0);
        place = world.xz;
        gl_Position = projectionMatrix * viewMatrix * world;
      }`,
      fragmentShader: `uniform vec3 foam; uniform float seconds; uniform float strength;
      varying vec2 at; varying vec2 place; ${spray}
      void main() {
        float far = length(at);
        float bubbles = 0.62 * spray(place * 1.6 + vec2(seconds * 0.8, -seconds * 0.6))
          + 0.38 * spray(place * 3.7 - vec2(seconds * 1.1, seconds * 0.7));
        float froth = (1.0 - smoothstep(0.25, 1.0, far)) * smoothstep(0.44, 0.7, bubbles + (1.0 - far) * 0.2);
        gl_FragColor = vec4(foam, froth * strength * 0.9);
        #include <colorspace_fragment>
      }`,
    }),
  );
  patch.position.y = 0.12;
  patch.renderOrder = 2;
  return patch;
}

/** What a whale throws up when it breathes. */
export function createSpout({ foam, seconds, strength }: Water): Mesh {
  const spout = new Mesh(
    new CylinderGeometry(1.15, 0.12, 3.6, 18, 8, true).translate(0, 1.8, 0),
    new ShaderMaterial({
      uniforms: { foam, seconds, strength },
      transparent: true,
      depthWrite: false,
      side: DoubleSide,
      vertexShader: `varying vec2 at; void main() {
        at = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
      fragmentShader: `uniform vec3 foam; uniform float seconds; uniform float strength;
      varying vec2 at; ${spray}
      void main() {
        float drops = spray(vec2(at.x * 14.0, at.y * 5.0 - seconds * 5.0));
        float column = (1.0 - smoothstep(0.5, 1.0, at.y)) * smoothstep(0.0, 0.08, at.y);
        gl_FragColor = vec4(foam, smoothstep(0.32, 0.75, drops) * column * strength * 0.85);
        #include <colorspace_fragment>
      }`,
    }),
  );
  spout.renderOrder = 3;
  return spout;
}
