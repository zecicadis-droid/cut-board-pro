import { describe, expect, it } from 'vitest';
import { createLayout, drawFurniture, fitRun } from './kitchen';

const config = { kind: 'l' as const, length: 3170, sideLength: 2430, uppers: true, upperSplit: true, ceilingHeight: 2600, body: 'w', bodyName: 'B', front: 'f', frontName: 'F' };
describe('bez praznina i ugao u dva reda', () => {
  it('svaki red je popunjen do zida', () => {
    for (const run of createLayout(config)) expect(run.modules.reduce((s, m) => s + m.width, 0)).toBeCloseTo(run.length);
    const run = createLayout(config)[0];
    const shorter = fitRun({ ...run, modules: run.modules.slice(1) });
    expect(shorter.modules.reduce((s, m) => s + m.width, 0)).toBeCloseTo(run.length);
  });
  it('slijepi ugao ima oba reda i pune dubine', () => {
    const boards = drawFurniture(config, createLayout(config)).boards;
    const depths = boards.filter(b => /gornji slijepi [ab] · bočna/.test(b.label)).map(b => b.size[2]);
    expect([...new Set(depths)].sort()).toEqual([320, 580]);
    expect(boards.every(b => b.size.every(v => v > 0))).toBe(true);
  });
});

describe('napa', () => {
  it('ostaje najmanje 650 mm iznad radne ploče i samo je jedna', () => {
    const runs = createLayout(config);
    runs[0].modules[0].upper = 'hood';
    const d = drawFurniture(config, runs);
    const hoods = d.appliances.filter(a => a.position[1] > 1200);
    expect(hoods).toHaveLength(1);
    const top = Math.max(...d.boards.filter(b => b.role === 'counter').map(b => b.position[1] + b.size[1] / 2));
    expect(hoods[0].position[1] - hoods[0].size[1] / 2 - top).toBeGreaterThanOrEqual(650);
  });
});
