import { describe, expect, it } from 'vitest';
import { centerOffer, newCenter } from './centers';
import { calculateNesting } from './nesting';

const parts = [{ id: 'a', length: 1000, width: 500, quantity: 2, material: 'w', materialName: 'Bijela', panelRole: 'front', edgeBanding: { uSmjeruGoda: 2, kontraSmjeraGoda: 2 } }] as any;
const settings = { sheetLength: 2800, sheetWidth: 2070 } as any;
describe('rezni centri', () => {
  it('računa table, traku i uslugu, a bez cijene ne izmišlja', () => {
    const sheets = calculateNesting(parts, settings).sheets;
    const center = newCenter('Test');
    expect(centerOffer(parts, sheets, settings, center).total).toBe(0);
    center.boards.w = 10; center.edges['2'] = 1; center.edges.service = 2;
    const offer = centerOffer(parts, sheets, settings, center);
    expect(offer.total).toBeCloseTo(2.8 * 2.07 * 10 + 6 * 1 + 6 * 2, 2);
    expect(offer.missing).toBe(0);
  });
});
