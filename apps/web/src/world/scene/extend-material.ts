import type { IUniform, Material } from 'three';

/** A small addition to a material of Three.js: what it needs, and what it does to the colour. */
export interface Extension {
  readonly name: string;
  readonly uniforms?: Readonly<Record<string, IUniform>>;
  /** Declarations that both shaders share. */
  readonly shared?: string;
  readonly vertexHead?: string;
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

const join = (extensions: readonly Extension[], part: Exclude<keyof Extension, 'uniforms'>) =>
  extensions.map((extension) => extension[part] ?? '').join('\n');

const after = (shader: string, place: string, what: string) =>
  shader.replace(place, `${place}\n${what}`);

export function extendMaterial(material: Material, extensions: readonly Extension[]): void {
  if (extensions.length === 0) return;
  material.customProgramCacheKey = () => join(extensions, 'name');
  material.onBeforeCompile = (shader) => {
    for (const { uniforms } of extensions) Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = `${join(extensions, 'shared')}
      ${join(extensions, 'vertexHead')}
      ${after(
        after(shader.vertexShader, '#include <begin_vertex>', join(extensions, 'vertexBody')),
        '#include <project_vertex>',
        join(extensions, 'vertexEnd'),
      )}`;
    shader.fragmentShader = `${join(extensions, 'shared')}
      ${join(extensions, 'fragmentHead')}
      ${after(
        after(
          after(
            shader.fragmentShader,
            '#include <color_fragment>',
            join(extensions, 'fragmentBody'),
          ),
          '#include <emissivemap_fragment>',
          join(extensions, 'fragmentGlow'),
        ),
        '#include <dithering_fragment>',
        join(extensions, 'fragmentEnd'),
      )}`;
  };
}
