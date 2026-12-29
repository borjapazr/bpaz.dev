import {
  AdditiveBlending,
  CircleGeometry,
  Color,
  ConeGeometry,
  Float32BufferAttribute,
  DoubleSide,
  Group,
  InstancedMesh,
  LatheGeometry,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  ShaderMaterial,
  SphereGeometry,
  TorusGeometry,
  Vector2,
} from 'three';

import type { Point3 } from '../../domain/camera.ts';

const bulbs = 24;
/** Plates round the hull. Between one and the next there is a dark joint. */
const plates = 16;

/** From the lens under it to the ring of the glass: how far from the middle, how high and its colour. */
const profile = [
  [0.42, -0.36, '#59636f'],
  [0.5, -0.4, '#2f3844'],
  [0.62, -0.36, '#7d8894'],
  [1.02, -0.24, '#93a0ac'],
  [1.06, -0.2, '#2f3844'],
  [1.36, -0.13, '#aab6c1'],
  [1.5, -0.05, '#5d6874'],
  [1.56, 0, '#e4ebf0'],
  [1.5, 0.05, '#8b98a5'],
  [1.18, 0.13, '#cad4dc'],
  [1.14, 0.17, '#3a4552'],
  [0.92, 0.22, '#dde5ea'],
  [0.72, 0.3, '#b4c0ca'],
  [0.68, 0.34, '#3a4552'],
  [0.6, 0.34, '#f2f6f8'],
] as const;

/** The hull, plate by plate, with the paint in its points. */
function createHull(): LatheGeometry {
  const steps = plates * 6;
  const hull = new LatheGeometry(
    profile.map(([away, high]) => new Vector2(away, high)),
    steps,
  );
  const paint: number[] = [];
  const colour = new Color();
  for (let step = 0; step <= steps; step++) {
    const isJoint = step % 6 === 0;
    const plate = Math.floor(step / 6) % plates;
    for (const [away, , tone] of profile) {
      colour.set(tone);
      if (away > 0.62) colour.multiplyScalar(isJoint ? 0.42 : 0.92 + ((plate * 7) % 5) * 0.035);
      paint.push(colour.r, colour.g, colour.b);
    }
  }
  hull.setAttribute('color', new Float32BufferAttribute(paint, 3));
  return hull;
}

/** Whoever drives it, up to the shoulders: there is no more to be seen through the glass. */
function createPilot(): Group {
  const pilot = new Group();
  const skin = new MeshLambertMaterial({ color: '#8fbf7a', emissive: '#2c5a34' });
  const head = new Mesh(new SphereGeometry(0.17, 20, 14), skin);
  head.scale.set(1, 1.15, 0.95);
  head.position.y = 0.58;
  const body = new Mesh(new SphereGeometry(0.15, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), skin);
  body.position.y = 0.32;
  const eyes = [-1, 1].map((side) => {
    const eye = new Mesh(
      new SphereGeometry(0.06, 12, 8),
      new MeshBasicMaterial({ color: '#0b1210' }),
    );
    eye.scale.set(0.8, 1.3, 0.5);
    eye.rotation.z = side * -0.4;
    eye.position.set(side * 0.075, 0.6, 0.135);
    return eye;
  });
  pilot.add(head, body, ...eyes);
  return pilot;
}

/** Glass: it is only seen where it turns away, and where the light of inside touches it. */
function glassMaterial(): ShaderMaterial {
  return new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    vertexShader: `varying vec3 out_; varying vec3 to; void main() {
      vec4 seen = modelViewMatrix * vec4(position, 1.0);
      out_ = normalize(normalMatrix * normal);
      to = normalize(-seen.xyz);
      gl_Position = projectionMatrix * seen;
    }`,
    fragmentShader: `varying vec3 out_; varying vec3 to; void main() {
      float edge = pow(1.0 - max(dot(normalize(out_), normalize(to)), 0.0), 2.2);
      float shine = smoothstep(0.93, 0.99, dot(normalize(out_), normalize(vec3(-0.45, 0.7, 0.55))));
      gl_FragColor = vec4(mix(vec3(0.32, 0.86, 0.72), vec3(0.93, 1.0, 0.98), max(edge * 0.6, shine)), 0.16 + edge * 0.6 + shine * 0.6);
      #include <colorspace_fragment>
    }`,
  });
}

/** A soft light, for flames and for what a beam leaves on the grass. */
export function glowMaterial(colour: Color): ShaderMaterial {
  return new ShaderMaterial({
    uniforms: { colour: { value: colour } },
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    vertexShader: `varying vec2 at; void main() {
      at = uv * 2.0 - 1.0;
      vec4 centre = vec4(position, 1.0);
      #ifdef USE_INSTANCING
        // They look at whoever looks at them
        vec4 seen = modelViewMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
        seen.xy += position.xy * length(instanceMatrix[0].xyz);
        gl_Position = projectionMatrix * seen;
      #else
        gl_Position = projectionMatrix * modelViewMatrix * centre;
      #endif
    }`,
    fragmentShader: `uniform vec3 colour; varying vec2 at; void main() {
      float far = length(at);
      float light = (1.0 - smoothstep(0.05, 0.16, far)) + exp(-far * 5.0) * (1.0 - smoothstep(0.2, 1.0, far)) * 0.7;
      gl_FragColor = vec4(colour * light, 1.0);
      #include <colorspace_fragment>
    }`,
  });
}

