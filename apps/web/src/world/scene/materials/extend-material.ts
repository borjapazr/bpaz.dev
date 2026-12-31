import { type IUniform, type MeshLambertMaterial, ShaderChunk } from 'three';

/**
 * A small addition to a material of Three.js: what it needs, and what it does to the colour. In both shaders there are
 * `mapPlace`, where that point is on the map, and in the second one `mapFace`, where it looks: between two corners that do
 * not agree it is shorter than one, and that is how the stone of a slope ends little by little.
 */
export interface Extension {
  readonly name: string;
  readonly uniforms?: Readonly<Record<string, IUniform>>;
  /** Declarations that both shaders share. Each number here is paid for once for each corner of the map: see `lighten`. */
  readonly shared?: string;
  readonly vertexHead?: string;
  /** It can change `transformed`. */
  readonly vertexBody?: string;
  /** After everything has been placed: it can change `mvPosition` and `gl_Position`. */
  readonly vertexEnd?: string;
  readonly fragmentHead?: string;
  /** It can change `diffuseColor`. */
  readonly fragmentBody?: string;
  /** What shines by itself is known: it can change `totalEmissiveRadiance`. */
  readonly fragmentGlow?: string;
  /** With the light and the fog already on it: it can change `gl_FragColor`. */
  readonly fragmentEnd?: string;
}

interface Shaders {
  vertexShader: string;
  fragmentShader: string;
}

const join = (extensions: readonly Extension[], part: Exclude<keyof Extension, 'uniforms'>) =>
  extensions.map((extension) => extension[part] ?? '').join('\n');

const after = (shader: string, place: string, what: string) =>
  shader.replace(place, `${place}\n${what}`);

/** Changes what three.js says. If it does not say it any more, it is better to know than to draw something else. */
function change(shader: string, changes: readonly (readonly [from: string, to: string])[]): string {
  let changed = shader;
  for (const [from, to] of changes) {
    if (!changed.includes(from)) throw new Error(`three.js does not say this any more: ${from}`);
    changed = changed.replace(from, () => to);
  }
  return changed;
}

/** A piece of three.js, with something of it changed. */
const chunk = (
  name: keyof typeof ShaderChunk,
  ...changes: readonly (readonly [from: string, to: string])[]
): readonly [string, string] => [`#include <${name}>`, change(ShaderChunk[name], changes)];
const gone = (name: keyof typeof ShaderChunk): readonly [string, string] => [
  `#include <${name}>`,
  '',
];

const whereItIs = `{
  vec4 standing = vec4(transformed, 1.0);
  #ifdef USE_BATCHING
    standing = batchingMatrix * standing;
  #endif
  #ifdef USE_INSTANCING
    standing = instanceMatrix * standing;
  #endif
  mapPlace = (modelMatrix * standing).xyz;
}`;

const theRest = `
  vViewPosition = -(viewMatrix * vec4(mapPlace, 1.0)).xyz;
  #ifdef FLAT_SHADED
    mapFace = normalize(cross(dFdx(mapPlace), dFdy(mapPlace)));
  #else
    mapFace = (vec4(vNormal, 0.0) * viewMatrix).xyz;
  #endif
  #ifdef USE_FOG
    vFogDepth = vViewPosition.z;
  #endif
  #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
    vDirectionalShadowCoord[0] = directionalShadowMatrix[0]
      * vec4(mapPlace + mapFace * directionalLightShadows[0].shadowNormalBias, 1.0);
  #endif`;

/**
 * Makes each corner carry less. Before it paints a single dot, the card of a phone keeps the corners of the whole picture
 * with all that they say, and there are hundreds of thousands. Each one said the same place up to four times: for its
 * shadow, for the fog, for the lamps and for its stone. Now it only says where it is on the map and where it looks, and
 * each dot works out the rest: from twenty-five numbers to twelve, and half of the memory of each picture.
 */
export function lighten(
  { vertexShader, fragmentShader }: Shaders,
  isLitAsPainted: boolean,
): Shaders {
  const lights = 'varying vec2 vEmissiveMapUv;';
  return {
    vertexShader: change(vertexShader, [
      ['varying vec3 vViewPosition;', 'varying vec3 mapPlace;'],
      gone('fog_pars_vertex'),
      gone('shadowmap_pars_vertex'),
      ['vViewPosition = - mvPosition.xyz;', whereItIs],
      gone('worldpos_vertex'),
      gone('shadowmap_vertex'),
      gone('fog_vertex'),
      ...(isLitAsPainted
        ? [
            chunk('uv_pars_vertex', [lights, '']),
            chunk('uv_vertex', [
              'vEmissiveMapUv = ( emissiveMapTransform * vec3( EMISSIVEMAP_UV, 1 ) ).xy;',
              '',
            ]),
          ]
        : []),
    ]),
    fragmentShader: `varying vec3 mapPlace;
      vec3 mapFace;
      vec3 vViewPosition;
      ${change(fragmentShader, [
        chunk('fog_pars_fragment', ['varying float vFogDepth;', 'float vFogDepth;']),
        chunk('lights_lambert_pars_fragment', ['varying vec3 vViewPosition;', '']),
        chunk('shadowmap_pars_fragment', [
          'varying vec4 vDirectionalShadowCoord[ NUM_DIR_LIGHT_SHADOWS ];',
          `uniform mat4 directionalShadowMatrix[ NUM_DIR_LIGHT_SHADOWS ];
          vec4 vDirectionalShadowCoord[ NUM_DIR_LIGHT_SHADOWS ];`,
        ]),
        ['#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>\n${theRest}`],
        ...(isLitAsPainted
          ? [chunk('uv_pars_fragment', [lights, '#define vEmissiveMapUv vMapUv'])]
          : []),
      ])}`,
  };
}

export function extendMaterial(
  material: MeshLambertMaterial,
  extensions: readonly Extension[],
): void {
  if (extensions.length === 0) return;
  material.customProgramCacheKey = () => join(extensions, 'name');
  material.onBeforeCompile = (shader) => {
    for (const { uniforms } of extensions) Object.assign(shader.uniforms, uniforms);
    const { vertexShader, fragmentShader } = lighten(
      shader,
      material.map !== null && material.emissiveMap !== null,
    );
    shader.vertexShader = `${join(extensions, 'shared')}
      ${join(extensions, 'vertexHead')}
      ${after(
        after(vertexShader, '#include <begin_vertex>', join(extensions, 'vertexBody')),
        '#include <project_vertex>',
        join(extensions, 'vertexEnd'),
      )}`;
    shader.fragmentShader = `${join(extensions, 'shared')}
      ${join(extensions, 'fragmentHead')}
      ${after(
        after(
          after(fragmentShader, '#include <color_fragment>', join(extensions, 'fragmentBody')),
          '#include <emissivemap_fragment>',
          join(extensions, 'fragmentGlow'),
        ),
        '#include <dithering_fragment>',
        join(extensions, 'fragmentEnd'),
      )}`;
  };
}
