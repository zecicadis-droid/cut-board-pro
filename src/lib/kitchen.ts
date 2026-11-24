import type { Part, Project } from '@/types';

// All fabrication dimensions are in mm. Panel sizes are shared with the drawing.
export const STANDARD_WIDTHS = [300, 400, 450, 500, 600, 800, 900, 1000];
export const KITCHEN = { panel: 18, back: 3, baseHeight: 720, baseDepth: 560, legs: 150,
  upperHeight: 720, upperDepth: 320, upperBottom: 1450, counter: 38, gap: 2 };
export type BoardRole = 'body' | 'front' | 'back' | 'counter';
export interface KitchenModule { id: string; width: number }
export type FurnitureKind = 'straight' | 'l' | 'u' | 'parallel' | 'closet' | 'wardrobe' | 'sideboard';
export const FURNITURE_NAMES: Record<FurnitureKind, string> = { straight: 'Ravna kuhinja', l: 'L kuhinja', u: 'U kuhinja', parallel: 'Paralelna kuhinja', closet: 'Plakar', wardrobe: 'Ormar', sideboard: 'Komoda' };
export interface KitchenConfig { length: number; uppers: boolean; body: string; bodyName: string; front: string; frontName: string; kind?: FurnitureKind; height?: number; depth?: number; sideLength?: number; aisle?: number; shelves?: number }
export interface KitchenBoard {
  id: string; label: string; role: BoardRole; length: number; width: number; thickness: number;
  size: [number, number, number]; position: [number, number, number];
  edge: { uSmjeruGoda: 0 | 1 | 2; kontraSmjeraGoda: 0 | 1 | 2 };
  rotation?: number;
  hinge?: 'left' | 'right';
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
  if (config.kind && config.kind !== 'straight') return generateFurnitureBoards(config);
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
      const h = upper ? KITCHEN.upperHeight : (config.height ?? KITCHEN.baseHeight);
      const d = upper ? KITCHEN.upperDepth : (config.depth ?? KITCHEN.baseDepth);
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
        boards[boards.length - 1].hinge = i === 1 ? 'right' : 'left';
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
    const counterDepth = (config.depth ?? KITCHEN.baseDepth) + 40;
    add('Radna ploča 38 mm · spoj po potrebi', 'counter', length, counterDepth, KITCHEN.counter,
      [length, KITCHEN.counter, counterDepth], [start + length / 2, KITCHEN.legs + (config.height ?? KITCHEN.baseHeight) + KITCHEN.counter / 2, counterDepth / 2 - 10]);
    add('Sokla', 'front', length, KITCHEN.legs - 10, t, [length, KITCHEN.legs - 10, t], [start + length / 2, (KITCHEN.legs - 10) / 2, 500], { uSmjeruGoda: 2, kontraSmjeraGoda: 0 });
  }
  const filler = config.length - offset;
  if (filler > 0) {
    const h = config.height ?? KITCHEN.baseHeight;
    add('Donja završna ispuna', 'front', h, filler, t, [filler, h, t], [offset + filler / 2, KITCHEN.legs + h / 2, (config.depth ?? KITCHEN.baseDepth) + t / 2], { uSmjeruGoda: 2, kontraSmjeraGoda: 2 });
    if (config.uppers) add('Gornja završna ispuna', 'front', KITCHEN.upperHeight, filler, t, [filler, KITCHEN.upperHeight, t], [offset + filler / 2, KITCHEN.upperBottom + KITCHEN.upperHeight / 2, KITCHEN.upperDepth + t / 2], { uSmjeruGoda: 2, kontraSmjeraGoda: 2 });
  }
  return boards;
}

export function isKitchen(kind: FurnitureKind = 'straight') { return ['straight', 'l', 'u', 'parallel'].includes(kind); }

