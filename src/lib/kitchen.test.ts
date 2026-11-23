import { describe, expect, it } from 'vitest';
import { planModules, generateBoards, boardsToParts, STANDARD_WIDTHS, type KitchenConfig } from './kitchen';

const config: KitchenConfig = { length: 3000, uppers: true, body: 'w980', bodyName: 'W980 – Platinasta bijela', front: 'w1000-matt', frontName: 'W1000 Matt – Bijela mat' };

describe('Kitchen fabrication', () => {
  it('fills 3000 mm with standard-width modules', () => {
    const modules = planModules(3000);
    expect(modules.reduce((s, m) => s + m.width, 0)).toBe(3000);
    expect(modules.map(m => m.width)).toEqual([600, 600, 600, 600, 600]);
    expect(modules.every(m => STANDARD_WIDTHS.includes(m.width))).toBe(true);
  });
  it('leaves only a 25 mm filler at 3025 mm', () => {
    const modules = planModules(3025);
    expect(3025 - modules.reduce((s, m) => s + m.width, 0)).toBe(25);
    const boards = generateBoards({ ...config, length: 3025 }, modules);
    expect(boards.find(b => b.label === 'Donja završna ispuna')?.width).toBe(25);
  });
  it('uses 564 mm between two 18 mm sides of a 600 mm cabinet', () => {
    const boards = generateBoards({ ...config, length: 600 }, [{ id: 'one', width: 600 }]);
    const bottom = boards.find(b => b.label === 'D1 · dno');
    expect(bottom?.length).toBe(564);
    expect(bottom?.size).toEqual([564, 18, 560]);
  });
  it('exports every drawn board, including back panels and worktop', () => {
    const boards = generateBoards(config, planModules(3000));
    const parts = boardsToParts(boards, config);
    expect(parts.reduce((s, p) => s + p.quantity, 0)).toBe(boards.length);
    expect(parts.some(p => p.material === 'kitchen-back')).toBe(true);
    expect(parts.some(p => p.material === 'kitchen-counter')).toBe(true);
    expect(parts.reduce((s, p) => s + p.length * p.width * p.quantity, 0)).toBe(boards.reduce((s, b) => s + b.length * b.width, 0));
  });
  it('removes upper units from the drawing and list together', () => {
    const boards = generateBoards({ ...config, uppers: false }, planModules(3000));
    expect(boards.some(b => b.label.startsWith('G'))).toBe(false);
  });
  it('rejects invalid lengths rather than drawing negative pieces', () => {
    for (const length of [0, -50, 200, 10001, NaN, 600.5]) expect(planModules(length)).toEqual([]);
  });
  it('keeps a 3-metre edge repeated six times at 18 metres', () => {
    const boards = Array.from({ length: 6 }, (_, index) => ({ id: String(index), label: 'Sokla', role: 'front' as const, length: 3000, width: 140, thickness: 18, size: [3000, 140, 18] as [number, number, number], position: [0, 0, 0] as [number, number, number], edge: { uSmjeruGoda: 1 as const, kontraSmjeraGoda: 0 as const } }));
    const parts = boardsToParts(boards, config);
    expect(parts[0].quantity * parts[0].length * parts[0].edgeBanding.uSmjeruGoda / 1000).toBe(18);
  });
});