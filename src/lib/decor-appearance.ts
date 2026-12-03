import type { MaterialOption } from './materials';
import type { KitchenBoard } from './kitchen';

// These are illustrative finishes, never manufacturer samples or colour certifications.
export function decorAppearance(material: Pick<MaterialOption, 'id' | 'name'>) {
  const text = `${material.id} ${material.name}`.toLowerCase();
  const pattern = /^h\d/.test(material.id) || /hrast|orah|bukva|bor |breza|javor|trešnja|hikorija|fleetwood/.test(text) ? 'wood' : /beton|kamen|terrazzo/.test(text) ? 'stone' : 'solid';
  const tone = /bordo/.test(text) ? 'burgundy' : /indigo/.test(text) ? 'indigo' : /plava/.test(text) ? 'blue' : /crna|karbons|tamni|duhan|tabak|lava/.test(text) ? 'black' : /grafit|antracit/.test(text) ? 'graphite' : /siva|sivi|beton|kamen/.test(text) ? 'grey' : /bež|krem|taupe|pebble/.test(text) ? 'beige' : pattern === 'wood' && !/bijel|svijetli|breza|javor/.test(text) ? 'oak' : /w980/.test(text) ? 'platinum' : /w960/.test(text) ? 'classic' : /w1100/.test(text) ? 'alpine' : /w1200/.test(text) ? 'porcelain' : 'white';
  return { pattern, tone, roughness: /hg|visoki sjaj/.test(text) ? 0.16 : /matt|mat/.test(text) ? 0.82 : pattern === 'stone' ? 0.6 : 0.55, clearcoat: /hg|visoki sjaj/.test(text) ? 1 : 0.12 };
}

export function textureResolution(mobile: boolean) { return mobile ? 128 : 512; }

// Grain follows the cut-list length, in the panel's local coordinates, before run rotation.
export function panelGrainAxis(board: Pick<KitchenBoard, 'size' | 'length' | 'thickness'>): 0 | 1 | 2 {
  const axis = board.size.findIndex(v => Math.abs(v - board.length) < 0.01 && Math.abs(v - board.thickness) > 0.01);
  return axis === 1 ? 1 : axis === 2 ? 2 : 0;
}

export const TEXTURE_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
export function textureUploadError(file: { type: string; size: number }) {
  if (!TEXTURE_IMAGE_TYPES.includes(file.type)) return 'Odaberite PNG, JPG ili WebP sliku.';
  if (file.size > 10 * 1024 * 1024) return 'Slika je prevelika. Najviše 10 MB.';
  return '';
}