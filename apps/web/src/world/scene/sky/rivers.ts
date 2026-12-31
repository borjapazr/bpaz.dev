import { ShaderMaterial } from 'three';

import { spreadingColour } from '../materials/reveal.ts';

/**
 * The water of the rivers. It takes the light, the hour and the clock of the sea, but not its
 * waves: those are longer than any river here is wide. Every point knows where it is on its river
 * (`_flow`: across, metres from the source, and how steep it is), and the current goes that way.
 */
export function createRiverWater(sea: ShaderMaterial, isBuilding: boolean): ShaderMaterial {
  return new ShaderMaterial({
    // The same boxes, not copies: whoever paints the sea paints the rivers
    uniforms: sea.uniforms,
    defines: isBuilding ? { BUILDING: '' } : {},
    fog: true,
    // Only where it begins and where it ends: the rest of it is as solid as it was
    transparent: true,
    premultipliedAlpha: true,
    vertexShader: `#include <fog_pars_vertex>
    attribute vec3 _flow; varying vec3 flow; varying vec3 place;
    void main() {
      flow = _flow;
      vec4 world = modelMatrix * vec4(position, 1.0);
      place = world.xyz;
      vec4 mvPosition = viewMatrix * world;
      gl_Position = projectionMatrix * mvPosition;
      #include <fog_vertex>
    }`,
    fragmentShader: `#include <fog_pars_fragment>
    #ifdef BUILDING
    ${spreadingColour}
    #endif
    uniform float seconds; uniform vec3 deep; uniform vec3 shine; uniform vec3 foam;
    uniform vec3 sun; uniform sampler2D waves; varying vec3 flow; varying vec3 place;
    // Waves as long as the current is fast, going down with it
    vec2 lean(vec2 size, float pace, float aside) {
      return texture2D(waves, vec2(flow.x * size.x + aside, (flow.y - pace * seconds) * size.y)).rg * 2.0 - 1.0;
    }
    void main() {
      vec3 eye = normalize(cameraPosition - place);
      float distance = length(cameraPosition - place);
      float calm = exp(-distance * 0.012);
      float haste = smoothstep(0.08, 0.7, flow.z);
      vec2 leaning = lean(vec2(0.09, 0.055), 0.55, 0.2) + 0.7 * lean(vec2(0.17, 0.12), 0.8, 0.6);
      vec3 normal = normalize(vec3(leaning.x * 0.2, 1.0, leaning.y * 0.2));
      float rim = pow(1.0 - max(dot(normal, eye), 0.0), 4.0);
      float glint = pow(max(dot(normal, normalize(eye + sun)), 0.0), 140.0) * calm;
      vec3 colour = mix(deep, shine, clamp(0.3 + rim * 0.6 + 0.2 * leaning.x * calm, 0.0, 1.0));
      // Near its banks there is little water, and the stones of the bed are seen through it
      float shallow = smoothstep(0.35, 0.95, abs(flow.x) + 0.12 * leaning.y);
      colour = mix(colour, mix(colour, foam, 0.2) * vec3(0.96, 0.9, 0.7), shallow * 0.75) + glint * 0.55;
      // Where it comes down it breaks, and at the edges it leaves a thread of foam
      float broken = smoothstep(0.1, 0.9, leaning.x + 0.5 * leaning.y + haste * 1.2);
      float thread = smoothstep(0.72, 0.86, abs(flow.x) + 0.1 * leaning.x) * smoothstep(0.0, 0.6, leaning.y);
      colour = mix(colour, foam, clamp(broken * haste * 0.75 + thread * 0.3 * calm, 0.0, 0.85));
      gl_FragColor = vec4(colour, 1.0);
      #include <colorspace_fragment>
      #include <fog_fragment>
      #ifdef BUILDING
      if (revealClock < 90.0) {
        // Rivers get their colour with their valley
        vec4 painted = spread(gl_FragColor.rgb, vec3(place.x, 1.0, place.z));
        gl_FragColor = vec4(painted.rgb * painted.a, painted.a);
      }
      #endif
      // It comes out of the grass little by little, and it is the sea before it gets under it: there was an edge between the two
      gl_FragColor *= smoothstep(0.0, 1.6, flow.y) * smoothstep(0.0, 0.1, place.y);
    }`,
  });
}
