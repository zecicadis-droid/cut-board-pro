import { useMemo } from 'react';
import { decorImage } from '@/lib/decor-images';
import type { MaterialOption } from '@/lib/materials';

export function DecorSwatch({ material, image }: { material: Pick<MaterialOption, 'id' | 'name'>; image?: string }) {
  const fallback = useMemo(() => decorImage(material), [material.id, material.name]);
  return <img src={image || fallback} alt={`Tekstura: ${material.name}`} className="w-12 h-12 shrink-0 object-cover rounded-md border border-border" loading="lazy" />;
}