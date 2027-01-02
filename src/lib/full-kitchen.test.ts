import { describe, expect, it } from 'vitest';
import { fullKitchen } from './full-kitchen';
import { createLayout, drawFurniture, validateLayout } from './kitchen';

const base = { uppers: true, body: 'w', bodyName: 'B', front: 'f', frontName: 'F', ceilingHeight: 2600 };
describe('kompletna kuhinja', () => {
  for (const config of [{ ...base, length: 4200 }, { ...base, kind: 'l' as const, length: 3600, sideLength: 3000 }]) {
    it(`${'kind' in config ? config.kind : 'ravna'}: ima sve uređaje i puni zidove`, () => {
      const runs = fullKitchen(createLayout(config), config);
      const styles = runs.flatMap(r => r.modules.map(m => m.style));
      for (const s of ['fridge', 'ovens', 'sink', 'dishwasher', 'hob', 'drawers']) expect(styles).toContain(s);
      for (const r of runs) expect(r.modules.reduce((a, m) => a + m.width, 0)).toBeCloseTo(r.length);
      expect(validateLayout(config, runs)).toBeNull();
      const d = drawFurniture(config, runs);
      expect(d.appliances.filter(a => a.type === 'oven')).toHaveLength(2);
    });
  }
  it('rerna i mikrovalna mogu u donje elemente', () => {
    const config = { ...base, length: 4800 };
    const runs = fullKitchen(createLayout(config), config, 'base');
    const styles = runs[0].modules.map(m => m.style);
    expect(styles).not.toContain('ovens'); expect(styles).toContain('oven'); expect(runs[0].modules.some(m => m.microwave)).toBe(true);
    expect(drawFurniture(config, runs).appliances.filter(a => a.type === 'oven')).toHaveLength(2);
  });
});
