import { describe, expect, it } from 'vitest';
import { boardBounds, createLayout, drawFurniture, validateLayout, type KitchenBoard } from './kitchen';

const config = { kind: 'l' as const, length: 3000, sideLength: 2400, uppers: true, body: 'w', bodyName: 'B', front: 'f', frontName: 'F' };
const box = (b: KitchenBoard) => { const r = boardBounds([b]); return r.center.map((c, i) => [c * 1000 - r.size[i] * 500, c * 1000 + r.size[i] * 500]); };
const overlaps = (boards: KitchenBoard[]) => boards.flatMap((a, i) => boards.slice(i + 1).filter(b => a.moduleId !== b.moduleId && box(a).every((r, k) => Math.min(r[1], box(b)[k][1]) - Math.max(r[0], box(b)[k][0]) > 0.5)).map(b => `${a.label} x ${b.label}`));

describe('ugao', () => {
  for (const kind of ['l', 'u'] as const) it(`${kind}: ploče pune dužine, čeoni spoj, bez preklapanja`, () => {
    const c = { ...config, kind, length: kind === 'u' ? 3600 : 3000 };
    const runs = createLayout(c);
    expect(validateLayout(c, runs)).toBeNull();
    const boards = drawFurniture(c, runs).boards;
    const tops = boards.filter(b => b.role === 'counter').map(b => b.length).sort((a, b) => b - a);
    expect(tops).toEqual(kind === 'l' ? [3000, 1800] : [3600, 1800, 1800]);
    expect(boards.find(b => b.label.includes('blenda A'))!.width).toBe(70);
    expect(boards.find(b => b.label.includes('blenda B'))!.width).toBe(52);
    expect(boards.filter(b => b.label.includes('slijepi · sokla'))).toHaveLength(kind === 'l' ? 2 : 4);
    expect(overlaps(boards)).toEqual([]);
  });
});
