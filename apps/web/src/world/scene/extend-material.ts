import type { IUniform, Material } from 'three';

/** A small addition to a material of Three.js: what it needs, and what it does to the colour. */
export interface Extension {
  readonly name: string;
  readonly uniforms?: Readonly<Record<string, IUniform>>;
  /** Declarations that both shaders share. */
  readonly shared?: string;
  readonly vertexHead?: string;
  readonly vertexBody?: string;
  readonly fragmentHead?: string;
  /** It can change `diffuseColor`. */
  readonly fragmentBody: string;
}

const join = (extensions: readonly Extension[], part: Exclude<keyof Extension, 'uniforms'>) =>
  extensions.map((extension) => extension[part] ?? '').join('\n');

export function extendMaterial(material: Material, extensions: readonly Extension[]): void {
  if (extensions.length === 0) return;
  material.customProgramCacheKey = () => join(extensions, 'name');
  material.onBeforeCompile = (shader) => {
    for (const { uniforms } of extensions) Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = `${join(extensions, 'shared')}
      ${join(extensions, 'vertexHead')}
      ${shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>\n${join(extensions, 'vertexBody')}`,
      )}`;
    shader.fragmentShader = `${join(extensions, 'shared')}
      ${join(extensions, 'fragmentHead')}
      ${shader.fragmentShader.replace(
        '#include <color_fragment>',
        `#include <color_fragment>\n${join(extensions, 'fragmentBody')}`,
      )}`;
  };
}
