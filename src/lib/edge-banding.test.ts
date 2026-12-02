import { describe, expect, it } from 'vitest';
import { resolveEdges, summarizeEdges } from './edge-banding';
import { calculateProjectPrice } from './price-calculator';
import { boardsToParts, createLayout, drawFurniture } from './kitchen';
import type { Part } from '@/types';

const part: Part = { id: 'p', length: 3000, width: 400, quantity: 6, material: 'w980', materialName: 'W980', edgeBanding: { uSmjeruGoda: 1, kontraSmjeraGoda: 0 } };
describe('Kant traka', () => {
  it('assigns 2 mm to fronts by default', () => expect(resolveEdges({ ...part, panelRole: 'front' })[0].thickness).toBe(2));
  it('assigns 0.4 mm to body panels by default', () => expect(resolveEdges({ ...part, panelRole: 'body' })[0].thickness).toBe(0.4));
  it('allows project policy to use 1 mm on fronts', () => expect(resolveEdges({ ...part, panelRole: 'front' }, { frontThickness: 1, bodyThickness: 0.4 })[0].thickness).toBe(1));
  it('matches band decor to board decor', () => expect(resolveEdges(part)[0].decor).toBe('W980'));
  it('recognizes saved fronts without rewriting legacy quantities', () => expect(resolveEdges({ ...part, notes: 'A · D1 · fronta' })[0].thickness).toBe(2));
  it('counts six 3 metre edges as 18 metres', () => expect(summarizeEdges([part])[0].meters).toBe(18));
  it('groups thicknesses and decors separately', () => expect(summarizeEdges([part, { ...part, panelRole: 'front' }, { ...part, materialName: 'U999' }])).toHaveLength(3));
  it('supports Š2 alone without accidentally enabling Š1', () => expect(resolveEdges({ ...part, edgeBanding: { uSmjeruGoda: 0, kontraSmjeraGoda: 1, sides: { 'Š1': null, 'Š2': { thickness: 1 } } } }).map(e => e.side)).toEqual(['Š2']));
  it('uses manually entered thickness and decor prices in the invoice', () => {
    const calc = calculateProjectPrice([part, { ...part, panelRole: 'front' }], { sheetLength: 2800, sheetWidth: 2070, defaultMaterial: 'w980' }, {}, 0, 'sheet', { '0.4': 1, 'W980|2': 3 });
    expect(calc.edgeBandingPrice).toBe(72);
  });
  it('retains the old manual price when no new prices are entered', () => expect(summarizeEdges([part], undefined, {}, 2)[0].total).toBe(36));
  it('does not merge body and front panels using the same decor', () => {
    const config = { length: 600, uppers: false, body: 'w980', bodyName: 'W980', front: 'w980', frontName: 'W980' };
    const parts = boardsToParts(drawFurniture(config, createLayout(config)).boards, config);
    expect(parts.some(p => p.panelRole === 'front')).toBe(true);
    expect(parts.some(p => p.panelRole === 'body')).toBe(true);
  });
});