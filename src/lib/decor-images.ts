import { decorAppearance, textureUploadError } from './decor-appearance';
import type { MaterialOption } from './materials';

const previews = new Map<string, string>();
export function decorImage(material: Pick<MaterialOption, 'id' | 'name'>, resolution = 128) {
  const appearance = decorAppearance(material);
  const styles = getComputedStyle(document.documentElement);
  const color = styles.getPropertyValue(`--decor-${appearance.tone}`).trim();
  const key = `${material.id}:${color}:${resolution}`;
  const cached = previews.get(key);
  if (cached) return cached;
  const canvas = document.createElement('canvas'); canvas.width = canvas.height = resolution;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';
  ctx.fillStyle = color; ctx.fillRect(0, 0, resolution, resolution);
  const pixels = ctx.getImageData(0, 0, resolution, resolution);
  const seed = [...material.id].reduce((s, c) => s + c.charCodeAt(0), 0);
  for (let y = 0; y < resolution; y++) for (let x = 0; x < resolution; x++) {
    const u = x / resolution, v = y / resolution;
    const noise = Math.sin(x * 127.1 + y * 311.7 + seed) * 43758.5453;
    const n = noise - Math.floor(noise);
    // The grain always runs along image V (vertical); mesh UVs map V to panel length.
    const wave = Math.sin(u * 110 + Math.sin(v * Math.PI * 2) * 3 + seed) * 0.05 + Math.sin(u * 380 + Math.sin(v * Math.PI * 4) * 2) * 0.02;
    const factor = appearance.pattern === 'wood' ? 0.94 + wave + n * 0.05 : appearance.pattern === 'stone' ? 0.88 + n * 0.18 : 0.99 + n * 0.015;
    const i = (y * resolution + x) * 4;
    for (let c = 0; c < 3; c++) pixels.data[i + c] = Math.min(255, pixels.data[i + c] * factor);
  }
  ctx.putImageData(pixels, 0, 0);
  const image = canvas.toDataURL('image/png'); previews.set(key, image); return image;
}

export async function prepareTextureUpload(file: File): Promise<string> {
  const error = textureUploadError(file); if (error) throw new Error(error);
  const bitmap = await createImageBitmap(file);
  try {
    const scale = Math.min(1, 512 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(bitmap.width * scale)); canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const ctx = canvas.getContext('2d'); if (!ctx) throw new Error('Obrada slike nije dostupna.');
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/webp', 0.8);
  } finally { bitmap.close(); }
}