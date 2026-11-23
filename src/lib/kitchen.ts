import type { Part, Project } from '@/types';

// All fabrication dimensions are in mm. Panel sizes are shared with the drawing.
export const STANDARD_WIDTHS = [300, 400, 450, 500, 600, 800, 900, 1000];
export const KITCHEN = { panel: 18, back: 3, baseHeight: 720, baseDepth: 560, legs: 150,
  upperHeight: 720, upperDepth: 320, upperBottom: 1450, counter: 38, gap: 2 };
export type BoardRole = 'body' | 'front' | 'back' | 'counter';
export interface KitchenModule { id: string; width: number }
export interface KitchenConfig { length: number; uppers: boolean; body: string; bodyName: string; front: string; frontName: string }
export interface KitchenBoard {
  id: string; label: string; role: BoardRole; length: number; width: number; thickness: number;
  size: [number, number, number]; position: [number, number, number];
  edge: { uSmjeruGoda: 0 | 1 | 2; kontraSmjeraGoda: 0 | 1 | 2 };
}

// Maximize standard-module coverage, then prefer a small number of near-600mm units.
export function planModules(length: number): KitchenModule[] {
  if (!Number.isInteger(length) || length < 300 || length > 10000) return [];
  const units = Math.floor(length / 50);
  const best: (number[] | undefined)[] = Array(units + 1);
  best[0] = [];
  const score = (widths: number[]) => widths.reduce((s, w) => s + 0.2 + ((w - 600) / 300) ** 2, 0);
  for (let i = 1; i <= units; i++) {
    for (const width of STANDARD_WIDTHS) {
      const previous = best[i - width / 50];
      if (!previous) continue;
      const candidate = [...previous, width];
      const current = best[i];
      if (!current || score(candidate) < score(current)) best[i] = candidate;
    }
  }
  for (let i = units; i >= 0; i--) {
    const widths = best[i];
    if (widths?.length) return widths.sort((a, b) => b - a).map((width, index) => ({ id: `module-${index}`, width }));
  }
  return [];
}

