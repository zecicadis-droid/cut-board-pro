import { describe, expect, it } from 'vitest';
import { boardsToParts, createLayout, drawFurniture, validateLayout, type KitchenConfig } from './kitchen';
import { createManualElement, createManualPlan, manualPlanToBoards, snapManualPosition, validateManualPlan, type ManualPlan } from './manual-drawing';
import { estimateHardware, estimateManualHardware } from './hardware';
import { summarizeEdges } from './edge-banding';
import { calculateNesting } from './nesting';

const base: KitchenConfig = { length: 2400, height: 2400, minHeight: 900, depth: 600, sections: 4, uppers: false, body: 'w980', bodyName: 'W980 – Platinasta bijela', front: 'w1000-matt', frontName: 'W1000 Matt – Bijela mat', kind: 'understairs' };
const settings = { sheetLength: 2800, sheetWidth: 2070, defaultMaterial: 'w980' };

describe('Faza 3 · ormar ispod stepeništa', () => {
  it('računa četiri sekcije i trapezna leđa s padom 375 mm i upisanim uglom', () => {
    const runs = createLayout(base), boards = drawFurniture(base, runs).boards;
    expect(runs[0].modules.map(module => module.width)).toEqual([600, 600, 600, 600]);
    const back = boards.find(board => board.label.includes('S1') && board.role === 'back');
    expect(back?.slope).toMatchObject({ leftHeight: 2400, rightHeight: 2025 });
    expect(back?.slope?.angle).toBeCloseTo(Math.atan(375 / 600) * 180 / Math.PI);
    expect(back?.label).toContain('kosi rez 32.0°');
    expect(back?.size).toEqual([600, 2400, 3]);
  });
  it('kosi frontu izvozi s pravougaonim obrubom i stvarnom kosom ivicom', () => {
    const parts = boardsToParts(drawFurniture(base, createLayout(base)).boards, base);
    const front = parts.find(part => part.notes?.includes('S1 · fronta'));
    expect(front?.length).toBe(2394.75);
    expect(front?.width).toBe(596);
    expect(front?.edgeLengths?.Š2).toBeCloseTo(Math.hypot(596, 372.5));
    expect(front?.notes).toContain('kosi rez');
    const meters = summarizeEdges([front!]).reduce((sum, item) => sum + item.meters, 0);
    expect(meters).toBeCloseTo((2394.75 + 2022.25 + 596 + Math.hypot(596, 372.5)) / 1000);
  });
  it('podržava vrata, ladice i otvorene police uz postojeći nesting i okove', () => {
    const runs = createLayout(base);
    runs[0].modules[0].style = 'doors'; runs[0].modules[1].style = 'drawers'; runs[0].modules[2].style = 'open'; runs[0].modules[3].style = 'doors';
    expect(validateLayout(base, runs)).toBeNull();
    const boards = drawFurniture(base, runs).boards, parts = boardsToParts(boards, base);
    expect(parts.reduce((sum, part) => sum + part.quantity, 0)).toBe(boards.length);
    expect(calculateNesting(parts, settings).unplaced).toHaveLength(0);
    expect(estimateHardware(base, runs).find(cost => cost.id === 'auto-hardware-runners')?.quantity).toBe(3);
    expect(boards.some(board => board.label.includes('kosa gornja fronta') && board.slope)).toBe(true);
  });
  it('odbacuje najmanju visinu veću od najveće i nepodržani tip sekcije', () => {
    expect(validateLayout({ ...base, minHeight: 2500 }, createLayout(base))).toContain('Najmanja visina');
    const runs = createLayout(base); runs[0].modules[0].style = 'sink';
    expect(validateLayout(base, runs)).toContain('vrata, ladice ili otvorene police');
  });
});

describe('Faza 3 · ormar do plafona', () => {
  it('pravi tačno šest vrata i nezavisan unutrašnji raspored po odjeljku', () => {
    const config: KitchenConfig = { ...base, kind: 'ceiling', height: 2600, doorCount: 6, shelves: 3 };
    const runs = createLayout(config);
    expect(runs[0].modules).toHaveLength(6);
    runs[0].modules[0].interior = 'shelves'; runs[0].modules[1].interior = 'hanging'; runs[0].modules[2].interior = 'drawers';
    const boards = drawFurniture(config, runs).boards;
    expect(boards.filter(board => board.hinge)).toHaveLength(6);
    expect(boards.every(board => board.position[1] + board.size[1] / 2 <= 2600)).toBe(true);
    const costs = estimateHardware(config, runs);
    expect(costs.find(cost => cost.id === 'auto-hardware-rods')?.quantity).toBe(1);
    expect(costs.find(cost => cost.id === 'auto-hardware-runners')?.quantity).toBe(3);
    expect(boardsToParts(boards, config).reduce((sum, part) => sum + part.quantity, 0)).toBe(boards.length);
  });
});

describe('Faza 4 · ručni 2D nacrt', () => {
  it('hvata povučeni element na mrežu i susjednu ivicu', () => {
    const plan = createManualPlan();
    const cabinet = plan.elements[0];
    expect(snapManualPosition(plan, cabinet, 117, 203)).toEqual({ x: 120, y: 200 });
    const shelf = createManualElement('shelf', plan, cabinet); plan.elements.push(shelf);
    expect(snapManualPosition(plan, shelf, 37, 497)).toEqual({ x: 36, y: 500 });
  });
  it('prijavljuje prekoračenje prostora i stvarno preklapanje, ali ne policu unutar korpusa', () => {
    const plan = createManualPlan(), cabinet = plan.elements[0];
    const shelf = createManualElement('shelf', plan, cabinet); plan.elements.push(shelf);
    expect(validateManualPlan(plan)[shelf.id]).toBeUndefined();
    shelf.x = plan.width - shelf.width + 5;
    expect(validateManualPlan(plan)[shelf.id]).toContain('Element prelaze zadate dimenzije prostora.');
    const second = createManualElement('cabinet', plan); second.x = 100; plan.elements.push(second);
    expect(validateManualPlan(plan)[cabinet.id]?.some(message => message.includes('Preklapa'))).toBe(true);
  });
  it('pretvara isti nacrt u dimenzionisane panele i automatske okove', () => {
    const plan: ManualPlan = createManualPlan(), cabinet = plan.elements[0];
    plan.elements.push(createManualElement('shelf', plan, cabinet), createManualElement('door', plan, cabinet), createManualElement('drawer', plan, cabinet));
    const boards = manualPlanToBoards(plan);
    expect(boards.filter(board => board.label.includes('Korpus 1'))).toHaveLength(5);
    expect(boards.filter(board => board.hinge)).toHaveLength(1);
    expect(boards.filter(board => board.role === 'front' && board.motion === 'drawer')).toHaveLength(1);
    const parts = boardsToParts(boards, { ...base, kind: 'wardrobe', length: plan.width, height: plan.height });
    expect(parts.reduce((sum, part) => sum + part.quantity, 0)).toBe(boards.length);
    expect(estimateManualHardware(boards).find(cost => cost.id === 'auto-hardware-runners')?.quantity).toBe(1);
  });
});
