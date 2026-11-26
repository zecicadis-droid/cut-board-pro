import { describe, expect, it } from 'vitest';
import { planModules, generateBoards, boardsToParts, boardBounds, createLayout, drawFurniture, validateLayout, STANDARD_WIDTHS, type FurnitureKind, type KitchenConfig, type ModuleStyle } from './kitchen';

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

describe('Furniture shapes and doors', () => {
  it.each(['l', 'u', 'parallel'] as FurnitureKind[])('%s kitchen has distinct rotated runs with matching exported panels', kind => {
    const next = { ...config, kind, sideLength: 2400 };
    const boards = generateBoards(next, planModules(3000));
    expect(boards.some(b => b.label.startsWith('B ·'))).toBe(true);
    expect(boards.some(b => b.rotation !== 0)).toBe(true);
    expect(boardsToParts(boards, next).reduce((sum, part) => sum + part.quantity, 0)).toBe(boards.length);
    expect(new Set(boards.map(b => b.id)).size).toBe(boards.length);
  });
  it('starts an L return after the accessible 960 mm corner zone', () => {
    const boards = generateBoards({ ...config, kind: 'l', sideLength: 2400 }, []);
    const side = boards.find(b => b.label === 'B · D1 · bočna stranica');
    expect(side?.position[2]).toBe(969);
    expect(side?.rotation).toBe(-Math.PI / 2);
    expect(boards.filter(b => b.label.startsWith('C ·'))).toHaveLength(0);
  });
  it('adds both returns to a U kitchen', () => {
    const boards = generateBoards({ ...config, kind: 'u', sideLength: 2400 }, []);
    expect(boards.find(b => b.label === 'C · D1 · bočna stranica')?.position[2]).toBe(2391);
    expect(boards.find(b => b.label === 'C · D1 · bočna stranica')?.rotation).toBe(Math.PI / 2);
  });
  it('leaves a 1200 mm passage between parallel worktop envelopes', () => {
    const boards = generateBoards({ ...config, kind: 'parallel', sideLength: 2400, aisle: 1200 }, []);
    const a = boardBounds(boards.filter(b => b.role === 'counter' && b.label.startsWith('A ·')));
    const b = boardBounds(boards.filter(b => b.role === 'counter' && b.label.startsWith('B ·')));
    const aFront = a.center[2] + a.size[2] / 2;
    const bFront = b.center[2] - b.size[2] / 2;
    expect((bFront - aFront) * 1000).toBeCloseTo(1200);
  });
  it.each(['closet', 'wardrobe', 'sideboard'] as FurnitureKind[])('builds a %s with actual 1200 × 2100 × 600 mm carcass dimensions', kind => {
    const next = { ...config, kind, length: 1200, height: 2100, depth: 600, shelves: 3 };
    const boards = generateBoards(next, []);
    const sides = boards.filter(b => b.label.includes('bočna stranica'));
    expect(sides).toHaveLength(4);
    expect(sides[0].size).toEqual([18, 2100, 600]);
    expect(boards.find(b => b.label.includes('dno'))?.size).toEqual([564, 18, 600]);
    expect(boards.filter(b => b.label.includes('polica'))).toHaveLength(6);
    expect(boards.some(b => b.role === 'counter')).toBe(false);
    expect(boardsToParts(boards, next).reduce((sum, p) => sum + p.quantity, 0)).toBe(boards.length);
  });
  it('assigns door hinges without assigning them to plinths or fillers', () => {
    const boards = generateBoards({ ...config, length: 3025 }, planModules(3025));
    expect(boards.filter(b => b.hinge)).toHaveLength(10);
    expect(boards.filter(b => b.label.includes('Sokla') || b.label.includes('ispuna')).every(b => !b.hinge)).toBe(true);
  });
  it('supports zero shelves in a wardrobe', () => {
    const boards = generateBoards({ ...config, kind: 'wardrobe', shelves: 0 }, []);
    expect(boards.filter(b => b.label === 'Polica')).toHaveLength(0);
    expect(boards.filter(b => b.hinge).length).toBe(5);
  });
  it('applies custom kitchen height and depth to the panels and worktop', () => {
    const boards = generateBoards({ ...config, height: 800, depth: 650 }, planModules(3000));
    expect(boards.find(b => b.label === 'D1 · bočna stranica')?.size).toEqual([18, 800, 650]);
    expect(boards.find(b => b.role === 'counter')?.width).toBe(690);
    expect(boards.find(b => b.role === 'counter')?.position[1]).toBe(969);
  });
});

