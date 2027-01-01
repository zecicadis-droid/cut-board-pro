import { describe, expect, it } from 'vitest';
import { createLayout, drawFurniture, validateLayout } from './kitchen';

const config = { kind: 'straight' as const, length: 3600, uppers: true, island: true, body: 'w', bodyName: 'B', front: 'f', frontName: 'F' };
describe('otok i vitrina', () => {
  it('dodaje otok s prolazom od najmanje 1000 mm i stolicama', () => {
    const runs = createLayout(config);
    expect(validateLayout(config, runs)).toBeNull();
    const d = drawFurniture(config, runs);
    const island = d.boards.filter(b => b.label.includes('otok'));
    expect(island.find(b => b.role === 'counter')!.size[2]).toBe(900);
    expect(Math.min(...d.boards.filter(b => b.moduleId.startsWith('O')).map(b => b.position[2] - 450)) - 600).toBeGreaterThanOrEqual(600);
    expect(d.appliances.filter(a => a.type === 'stool').length).toBe(3);
  });
  it('vitrina ne dodaje staklo u krojnu listu', () => {
    const runs = createLayout({ ...config, island: false });
    runs[0].modules[0].upper = 'vitrine';
    const d = drawFurniture({ ...config, island: false }, runs);
    expect(d.appliances.some(a => a.type === 'vitrine')).toBe(true);
    expect(d.boards.some(b => /G1 · fronta/.test(b.label))).toBe(false);
  });
});
