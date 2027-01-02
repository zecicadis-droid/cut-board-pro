import type { Part, ProjectSettings } from '@/types';
import type { calculateNesting } from './nesting';
import { resolveEdges } from './edge-banding';

export interface Center { id: string; name: string; boards: Record<string, number | undefined>; edges: Record<string, number | undefined> }
export const newCenter = (name: string): Center => ({ id: name.toLowerCase().replace(/\W+/g, '-'), name, boards: {}, edges: {} });

// Ponuda centra: cijele table, kant traka po debljini i usluga kantiranja po metru.
export function centerOffer(parts: Part[], sheets: ReturnType<typeof calculateNesting>['sheets'], settings: ProjectSettings, center: Center) {
  const boards = [...new Set(sheets.map(s => s.pieces[0]?.part.material).filter(Boolean) as string[])].map(material => {
    const own = sheets.filter(s => s.pieces[0]?.part.material === material);
    const area = own.reduce((sum, s) => sum + (s.sheetLength * s.sheetWidth) / 1e6, 0);
    const unit = center.boards[material];
    return { material, name: own[0].pieces[0].part.materialName ?? material, sheets: own.length, area, total: unit === undefined ? null : area * unit };
  });
  const metres = new Map<number, number>();
  for (const part of parts) for (const edge of resolveEdges(part, settings.edgePolicy)) {
    const length = (edge.side.startsWith('D') ? part.length : part.width) * part.quantity / 1000;
    metres.set(edge.thickness, (metres.get(edge.thickness) ?? 0) + length);
  }
  const all = [...metres.values()].reduce((a, b) => a + b, 0);
  const row = (key: string, label: string, m: number) => ({ key, label, metres: m, total: center.edges[key] === undefined ? null : m * center.edges[key]! });
  const edges = all ? [...[...metres].map(([t, m]) => row(String(t), `Kant traka ${t} mm`, m)), row('service', 'Usluga kantiranja', all)] : [];
  const lines = [...boards, ...edges];
  return { boards, edges, total: lines.reduce((s, l) => s + (l.total ?? 0), 0), missing: lines.filter(l => l.total === null).length };
}