export interface Saucer {
  readonly saucer: Group;
  /** What its light leaves on the ground. */
  readonly pool: Mesh;
  /** Where it is, how much of its beam there is, and how high the ground under it. */
  show(at: Point3, beam: number, floor: number, seconds: number): void;
}

/** The one that takes cows in Frades, and that takes home who was in a basket. */
export function createSaucer(): Saucer {
  const clock = { value: 0 };
  const saucer = new Group();
  const metal = new MeshLambertMaterial({ vertexColors: true, emissive: '#18222f' });
  const dome = new Mesh(
    new SphereGeometry(0.6, 32, 14, 0, Math.PI * 2, 0, Math.PI / 2),
    glassMaterial(),
  );
  dome.position.y = 0.32;
  dome.scale.y = 0.92;
  const pilot = createPilot();
  // Under it, what the beam comes out of: a lens, and a ring that lights up with it
  const lens = new Mesh(
    new SphereGeometry(0.44, 24, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2),
    new MeshBasicMaterial({ color: '#9dffd9' }),
  );
  lens.scale.y = 0.32;
  lens.position.y = -0.35;
  const ring = new Mesh(
    new TorusGeometry(0.84, 0.028, 8, 48).rotateX(Math.PI / 2),
    new MeshBasicMaterial({ color: '#7dffd0' }),
  );
  ring.position.y = -0.315;
  const [dim, bright] = [new Color('#1f5a48'), new Color('#b8ffe6')];
  const bulb = new InstancedMesh(new SphereGeometry(0.052, 10, 8), new MeshBasicMaterial(), bulbs);
  const place = new Matrix4();
  const tint = new Color();
  for (let index = 0; index < bulbs; index++) {
    const angle = (index / bulbs) * Math.PI * 2;
    bulb.setMatrixAt(
      index,
      place.makeTranslation(Math.cos(angle) * 1.45, -0.085, Math.sin(angle) * 1.45),
    );
    bulb.setColorAt(index, tint.set('#000'));
  }
  const beamPower = { value: 0 };
  const beam = new Mesh(
    new ConeGeometry(1.8, 8, 32, 1, true).translate(0, -4, 0),
    new ShaderMaterial({
      uniforms: { power: beamPower, seconds: clock },
      transparent: true,
      depthWrite: false,
      side: DoubleSide,
      blending: AdditiveBlending,
      vertexShader: `varying vec2 at; varying float away; void main() {
        at = uv;
        vec4 seen = modelViewMatrix * vec4(position, 1.0);
        away = -seen.z;
        gl_Position = projectionMatrix * seen;
      }`,
      fragmentShader: `uniform float power; uniform float seconds; varying vec2 at; varying float away; void main() {
        float rings = 0.026 + 0.03 * step(0.5, fract(at.y * 7.0 - seconds * 1.6));
        gl_FragColor = vec4(vec3(0.35, 0.95, 0.7) * power * rings * smoothstep(0.0, 0.2, at.y), 1.0);
        // From near it is a wall of light, and what goes up in it could not be seen
        gl_FragColor.rgb *= 0.22 + 0.78 * smoothstep(3.0, 13.0, away);
        #include <colorspace_fragment>
      }`,
    }),
  );
  const pool = new Mesh(
    new CircleGeometry(3.4, 32).rotateX(-Math.PI / 2),
    glowMaterial(new Color('#2c8f69')),
  );
  const hull = new Mesh(createHull(), metal);
  hull.castShadow = true;
  saucer.add(hull, lens, ring, pilot, dome, bulb, beam);
  return {
    saucer,
    pool,
    show(at, power, floor, seconds) {
      clock.value = seconds;
      saucer.position.set(at.x, at.y, at.z);
      saucer.rotation.set(
        Math.sin(seconds * 1.7) * 0.05,
        seconds * 0.8,
        Math.cos(seconds * 1.3) * 0.05,
      );
      // The hull turns, and whoever drives it looks ahead
      pilot.rotation.y = -saucer.rotation.y + Math.sin(seconds * 0.7) * 0.5;
      lens.material.color.lerpColors(dim, bright, power);
      ring.material.color.copy(lens.material.color);
      beamPower.value = power;
      beam.visible = power > 0;
      // The nearer it is, the less it opens
      const high = Math.max(0.1, (at.y - floor) / 8);
      beam.scale.set(0.35 + high * 0.65, high, 0.35 + high * 0.65);
      pool.visible = power > 0;
      pool.position.set(at.x, floor + 0.12, at.z);
      pool.scale.setScalar(0.4 + power * 0.6);
      for (let index = 0; index < bulbs; index++) {
        const isOn = (index + Math.floor(seconds * 9)) % 3 === 0;
        bulb.setColorAt(index, tint.set(isOn ? '#ffe9a0' : '#5a3d1a'));
      }
      if (bulb.instanceColor) bulb.instanceColor.needsUpdate = true;
    },
  };
}
