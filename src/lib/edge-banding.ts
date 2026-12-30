import type { EdgePolicy, EdgeSide, EdgeThickness, Part } from '@/types';

export const EDGE_THICKNESSES: EdgeThickness[] = [0.4, 1, 2];
export const EDGE_SIDES: EdgeSide[] = ['D1', 'D2', 'Š1', 'Š2'];
export const DEFAULT_EDGE_POLICY: EdgePolicy = { frontThickness: 2, bodyThickness: 0.4 };
export const edgePriceKey = (decor: string, thickness: EdgeThickness) => `${decor}|${thickness}`;
export function panelRole(part: Part) {
  return part.panelRole ?? (/fronta|vrata|sokla|ispuna|maska ispod rerne/i.test(part.notes ?? '') ? 'front' : 'body');
}

// Legacy 1X/2X counts remain intact; explicit sides override only the selected edge.
export function resolveEdges(part: Part, policy: EdgePolicy = DEFAULT_EDGE_POLICY) {
  const band = part.edgeBanding;
  const thickness = panelRole(part) === 'front' ? policy.frontThickness : policy.bodyThickness;
  return EDGE_SIDES.flatMap((side, index) => {
    const override = band?.sides?.[side];
    if (override === null) return [];
    const count = index < 2 ? band?.uSmjeruGoda ?? 0 : band?.kontraSmjeraGoda ?? 0;
    if (!override && count <= index % 2) return [];
    return [{ side, thickness: override?.thickness ?? thickness, decor: override?.decor || part.materialName || part.material,
      length: part.edgeLengths?.[side] ?? (index < 2 ? part.length : part.width) }];
  });
}

export function kantText(part: Part, policy?: EdgePolicy) {
  const edges = resolveEdges(part, policy);
  if (!edges.length) return 'Bez kanta';
  const along = edges.filter(e => e.side.startsWith('D')).length;
  const across = edges.length - along;
  return [along ? `U smijeru goda: ${along}X` : '', across ? `Kontra smijera goda: ${across}X` : '', ...edges.map(e => `${e.side}: ${e.thickness} mm · ${e.decor}`)].filter(Boolean).join('\n');
}

export function summarizeEdges(parts: Part[], policy?: EdgePolicy, prices: Record<string, number> = {}, fallback = 0) {
  const groups = new Map<string, { decor: string; thickness: EdgeThickness; meters: number; pricePerMeter: number; total: number }>();
  for (const part of parts) for (const edge of resolveEdges(part, policy)) {
    const key = edgePriceKey(edge.decor, edge.thickness);
    const group = groups.get(key) ?? { decor: edge.decor, thickness: edge.thickness, meters: 0,
      pricePerMeter: prices[key] ?? prices[String(edge.thickness)] ?? fallback, total: 0 };
    group.meters += edge.length * part.quantity / 1000;
    group.total = group.meters * group.pricePerMeter;
    groups.set(key, group);
  }
  return [...groups.values()].sort((a, b) => a.decor.localeCompare(b.decor) || a.thickness - b.thickness);
}
// Rezna mjera = gotova mjera minus kant (bez dodatka za predglodanje).
export function cutSize(part: Part, policy?: EdgePolicy) {
  const edges = resolveEdges(part, policy);
  const sum = (prefix: string) => edges.filter(e => e.side.startsWith(prefix)).reduce((s, e) => s + e.thickness, 0);
  const round = (v: number) => Math.round(v * 10) / 10;
  return { length: round(part.length - sum('Š')), width: round(part.width - sum('D')) };
}
