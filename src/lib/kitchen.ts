import type { Part, Project } from '@/types';

// All fabrication dimensions are in mm. Panel sizes are shared with the drawing.
export const STANDARD_WIDTHS = [300, 400, 450, 500, 600, 800, 900, 1000];
export const KITCHEN = { panel: 18, back: 3, baseHeight: 720, baseDepth: 560, legs: 150,
  upperHeight: 720, upperDepth: 320, upperBottom: 1450, counter: 38, gap: 2 };
export type BoardRole = 'body' | 'front' | 'back' | 'counter';
export type ModuleStyle = 'doors' | 'drawers' | 'sliding' | 'open' | 'sink' | 'oven' | 'hob' | 'fridge';
export const MODULE_NAMES: Record<ModuleStyle, string> = { doors: 'Vrata', drawers: 'Ladice', sliding: 'Klizna vrata', open: 'Otvorene police', sink: 'Sudoper', oven: 'Ugradbena rerna', hob: 'Ploča za kuhanje', fridge: 'Frižider' };
export interface KitchenModule { id: string; width: number; style?: ModuleStyle; upper?: 'doors' | 'open' | 'none'; drawers?: number }
export interface FurnitureRun { id: string; length: number; position: [number, number]; rotation: number; modules: KitchenModule[] }
export interface Appliance { id: string; type: 'sink' | 'oven' | 'hob' | 'fridge'; size: [number, number, number]; position: [number, number, number]; rotation: number }
export interface FurnitureDrawing { boards: KitchenBoard[]; appliances: Appliance[] }
export type FurnitureKind = 'straight' | 'l' | 'u' | 'parallel' | 'closet' | 'wardrobe' | 'sideboard';
export const FURNITURE_NAMES: Record<FurnitureKind, string> = { straight: 'Ravna kuhinja', l: 'L kuhinja', u: 'U kuhinja', parallel: 'Paralelna kuhinja', closet: 'Plakar', wardrobe: 'Ormar', sideboard: 'Komoda' };
export interface KitchenConfig { length: number; uppers: boolean; body: string; bodyName: string; front: string; frontName: string; kind?: FurnitureKind; height?: number; depth?: number; sideLength?: number; aisle?: number; shelves?: number }
export interface KitchenBoard {
  id: string; label: string; role: BoardRole; length: number; width: number; thickness: number;
  size: [number, number, number]; position: [number, number, number];
  edge: { uSmjeruGoda: 0 | 1 | 2; kontraSmjeraGoda: 0 | 1 | 2 };
  rotation?: number;
  hinge?: 'left' | 'right';
  motion?: 'drawer' | 'sliding';
  motionSign?: number;
  motionGroup?: string;
  moduleId?: string;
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

export function cornerSize(config: KitchenConfig) { return (config.depth ?? 560) + 400; }

// Editable rows only include straight units; the shared corner units consume both arms.
export function createLayout(config: KitchenConfig): FurnitureRun[] {
  const kind = config.kind ?? 'straight', c = cornerSize(config), side = config.sideLength ?? 2400;
  const runs: FurnitureRun[] = [];
  const add = (id: string, length: number, position: [number, number], rotation: number) => {
    const modules = isKitchen(kind) ? planModules(length) : Array.from({ length: Math.ceil(length / 600) }, (_, i) => ({ id: `module-${i}`, width: length / Math.ceil(length / 600) }));
    runs.push({ id, length, position, rotation, modules: modules.map(m => ({ ...m, id: `${id}-${m.id}`, style: 'doors', upper: 'doors', drawers: 3 })) });
  };
  if (kind === 'l' || kind === 'u') {
    add('A', config.length - (kind === 'u' ? 2 : 1) * c, [kind === 'u' ? c : 0, 0], 0);
    add('B', side - c, [config.length, c], -Math.PI / 2);
    if (kind === 'u') add('C', side - c, [0, side], Math.PI / 2);
  } else {
    add('A', config.length, [0, 0], 0);
    if (kind === 'parallel') add('B', side, [config.length, 2 * ((config.depth ?? 560) + 40) - 20 + (config.aisle ?? 1200)], Math.PI);
  }
  return runs;
}

export function validateLayout(config: KitchenConfig, runs: FurnitureRun[]): string | null {
  for (const run of runs) {
    if (run.length < 300) return `Red ${run.id} mora imati barem 300 mm nakon ugaonih elemenata.`;
    if (!run.modules.length) return `Dodajte barem jedan element u red ${run.id}.`;
    if (run.modules.reduce((sum, m) => sum + m.width, 0) > run.length + 0.01) return `Elementi u redu ${run.id} prelaze raspoloživu dužinu.`;
    for (const m of run.modules) {
      if (!Number.isFinite(m.width) || m.width < 300 || m.width > 1000) return 'Širina elementa mora biti od 300 do 1000 mm.';
      if (['sink', 'oven', 'hob', 'fridge'].includes(m.style ?? '') && (!isKitchen(config.kind) || m.width < 600)) return 'Uređaji zahtijevaju kuhinjski element širine najmanje 600 mm.';
      if (m.style === 'sliding' && m.width < 600) return 'Klizna vrata zahtijevaju element širine najmanje 600 mm.';
    }
  }
  return null;
}

// All furniture fabrication and appliance placement share millimetre coordinates.
export function drawFurniture(config: KitchenConfig, runs: FurnitureRun[]): FurnitureDrawing {
  const result: FurnitureDrawing = { boards: [], appliances: [] };
  const t = KITCHEN.panel, kitchen = isKitchen(config.kind), base = kitchen ? KITCHEN.legs : 0;
  const height = config.height ?? (kitchen ? 720 : 2100), depth = config.depth ?? (kitchen ? 560 : 600);
  const add = (run: Pick<FurnitureRun, 'id' | 'position' | 'rotation'>, moduleId: string, label: string, role: BoardRole, size: KitchenBoard['size'], position: KitchenBoard['position'], extra: Partial<KitchenBoard> = {}) => {
    const [x, y, z] = position, angle = run.rotation;
    const length = size[1] > t && size[0] === t ? size[1] : size[1] > t && size[2] === t ? size[1] : size[0];
    const width = size[0] === t ? size[2] : size[2] === t ? size[0] : size[2];
    result.boards.push({ id: `board-${result.boards.length}`, moduleId, label: `${run.id} · ${label}`, role,
      length, width, thickness: role === 'back' ? 3 : role === 'counter' ? 38 : t, size,
      position: [run.position[0] + Math.cos(angle) * x + Math.sin(angle) * z, y, run.position[1] - Math.sin(angle) * x + Math.cos(angle) * z], rotation: angle,
      edge: role === 'front' ? { uSmjeruGoda: 2, kontraSmjeraGoda: 2 } : role === 'body' ? { uSmjeruGoda: 1, kontraSmjeraGoda: 0 } : { uSmjeruGoda: 0, kontraSmjeraGoda: 0 }, ...extra });
  };
  const appliance = (run: FurnitureRun, m: KitchenModule, type: Appliance['type'], size: Appliance['size'], position: Appliance['position']) => {
    const [x, y, z] = position, a = run.rotation;
    result.appliances.push({ id: m.id, type, size, rotation: a, position: [run.position[0] + Math.cos(a) * x + Math.sin(a) * z, y, run.position[1] - Math.sin(a) * x + Math.cos(a) * z] });
  };
  for (const run of runs) {
    let offset = 0;
    run.modules.forEach((m, index) => {
      const w = m.width, style = m.style ?? 'doors';
      const build = (upper: boolean) => {
        if (upper && (m.upper === 'none' || style === 'fridge')) return;
        const h = upper ? 720 : style === 'fridge' ? 2100 : height, d = upper ? 320 : depth, y = upper ? 1450 : base;
        const name = `${upper ? 'G' : 'D'}${index + 1}`;
        const kind = upper ? m.upper === 'open' ? 'open' : 'doors' : style;
        const panel = (label: string, role: BoardRole, size: KitchenBoard['size'], pos: KitchenBoard['position'], extra: Partial<KitchenBoard> = {}) => add(run, m.id, `${name} · ${label}`, role, size, pos, extra);
        for (const x of [offset + t / 2, offset + w - t / 2]) panel('bočna stranica', 'body', [t, h, d], [x, y + h / 2, d / 2]);
        panel('dno', 'body', [w - 2 * t, t, d], [offset + w / 2, y + t / 2, d / 2]);
        if (upper || !kitchen || style === 'fridge') panel('strop', 'body', [w - 2 * t, t, d], [offset + w / 2, y + h - t / 2, d / 2]);
        else for (const z of [50, d - 50]) panel('vezna letva', 'body', [w - 2 * t, t, 100], [offset + w / 2, y + h - t / 2, z]);
        if (!['sink', 'oven', 'fridge', 'drawers'].includes(kind)) {
          const shelves = upper || kitchen ? 1 : config.shelves ?? 3;
          for (let s = 1; s <= shelves; s++) panel('polica', 'body', [w - 2 * t, t, d - 20], [offset + w / 2, y + t + (h - 2 * t) * s / (shelves + 1), d / 2]);
        }
        if (!['sink', 'oven', 'fridge'].includes(kind)) panel('leđa HDF 3 mm', 'back', [w, h, 3], [offset + w / 2, y + h / 2, -1.5]);
        if (kind === 'drawers') {
          const count = m.drawers ?? 3, row = h / count, drawerDepth = d - 70, inside = w - 2 * t - 26;
          for (let i = 0; i < count; i++) {
            const yy = y + (i + 0.5) * row, group = `${m.id}-drawer-${i}`;
            const extra = { motion: 'drawer' as const, motionGroup: group };
            panel(`ladica ${i + 1} · fronta`, 'front', [w - 4, row - 4, t], [offset + w / 2, yy, d + t / 2], extra);
            for (const x of [offset + w / 2 - inside / 2 + t / 2, offset + w / 2 + inside / 2 - t / 2]) panel(`ladica ${i + 1} · stranica`, 'body', [t, Math.min(row - 50, 180), drawerDepth], [x, yy - 10, d / 2], extra);
            for (const z of [d / 2 - drawerDepth / 2 + t / 2, d / 2 + drawerDepth / 2 - t / 2]) panel(`ladica ${i + 1} · vezna stranica`, 'body', [inside - 2 * t, Math.min(row - 50, 180), t], [offset + w / 2, yy - 10, z], extra);
            panel(`ladica ${i + 1} · dno`, 'body', [inside - 2 * t, t, drawerDepth - 2 * t], [offset + w / 2, yy - Math.min(row - 50, 180) / 2, d / 2], extra);
          }
        } else if (kind === 'sliding') {
          for (let i = 0; i < 2; i++) panel('klizna vrata', 'front', [w / 2 + 15, h - 4, t], [offset + w * (0.25 + i * 0.5), y + h / 2, d + t / 2 + i * (t + 4)], { motion: 'sliding', motionSign: i ? -1 : 1 });
        } else if (!['open', 'oven', 'fridge'].includes(kind)) {
          const doors = w > 600 ? 2 : 1, dw = (w - (doors + 1) * 2) / doors;
          for (let i = 0; i < doors; i++) panel('fronta', 'front', [dw, h - 4, t], [offset + 2 + dw / 2 + i * (dw + 2), y + h / 2, d + t / 2], { hinge: i ? 'right' : 'left' });
        }
        if (!upper && kind === 'oven') {
          panel('oslonac rerne', 'body', [w - 2 * t, t, d - 20], [offset + w / 2, y + 100, d / 2]);
          panel('maska ispod rerne', 'front', [w - 4, 90, t], [offset + w / 2, y + 47, d + t / 2]);
          appliance(run, m, 'oven', [Math.min(w - 40, 600), Math.min(h - 120, 600), d - 30], [offset + w / 2, y + 110 + Math.min(h - 120, 600) / 2, d / 2 + 10]);
        }
        if (!upper && kind === 'fridge') appliance(run, m, 'fridge', [w - 40, 1950, d - 30], [offset + w / 2, y + 1000, d / 2 + 10]);
      };
      build(false);
      if (kitchen && config.uppers) build(true);
      if (kitchen && style !== 'fridge') {
        const topY = base + height + 19, cd = depth + 40;
        const cuts = style === 'sink' || style === 'hob';
        // Worktops remain rectangular stock in the list, but the viewer has a real opening.
        add(run, m.id, `D${index + 1} · radna ploča${cuts ? ` · otvor za ${MODULE_NAMES[style]} prema šablonu` : ''}`, 'counter', [w, 38, cd], [offset + w / 2, topY, cd / 2 - 10]);
        if (cuts) appliance(run, m, style as 'sink' | 'hob', [Math.min(w - 80, 520), style === 'sink' ? 200 : 12, Math.min(depth - 80, 460)], [offset + w / 2, base + height + 38, depth / 2]);
        add(run, m.id, `D${index + 1} · sokla`, 'front', [w, base - 10, t], [offset + w / 2, (base - 10) / 2, depth - 60]);
      }
      offset += w;
    });
    const filler = run.length - offset;
    if (filler > 0.01) {
      add(run, `${run.id}-filler`, 'završna ispuna', 'front', [filler, height, t], [offset + filler / 2, base + height / 2, depth + t / 2]);
      if (kitchen) add(run, `${run.id}-filler`, 'radna ploča ispune', 'counter', [filler, 38, depth + 40], [offset + filler / 2, base + height + 19, (depth + 40) / 2 - 10]);
      if (kitchen && config.uppers) add(run, `${run.id}-filler`, 'gornja ispuna', 'front', [filler, 720, t], [offset + filler / 2, 1810, 329]);
    }
  }
  // A true L footprint, built from rectangular panels, with two accessible fronts.
  const corner = (left: boolean) => {
    const c = cornerSize(config), x = left ? c : config.length - c;
    const run = { id: left ? 'Ugao C' : 'Ugao B', position: [x, 0] as [number, number], rotation: 0 };
    const panel = (label: string, role: BoardRole, size: KitchenBoard['size'], pos: KitchenBoard['position'], extra: Partial<KitchenBoard> = {}) => {
      const p = [...pos] as KitchenBoard['position'];
      if (left) p[0] = -p[0];
      add(run, run.id, label, role, size, p, extra);
    };
    const build = (upper: boolean) => {
      const d = upper ? 320 : depth, h = upper ? 720 : height, y = upper ? 1450 : base, label = upper ? 'Gornji ugaoni' : 'Donji ugaoni';
      panel(`${label} · lijeva stranica`, 'body', [t, h, d], [t / 2, y + h / 2, d / 2]);
      panel(`${label} · završna stranica`, 'body', [d, h, t], [c - d / 2, y + h / 2, c - t / 2]);
      for (const yy of [y + t / 2, y + h / 2, y + h - t / 2]) {
        panel(`${label} · L polica A`, 'body', [c - t, t, d - t], [(c + t) / 2, yy, (d + t) / 2]);
        panel(`${label} · L polica B`, 'body', [d - t, t, c - d - t], [c - (d - t) / 2, yy, d + (c - d - t) / 2]);
      }
      panel(`${label} · leđa A`, 'back', [c, h, 3], [c / 2, y + h / 2, -1.5]);
      panel(`${label} · leđa B`, 'back', [3, h, c], [c + 1.5, y + h / 2, c / 2]);
      const access = c - d - 4;
      panel(`${label} · pristupna vrata A`, 'front', [access, h - 4, t], [(c - d) / 2, y + h / 2, d + t / 2], { hinge: left ? 'right' : 'left' });
      // The second door is perpendicular to the first at the recessed L junction.
      const sign = left ? 1 : -1;
      const pos: KitchenBoard['position'] = [left ? -c + d - t / 2 : c - d - t / 2, y + h / 2, d + (c - d) / 2];
      add(run, run.id, `${label} · pristupna vrata B`, 'front', [access, h - 4, t], pos, { rotation: sign * Math.PI / 2, hinge: 'right' });
    };
    build(false);
    if (config.uppers) build(true);
    panel('Ugaona radna ploča A', 'counter', [c, 38, depth + 40], [c / 2, base + height + 19, (depth + 40) / 2 - 10]);
    panel('Ugaona radna ploča B', 'counter', [depth + 40, 38, c - depth - 40], [c - (depth + 40) / 2, base + height + 19, depth + 40 + (c - depth - 40) / 2 - 10]);
  };
  if (config.kind === 'l' || config.kind === 'u') corner(false);
  if (config.kind === 'u') corner(true);
  return result;
}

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