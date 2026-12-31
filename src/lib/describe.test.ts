import { describe, expect, it } from 'vitest';
import { ergonomicRun, ergonomicWarnings, parseDescription } from './describe';
import { createLayout, drawFurniture } from './kitchen';

const config = { length: 3600, uppers: true, body: 'w', bodyName: 'B', front: 'f', frontName: 'F' };
describe('uradi sam', () => {
  it('čita opis', () => {
    expect(parseDescription('Želim L kuhinju 3,2 m i 240 cm, bijela')).toMatchObject({ kind: 'l', length: 3200, side: 2400, white: true });
  });
  it('slaže ergonomski raspored bez upozorenja', () => {
    const run = ergonomicRun(createLayout(config)[0]);
    expect(run.modules.reduce((s, m) => s + m.width, 0)).toBeLessThanOrEqual(3600);
    expect(ergonomicWarnings(run)).toEqual([]);
  });
  it('pravi dvodijelne gornje elemente', () => {
    const boards = drawFurniture({ ...config, upperSplit: true }, createLayout(config)).boards;
    const depths = new Set(boards.filter(b => /G\d+[ab] · bočna/.test(b.label)).map(b => b.size[2]));
    expect([...depths].sort()).toEqual([320, 580]);
  });
});

describe('aparati', () => {
  it('perilica nema korpus, napa je kraća i viša', async () => {
    const { withAppliances } = await import('./describe');
    const run = withAppliances(ergonomicRun(createLayout(config)[0]), parseDescription('perilica, napa i mikrovalna'));
    const boards = drawFurniture(config, [run]).boards;
    const dish = run.modules.find(m => m.style === 'dishwasher')!;
    expect(boards.filter(b => b.moduleId === dish.id && b.role === 'body' && b.position[1] < 900)).toHaveLength(0);
    expect(run.modules.some(m => m.upper === 'hood')).toBe(true);
    expect(run.modules.reduce((s, m) => s + m.width, 0)).toBeLessThanOrEqual(3600);
  });
});