describe('Editable fabrication layouts', () => {
  it('moves a selected oven from the second to the first position', () => {
    const runs = createLayout(config);
    runs[0].modules[1].style = 'oven';
    expect(drawFurniture(config,runs).appliances[0].position[0]).toBe(900);
    [runs[0].modules[0],runs[0].modules[1]] = [runs[0].modules[1],runs[0].modules[0]];
    expect(drawFurniture(config,runs).appliances[0].position[0]).toBe(300);
  });
  it.each(['sink','oven','hob','fridge'] as ModuleStyle[])('places a %s without exporting appliance geometry', style => {
    const runs=createLayout(config); runs[0].modules[0].style=style;
    const drawing=drawFurniture(config,runs);
    expect(drawing.appliances).toHaveLength(1);
    expect(drawing.appliances[0].type).toBe(style);
    expect(boardsToParts(drawing.boards,config).reduce((s,p)=>s+p.quantity,0)).toBe(drawing.boards.length);
    if (style==='sink'||style==='oven'||style==='fridge') expect(drawing.boards.filter(b=>b.moduleId===runs[0].modules[0].id && b.label.includes('D1 · polica'))).toHaveLength(0);
  });
  it('generates three complete drawer boxes and no fixed shelves in that unit', () => {
    const runs=createLayout(config); runs[0].modules[0].style='drawers';
    const boards=drawFurniture(config,runs).boards.filter(b=>b.moduleId===runs[0].modules[0].id && b.motion);
    expect(boards.filter(b=>b.role==='front')).toHaveLength(3);
    expect(boards).toHaveLength(18);
    expect(new Set(boards.map(b=>b.motionGroup)).size).toBe(3);
    expect(boards.filter(b=>b.motionGroup===boards[0].motionGroup)).toHaveLength(6);
  });
  it('uses two staggered 315 mm sliding panels in a 600 mm cabinet', () => {
    const runs=createLayout(config); runs[0].modules[0].style='sliding';
    const boards=drawFurniture(config,runs).boards.filter(b=>b.motion==='sliding');
    expect(boards).toHaveLength(2); expect(boards.map(b=>b.width)).toEqual([315,315]);
    expect(boards[1].position[2]-boards[0].position[2]).toBe(22);
    expect(boards.map(b=>b.motionSign)).toEqual([1,0]);
  });
  it('omits selected upper cabinets but keeps other uppers', () => {
    const runs=createLayout(config); runs[0].modules[0].upper='none';
    const boards=drawFurniture(config,runs).boards;
    expect(boards.some(b=>b.label.startsWith('A · G1'))).toBe(false);
    expect(boards.some(b=>b.label.startsWith('A · G2'))).toBe(true);
  });
  it('adds an accessible L corner and connects both upper arms with corner shelves', () => {
    const next={...config,kind:'l' as const,sideLength:2400};
    const runs=createLayout(next), boards=drawFurniture(next,runs).boards;
    expect(runs[0].length).toBe(2040); expect(runs[1].position[1]).toBe(960);
    expect(boards.filter(b=>b.label.includes('Gornji ugaoni')&&b.hinge)).toHaveLength(2);
    expect(boards.filter(b=>b.label.includes('Donji ugaoni')&&b.hinge)).toHaveLength(2);
    expect(boards.filter(b=>b.label.includes('Gornji ugaoni · L polica'))).toHaveLength(6);
    expect(boards.filter(b=>b.role==='back' && b.label.includes('Ugao')).every(b=>b.thickness===3 && b.length===720)).toBe(true);
  });
  it('adds two accessible corners to the U kitchen without overlapping central units', () => {
    const next={...config,kind:'u' as const,sideLength:2400},runs=createLayout(next);
    expect(runs[0].position[0]).toBe(960); expect(runs[0].length).toBe(1080);
    const boards=drawFurniture(next,runs).boards;
    expect(boards.filter(b=>b.label.includes('Donji ugaoni')&&b.hinge)).toHaveLength(4);
    expect(boards.every(b=>b.size.every(v=>v>0))).toBe(true);
  });
  it('rejects oversize layouts and unsuitable appliance widths', () => {
    const runs=createLayout(config); runs[0].modules[0].width=1000;
    expect(validateLayout(config,runs)).toContain('prelaze');
    runs[0].modules[0].width=300; runs[0].modules[0].style='oven';
    expect(validateLayout(config,runs)).toContain('600');
  });
});