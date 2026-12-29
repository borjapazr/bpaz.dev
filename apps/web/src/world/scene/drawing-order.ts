import type { Material, WebGLRenderer } from 'three';
import type { RenderItem } from 'three/src/renderers/webgl/WebGLRenderLists.js';

const has = <Key extends string>(what: unknown, key: Key): what is Record<Key, unknown> =>
  typeof what === 'object' && what !== null && key in what;

/** The program that a material is drawn with. It has none until it is drawn for the first time. */
function programOf(renderer: WebGLRenderer, material: Material): number | null {
  const own = renderer.properties.get(material);
  if (!has(own, 'currentProgram') || !has(own.currentProgram, 'id')) return null;
  const { id } = own.currentProgram;
  return typeof id === 'number' ? id : null;
}

/**
 * In which order what is not transparent is drawn. Three.js puts together what has the same material, and here there
 * are six hundred of them with some forty programs: from one to the next the card changed its program almost each time,
 * and the sun, the fog and the camera had to be said again. First by program, and then as always.
 */
export function drawByProgram(renderer: WebGLRenderer): void {
  const programs = new Map<number, number>();
  const orderOf = (material: Material): number => {
    const known = programs.get(material.id);
    if (known !== undefined) return known;
    const program = programOf(renderer, material);
    if (program !== null) programs.set(material.id, program);
    return program ?? -1;
  };
  renderer.setOpaqueSort(
    (one: RenderItem, other: RenderItem) =>
      one.groupOrder - other.groupOrder ||
      one.renderOrder - other.renderOrder ||
      orderOf(one.material) - orderOf(other.material) ||
      one.material.id - other.material.id ||
      one.materialVariant - other.materialVariant ||
      one.z - other.z ||
      one.id - other.id,
  );
}
