import { describe, expect, it } from 'vitest';
import { createLayout, drawFurniture, GOLA_GAP } from './kitchen';

const config = { length: 2400, uppers: true, body: 'w', bodyName: 'B', front: 'f', frontName: 'F' };
const lower = (handle: 'bar' | 'gola') => drawFurniture({ ...config, handle }, createLayout(config)).boards.filter(b => b.role === 'front' && b.label.includes('D1 · fronta'));
describe('gola', () => {
  it('skraćuje donje fronte u 3D prikazu i krojnoj listi', () => {
    const a = lower('bar')[0], b = lower('gola')[0];
    expect(a.size[1] - b.size[1]).toBe(GOLA_GAP);
    expect(Math.max(a.length, a.width) - Math.max(b.length, b.width)).toBe(GOLA_GAP);
  });
});
