import { describe, expect, it } from 'vitest';
import { calculateNesting } from './nesting';
import { cutSize } from './edge-banding';
import { createLayout, drawFurniture } from './kitchen';

const part = (length: number, width: number, quantity = 1, edge = 0) => ({ id: 'p', length, width, quantity, material: 'w', materialName: 'Bijela', panelRole: 'front', edgeBanding: { uSmjeruGoda: edge, kontraSmjeraGoda: edge } }) as any;
const settings = { sheetLength: 2800, sheetWidth: 2070 } as any;

describe('etapa 1', () => {
  it('uračunava kerf i obrez', () => {
    expect(calculateNesting([part(1400, 2040, 2)], settings).totalSheets).toBe(2);
    expect(calculateNesting([part(1383, 2040, 2)], settings).totalSheets).toBe(1);
    expect(calculateNesting([part(2771, 500)], settings).unplaced).toHaveLength(1);
  });
  it('oduzima kant od gotove mjere', () => {
    expect(cutSize(part(716, 596, 1, 2))).toEqual({ length: 712, width: 592 });
  });
  it('rerna ne ulazi u gornje letve', () => {
    const config = { length: 600, uppers: false, body: 'w', bodyName: 'B', front: 'f', frontName: 'F' };
    const runs = createLayout(config);
    runs[0].modules[0].style = 'oven';
    const d = drawFurniture(config, runs);
    const oven = d.appliances[0], rail = d.boards.find(b => b.label.includes('vezna letva'))!;
    expect(oven.position[1] + oven.size[1] / 2).toBeLessThanOrEqual(rail.position[1] - rail.size[1] / 2);
    expect(oven.size[1]).toBe(600);
  });
});

describe('nesting i kant', () => {
  it('slaže rezne mjere, osim ako kant oduzima rezni centar', () => {
    const banded = [part(716, 596, 1, 2)];
    const piece = calculateNesting(banded, settings).sheets[0].pieces[0].part;
    expect([piece.length, piece.width]).toEqual([712, 592]);
    const raw = calculateNesting(banded, { ...settings, deductEdge: false }).sheets[0].pieces[0].part;
    expect([raw.length, raw.width]).toEqual([716, 596]);
    expect(banded[0].length).toBe(716);
  });
});