export function generateBoards(config: KitchenConfig, modules: KitchenModule[]): KitchenBoard[] {
  const boards: KitchenBoard[] = [];
  const t = KITCHEN.panel;
  const add = (label: string, role: BoardRole, length: number, width: number, thickness: number,
    size: KitchenBoard['size'], position: KitchenBoard['position'], edge: KitchenBoard['edge'] = { uSmjeruGoda: 0, kontraSmjeraGoda: 0 }) => {
    boards.push({ id: `board-${boards.length}`, label, role, length, width, thickness, size, position, edge });
  };
  let offset = 0;
  modules.forEach((module, index) => {
    const w = module.width;
    const build = (upper: boolean) => {
      const h = upper ? KITCHEN.upperHeight : KITCHEN.baseHeight;
      const d = upper ? KITCHEN.upperDepth : KITCHEN.baseDepth;
      const y = upper ? KITCHEN.upperBottom : KITCHEN.legs;
      const name = `${upper ? 'G' : 'D'}${index + 1}`;
      for (const x of [offset + t / 2, offset + w - t / 2]) {
        add(`${name} · bočna stranica`, 'body', h, d, t, [t, h, d], [x, y + h / 2, d / 2], { uSmjeruGoda: 1, kontraSmjeraGoda: 0 });
      }
      add(`${name} · dno`, 'body', w - 2 * t, d, t, [w - 2 * t, t, d], [offset + w / 2, y + t / 2, d / 2], { uSmjeruGoda: 1, kontraSmjeraGoda: 0 });
      if (upper) {
        add(`${name} · strop`, 'body', w - 2 * t, d, t, [w - 2 * t, t, d], [offset + w / 2, y + h - t / 2, d / 2], { uSmjeruGoda: 1, kontraSmjeraGoda: 0 });
      } else {
        for (const z of [50, d - 50]) add(`${name} · vezna letva`, 'body', w - 2 * t, 100, t, [w - 2 * t, t, 100], [offset + w / 2, y + h - t / 2, z]);
      }
      add(`${name} · polica`, 'body', w - 2 * t, d - 20, t, [w - 2 * t, t, d - 20], [offset + w / 2, y + h / 2, d / 2], { uSmjeruGoda: 1, kontraSmjeraGoda: 0 });
      add(`${name} · leđa HDF 3 mm`, 'back', h, w, KITCHEN.back, [w, h, KITCHEN.back], [offset + w / 2, y + h / 2, -KITCHEN.back / 2]);
      const doors = w > 600 ? 2 : 1;
      const doorWidth = (w - (doors + 1) * KITCHEN.gap) / doors;
      for (let i = 0; i < doors; i++) {
        add(`${name} · fronta`, 'front', h - 4, doorWidth, t, [doorWidth, h - 4, t],
          [offset + KITCHEN.gap + doorWidth / 2 + i * (doorWidth + KITCHEN.gap), y + h / 2, d + t / 2], { uSmjeruGoda: 2, kontraSmjeraGoda: 2 });
      }
    };
    build(false);
    if (config.uppers) build(true);
    offset += w;
  });
  if (!modules.length) return [];
  // Split long worktops/plinths into stock-compatible lengths; joints need workshop review.
  for (let start = 0; start < config.length; start += 2800) {
    const length = Math.min(2800, config.length - start);
    add('Radna ploča 38 mm · spoj po potrebi', 'counter', length, 600, KITCHEN.counter,
      [length, KITCHEN.counter, 600], [start + length / 2, KITCHEN.legs + KITCHEN.baseHeight + KITCHEN.counter / 2, 290]);
    add('Sokla', 'front', length, KITCHEN.legs - 10, t, [length, KITCHEN.legs - 10, t], [start + length / 2, (KITCHEN.legs - 10) / 2, 500], { uSmjeruGoda: 2, kontraSmjeraGoda: 0 });
  }
  const filler = config.length - offset;
  if (filler > 0) {
    add('Donja završna ispuna', 'front', KITCHEN.baseHeight, filler, t, [filler, KITCHEN.baseHeight, t], [offset + filler / 2, KITCHEN.legs + KITCHEN.baseHeight / 2, KITCHEN.baseDepth + t / 2], { uSmjeruGoda: 2, kontraSmjeraGoda: 2 });
    if (config.uppers) add('Gornja završna ispuna', 'front', KITCHEN.upperHeight, filler, t, [filler, KITCHEN.upperHeight, t], [offset + filler / 2, KITCHEN.upperBottom + KITCHEN.upperHeight / 2, KITCHEN.upperDepth + t / 2], { uSmjeruGoda: 2, kontraSmjeraGoda: 2 });
  }
  return boards;
}

export function boardsToParts(boards: KitchenBoard[], config: KitchenConfig): Part[] {
  const grouped = new Map<string, Part>();
  for (const board of boards) {
    const material = board.role === 'body' ? config.body : board.role === 'front' ? config.front : `kitchen-${board.role}`;
    const materialName = board.role === 'body' ? config.bodyName : board.role === 'front' ? config.frontName : board.role === 'back' ? 'HDF leđa · 3 mm' : 'Radna ploča · 38 mm';
    const key = `${material}:${board.thickness}:${board.length}:${board.width}:${board.edge.uSmjeruGoda}:${board.edge.kontraSmjeraGoda}`;
    const existing = grouped.get(key);
    if (existing) {
      existing.quantity++;
      if (!existing.notes?.includes(board.label)) existing.notes += `; ${board.label}`;
    } else grouped.set(key, { id: board.id, length: board.length, width: board.width, quantity: 1,
      material, materialName, edgeBanding: { ...board.edge }, notes: board.label });
  }
  return [...grouped.values()];
}

export function kitchenProject(config: KitchenConfig, parts: Part[]): Omit<Project, 'id' | 'createdAt' | 'updatedAt' | 'isFavorite'> {
  return { name: `Kuhinja ${config.length} mm`, description: 'Ravna kuhinja; korpus/fronte 18 mm; HDF leđa 3 mm; radna ploča 38 mm. Provjeriti spojeve, okove i konačne mjere prije rezanja.', parts,
    settings: { sheetLength: 2800, sheetWidth: 2070, defaultMaterial: config.body, defaultMaterialName: config.bodyName } };
}