// Runs share the same panel construction; returns start beyond the main worktop.
export function generateFurnitureBoards(config: KitchenConfig): KitchenBoard[] {
  const kind = config.kind ?? 'straight';
  if (isKitchen(kind)) {
    const boards: KitchenBoard[] = [];
    const appendRun = (length: number, x: number, z: number, rotation: number, name: string) => {
      const run = generateBoards({ ...config, kind: 'straight', length }, planModules(length));
      for (const b of run) {
        const [px, py, pz] = b.position;
        boards.push({ ...b, id: `board-${boards.length}`, label: `${name} · ${b.label}`, rotation,
          position: [x + Math.cos(rotation) * px + Math.sin(rotation) * pz, py, z - Math.sin(rotation) * px + Math.cos(rotation) * pz] });
      }
    };
    appendRun(config.length, 0, 0, 0, 'A');
    const corner = (config.depth ?? 560) + 40;
    const side = config.sideLength ?? 2400;
    if (kind === 'l' || kind === 'u') appendRun(side - corner, config.length, corner, -Math.PI / 2, 'B');
    if (kind === 'u') appendRun(side - corner, 0, side, Math.PI / 2, 'C');
    if (kind === 'parallel') appendRun(side, config.length, 2 * corner + (config.aisle ?? 1200), Math.PI, 'B');
    return boards;
  }
  const boards: KitchenBoard[] = [];
  const t = KITCHEN.panel, h = config.height ?? 2100, d = config.depth ?? 600, w = config.length;
  const sections = Math.ceil(w / 600);
  const inside = (w - (sections + 1) * t) / sections;
  const shelves = config.shelves ?? (kind === 'sideboard' ? 1 : 3);
  const edge = { uSmjeruGoda: 1 as const, kontraSmjeraGoda: 0 as const };
  const add = (label: string, role: BoardRole, length: number, width: number, thickness: number, size: KitchenBoard['size'], position: KitchenBoard['position'], hinge?: KitchenBoard['hinge']) => {
    boards.push({ id: `board-${boards.length}`, label, role, length, width, thickness, size, position, hinge,
      edge: role === 'front' ? { uSmjeruGoda: 2, kontraSmjeraGoda: 2 } : role === 'back' ? { uSmjeruGoda: 0, kontraSmjeraGoda: 0 } : { ...edge } });
  };
  for (let i = 0; i <= sections; i++) add(i === 0 || i === sections ? 'Bočna stranica' : 'Pregrada', 'body', h, d, t, [t, h, d], [t / 2 + i * (inside + t), h / 2, d / 2]);
  for (let i = 0; i < sections; i++) {
    const center = t + i * (inside + t) + inside / 2;
    for (const y of [t / 2, h - t / 2]) add(y < h / 2 ? 'Dno' : 'Strop', 'body', inside, d, t, [inside, t, d], [center, y, d / 2]);
    for (let s = 1; s <= shelves; s++) add('Polica', 'body', inside, d - 20, t, [inside, t, d - 20], [center, t + (h - 2 * t) * s / (shelves + 1), d / 2]);
    const doorWidth = w / sections - KITCHEN.gap;
    add('Vrata', 'front', h - 4, doorWidth, t, [doorWidth, h - 4, t], [(i + 0.5) * w / sections, h / 2, d + t / 2], i % 2 ? 'right' : 'left');
    add('Leđa HDF 3 mm', 'back', h, w / sections, KITCHEN.back, [w / sections, h, KITCHEN.back], [(i + 0.5) * w / sections, h / 2, -KITCHEN.back / 2]);
  }
  return boards;
}

export function boardBounds(boards: KitchenBoard[]) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (const b of boards) {
    const c = Math.abs(Math.cos(b.rotation ?? 0)), s = Math.abs(Math.sin(b.rotation ?? 0));
    const size = [b.size[0] * c + b.size[2] * s, b.size[1], b.size[0] * s + b.size[2] * c];
    for (let i = 0; i < 3; i++) { min[i] = Math.min(min[i], b.position[i] - size[i] / 2); max[i] = Math.max(max[i], b.position[i] + size[i] / 2); }
  }
  if (!boards.length) return { center: [0, 1, 0] as [number, number, number], size: [1, 2, 1] };
  return { center: min.map((v, i) => (v + max[i]) / 2000) as [number, number, number], size: min.map((v, i) => (max[i] - v) / 1000) };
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
  return { name: `${FURNITURE_NAMES[config.kind ?? 'straight']} ${config.length} mm`, description: 'Idejni nacrt; korpus/fronte 18 mm; HDF leđa 3 mm. Provjeriti spojeve, okove i konačne mjere prije rezanja.', parts,
    settings: { sheetLength: 2800, sheetWidth: 2070, defaultMaterial: config.body, defaultMaterialName: config.bodyName } };
}