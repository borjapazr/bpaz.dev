import {
  AdditiveBlending,
  Color,
  ConeGeometry,
  DoubleSide,
  InstancedMesh,
  Object3D,
  ShaderMaterial,
  type Vector3,
} from 'three';

import { smoothstep } from '../../domain/entrance/timeline.ts';
import { onStage, spotlightAt, stage } from '../../domain/life/fiesta.ts';
import { roams } from '../camera/lookout.ts';
import type { Moving } from './moving.ts';
import { createSpot } from './swords.ts';

const count = 8;
/** From the truss to the boards, and a bit more for the ones that lean. */
const long = 3.5;
const colours = ['#ff4d6a', '#ffb43c', '#4d8bff', '#47e0a0'].map((code) => new Color(code));

/**
 * What the band brings in its lorry: eight lamps that sweep the boards and the meadow, and what they
 * leave on the floor. They cross and breathe with the bar, and none of them blinks.
 */
export function createStageLights(isPlaying: () => boolean, eye: () => Vector3): Moving {
  const cones = new InstancedMesh(
    new ConeGeometry(0.62, long, 18, 1, true).translate(0, -long / 2, 0),
    new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: DoubleSide,
      blending: AdditiveBlending,
      vertexShader: `varying float along; varying vec3 looks; varying vec3 from; varying vec3 tint;
        void main() {
          along = uv.y;
          tint = instanceColor;
          vec4 seen = modelViewMatrix * instanceMatrix * vec4(position, 1.0);
          looks = normalMatrix * mat3(instanceMatrix) * normal;
          from = -seen.xyz;
          gl_Position = projectionMatrix * seen;
        }`,
      fragmentShader: `varying float along; varying vec3 looks; varying vec3 from; varying vec3 tint;
        void main() {
          // Thick in the middle and nothing at its edge: that is what makes it air and not a cone
          float edge = pow(abs(dot(normalize(looks), normalize(from))), 1.7);
          gl_FragColor = vec4(tint * edge * pow(clamp(along, 0.0, 1.0), 1.4), 1.0);
          #include <colorspace_fragment>
        }`,
    }),
    count,
  );
  roams(cones);
  // They have a colour from the beginning: their shader is made before they are lit, and it asks for one
  for (let index = 0; index < count; index++) {
    cones.setColorAt(index, colours[index % colours.length] ?? new Color());
  }
  const floor = [0, 1, 2].map((index) => {
    const spot = createSpot(4.6, true);
    const at = onStage((index - 1) * 2.4, 0.03, -0.3);
    spot.mesh.position.set(at.x, at.y, at.z);
    return spot;
  });
  const lamp = new Object3D();
  lamp.rotation.order = 'YXZ';
  const tint = new Color();
  let [night, on] = [0, 0];

  return {
    objects: [cones, ...floor.map(({ mesh }) => mesh)],
    paint(mood) {
      ({ night } = mood);
    },
    move(elapsed, seconds) {
      const from = eye();
      const isNear = Math.hypot(from.x - stage.x, from.z - stage.z) < 170;
      // By day they rehearse with the lamps on, and they are hardly seen
      const goal = isPlaying() ? 0.16 + 0.84 * smoothstep(0.2, 0.8, night) : 0;
      on += (goal - on) * (1 - Math.exp(-elapsed * 1.6));
      const isLit = on > 0.01 && isNear;
      cones.visible = isLit;
      for (const { mesh } of floor) mesh.visible = isLit;
      if (!isLit) return;
      for (let index = 0; index < count; index++) {
        const { aside, ahead, power, hue } = spotlightAt(index, seconds);
        const at = onStage(-3.7 + index * 1.06, 3.2, 0.4);
        lamp.position.set(at.x, at.y, at.z);
        lamp.rotation.set(-ahead, stage.turn, aside);
        lamp.updateMatrix();
        cones.setMatrixAt(index, lamp.matrix);
        tint.copy(colours[hue] ?? colours[0] ?? tint).multiplyScalar(power * on * 0.3);
        cones.setColorAt(index, tint);
      }
      cones.instanceMatrix.needsUpdate = true;
      if (cones.instanceColor) cones.instanceColor.needsUpdate = true;
      for (const [index, { uniforms }] of floor.entries()) {
        const { power, hue } = spotlightAt(index * 3, seconds);
        uniforms.tint.value.copy(colours[hue] ?? uniforms.tint.value);
        uniforms.power.value = (0.2 + power * 0.26) * on;
      }
    },
  };
}
