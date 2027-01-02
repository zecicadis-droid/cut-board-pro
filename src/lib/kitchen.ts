import type { Part, Project } from '@/types';

// All fabrication dimensions are in mm. Panel sizes are shared with the drawing.
export const STANDARD_WIDTHS = [300, 400, 450, 500, 600, 800, 900, 1000];
export const KITCHEN = { panel: 18, back: 3, baseHeight: 720, baseDepth: 560, legs: 150,
  upperHeight: 720, upperDepth: 320, upperBottom: 1450, counter: 38, gap: 2 };
export type BoardRole = 'body' | 'front' | 'back' | 'counter';
export type ModuleStyle = 'doors' | 'drawers' | 'sliding' | 'open' | 'sink' | 'oven' | 'hob' | 'fridge' | 'tall' | 'dishwasher' | 'ovens';
export const MODULE_NAMES: Record<ModuleStyle, string> = { dishwasher: 'Perilica', ovens: 'Rerna i mikrovalna', doors: 'Vrata', drawers: 'Ladice', sliding: 'Klizna vrata', open: 'Otvorene police', sink: 'Sudoper', oven: 'Ugradbena rerna', hob: 'Ploča za kuhanje', fridge: 'Frižider', tall: 'Visoki element' };
export interface KitchenModule { id: string; width: number; style?: ModuleStyle; upper?: 'doors' | 'open' | 'none' | 'hood' | 'microwave' | 'vitrine'; drawers?: number; hinge?: 'auto' | 'left' | 'right'; upperHinge?: 'auto' | 'left' | 'right'; interior?: 'shelves' | 'hanging' | 'drawers'; cooktop?: boolean; microwave?: boolean }
export interface FurnitureRun { id: string; length: number; position: [number, number]; rotation: number; modules: KitchenModule[] }
export interface Appliance { id: string; type: 'sink' | 'oven' | 'hob' | 'fridge' | 'stool' | 'vitrine' | 'hood'; size: [number, number, number]; position: [number, number, number]; rotation: number }
export interface FurnitureDrawing { boards: KitchenBoard[]; appliances: Appliance[] }
export type FurnitureKind = 'straight' | 'l' | 'u' | 'parallel' | 'closet' | 'wardrobe' | 'sideboard' | 'understairs' | 'ceiling';
export const FURNITURE_NAMES: Record<FurnitureKind, string> = { straight: 'Ravna kuhinja', l: 'L kuhinja', u: 'U kuhinja', parallel: 'Paralelna kuhinja', closet: 'Plakar', wardrobe: 'Ormar', sideboard: 'Komoda', understairs: 'Ormar ispod stepeništa', ceiling: 'Ormar do plafona' };
export interface KitchenConfig { length: number; uppers: boolean; body: string; bodyName: string; front: string; frontName: string; kind?: FurnitureKind; height?: number; depth?: number; sideLength?: number; aisle?: number; shelves?: number; ceilingHeight?: number; minHeight?: number; sections?: number; doorCount?: number; upperSplit?: boolean; handle?: Handle; island?: boolean; room?: import('./room').RoomSpec }
export type Handle = 'bar' | 'gola' | 'jpull';
export const GOLA_GAP = 35; // mjera profila: provjeriti kod dobavljaca
export interface KitchenBoard {
  handle?: Handle;
  id: string; label: string; role: BoardRole; length: number; width: number; thickness: number;
  size: [number, number, number]; position: [number, number, number];
  edge: { uSmjeruGoda: 0 | 1 | 2; kontraSmjeraGoda: 0 | 1 | 2 };
  rotation?: number;
  hinge?: 'left' | 'right';
  motion?: 'drawer' | 'sliding';
  motionSign?: number;
  motionGroup?: string;
  moduleId?: string;
  /** Visine lijevog i desnog vrha lokalnog XY panela; donja ivica može biti podignuta. */
  slope?: { leftHeight: number; rightHeight: number; angle: number; bottom?: number };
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

// Slijepi ugaoni korpus na zidu A; okomiti redovi pocinju iza njega, uz blendu 70 mm.
export const BLENDA = 70;
export function cornerSize(_config?: KitchenConfig) { return 1000; }
export function sideStart(config: KitchenConfig) { return (config.depth ?? 560) + BLENDA; }

// Editable rows only include straight units; the shared corner units consume both arms.
// Red mora biti popunjen do zida: visak ili manjak preuzima jedan prilagodljiv element (bilo koje sirine).
const FLEX = ['doors', 'drawers', 'open', 'sink'];
// Element s uredjajem zadrzava sirinu.
export function fitRun(run: FurnitureRun, keepId?: string): FurnitureRun {
  let diff = run.length - run.modules.reduce((s, m) => s + m.width, 0);
  if (Math.abs(diff) < 0.5) return run;
  const modules = run.modules.map(m => ({ ...m }));
  const flex = modules.filter(m => m.id !== keepId && !m.microwave && FLEX.includes(m.style ?? 'doors'))
    .sort((a, b) => FLEX.indexOf(a.style ?? 'doors') - FLEX.indexOf(b.style ?? 'doors'));
  if (diff > 0) {
    // Najvise 1000 mm po elementu: prvo jedan, ostatak sljedeci, a veliki visak dobija novi element.
    const roomy = flex.reduce((sum, m) => sum + Math.max(0, 1000 - m.width), 0);
    if (diff >= 300 && (!flex[0] || flex[0].width + diff > 1000)) {
      for (let n = Math.ceil(diff / 900), i = 0; i < n; i++) modules.push({ id: `${run.id}-fill-${modules.length}`, width: diff / n, style: 'doors', upper: 'doors', drawers: 3, interior: 'shelves' });
    } else if (roomy >= diff - 0.5) {
      for (const m of flex) { const give = Math.min(diff, Math.max(0, 1000 - m.width)); m.width += give; diff -= give; }
    } else return run;
  } else {
    for (const m of flex) {
      const take = Math.min(-diff, Math.max(0, m.width - (m.style === 'sink' ? 600 : 300)));
      m.width -= take; diff += take;
    }
    if (diff < -0.5) return run;
  }
  return { ...run, modules };
}

export function islandLength(config: KitchenConfig) {
  if (!config.island || !['straight', 'l'].includes(config.kind ?? 'straight')) return 0;
  const size = Math.min(1800, config.length - (config.kind === 'l' ? (config.depth ?? 560) + 1300 : 600));
  return size >= 900 ? size : 0;
}

export function createLayout(config: KitchenConfig): FurnitureRun[] {
  const kind = config.kind ?? 'straight', c = cornerSize(config), start = sideStart(config), side = config.sideLength ?? 2400;
  const runs: FurnitureRun[] = [];
  const add = (id: string, length: number, position: [number, number], rotation: number) => {
    const specialCount = kind === 'understairs' ? config.sections ?? 4 : kind === 'ceiling' ? config.doorCount ?? 4 : 0;
    const count = specialCount || Math.ceil(length / 600);
    const modules = isKitchen(kind) ? planModules(length) : Array.from({ length: count }, (_, i) => ({ id: `module-${i}`, width: length / count }));
    runs.push({ id, length, position, rotation, modules: modules.map(m => ({ ...m, id: `${id}-${m.id}`, style: 'doors', upper: 'doors', drawers: 3, interior: 'shelves' })) });
  };
  if (kind === 'l' || kind === 'u') {
    add('A', config.length - (kind === 'u' ? 2 : 1) * c, [kind === 'u' ? c : 0, 0], 0);
    add('B', side - start, [config.length, start], -Math.PI / 2);
    if (kind === 'u') add('C', side - start, [0, side], Math.PI / 2);
  } else {
    add('A', config.length, [0, 0], 0);
    if (kind === 'parallel') add('B', side, [config.length, 2 * ((config.depth ?? 560) + 40) + (config.aisle ?? 1200)], Math.PI);
  }
  // Otok: nasuprot zida A, prolaz 1100 mm, vrata okrenuta prema kuhinji.
  const size = islandLength(config);
  if (size) {
    const front = (config.depth ?? 560) + 40;
    add('O', size, [(kind === 'l' ? 300 : (config.length - size) / 2) + size, 2 * front + 1100], Math.PI);
    const island = runs[runs.length - 1];
    island.modules = island.modules.map((m, i) => ({ ...m, style: i % 2 ? 'doors' : 'drawers', upper: 'none' }));
  }
  return isKitchen(kind) ? runs.map(r => fitRun(r)) : runs;
}

export function validateLayout(config: KitchenConfig, runs: FurnitureRun[]): string | null {
  if (config.kind === 'understairs') {
    const low = config.minHeight ?? 900, high = config.height ?? 2400;
    if (!Number.isInteger(low) || low < 300 || low >= high) return 'Najmanja visina mora biti najmanje 300 mm i manja od najveće visine.';
    if (!Number.isInteger(config.sections ?? 4) || (config.sections ?? 4) < 1 || (config.sections ?? 4) > 10) return 'Broj sekcija mora biti od 1 do 10.';
    if (runs[0]?.modules.some(m => !['doors', 'drawers', 'open'].includes(m.style ?? 'doors'))) return 'Ispod stepeništa sekcija može imati vrata, ladice ili otvorene police.';
  }
  if (config.kind === 'ceiling' && (!Number.isInteger(config.doorCount ?? 4) || (config.doorCount ?? 4) < 2 || (config.doorCount ?? 4) > 8)) return 'Ormar do plafona mora imati od 2 do 8 vrata.';
  for (const run of runs) {
    if (run.length < 300) return `Red ${run.id} mora imati barem 300 mm nakon ugaonih elemenata.`;
    if (!run.modules.length) return `Dodajte barem jedan element u red ${run.id}.`;
    if (run.modules.reduce((sum, m) => sum + m.width, 0) > run.length + 0.01) return `Elementi u redu ${run.id} prelaze raspoloživu dužinu.`;
    for (const m of run.modules) {
      if (!Number.isFinite(m.width) || m.width < 300 || m.width > 1000) return 'Širina elementa mora biti od 300 do 1000 mm.';
      if (['sink', 'oven', 'hob', 'fridge'].includes(m.style ?? '') && (!isKitchen(config.kind) || m.width < 600)) return 'Uređaji zahtijevaju kuhinjski element širine najmanje 600 mm.';
      if (m.style === 'oven' && (config.height ?? 720) < 720) return 'Rerna s otvorom 600 mm traži korpus visine najmanje 720 mm.';
      if (m.style === 'tall' && !isKitchen(config.kind)) return 'Visoki kuhinjski elementi dostupni su u kuhinjama.';
      if (['tall', 'fridge', 'ovens'].includes(m.style ?? '') && ((config.ceilingHeight ?? 2600) < 2200 || (config.ceilingHeight ?? 2600) > 2800)) return 'Visina plafona mora biti od 2200 do 2800 mm.';
      if (m.style === 'sliding' && m.width < 600) return 'Klizna vrata zahtijevaju element širine najmanje 600 mm.';
      if (m.style === 'drawers' && (!Number.isInteger(m.drawers ?? 3) || (m.drawers ?? 3) < 2 || (m.drawers ?? 3) > 6 || ((config.kind === 'understairs' ? (config.minHeight ?? 900) - 4 : config.height ?? 720) / (m.drawers ?? 3)) < 100)) return 'Ladice zahtijevaju 2–6 redova s najmanje 100 mm po redu.';
    }
  }
  return null;
}

// All furniture fabrication and appliance placement share millimetre coordinates.
export function drawFurniture(config: KitchenConfig, runs: FurnitureRun[]): FurnitureDrawing {
  if (config.kind === 'understairs') return drawUnderstairs(config, runs);
  if (config.kind === 'ceiling') return drawCeilingWardrobe(config, runs);
  const result: FurnitureDrawing = { boards: [], appliances: [] };
  const t = KITCHEN.panel, kitchen = isKitchen(config.kind), base = kitchen ? KITCHEN.legs : 0;
  const height = config.height ?? (kitchen ? 720 : 2100), depth = config.depth ?? (kitchen ? 560 : 600);
  const add = (run: Pick<FurnitureRun, 'id' | 'position' | 'rotation'>, moduleId: string, label: string, role: BoardRole, size: KitchenBoard['size'], position: KitchenBoard['position'], extra: Partial<KitchenBoard> = {}) => {
    const [x, y, z] = position, angle = run.rotation;
    const thickness = role === 'back' ? 3 : role === 'counter' ? 38 : t;
    const length = size[1] > thickness && (size[0] === thickness || size[2] === thickness) ? size[1] : size[0];
    const width = size[0] === thickness ? size[2] : size[2] === thickness ? size[0] : size[2];
    result.boards.push({ id: `board-${result.boards.length}`, moduleId, label: `${run.id} · ${label}`, role,
      length, width, thickness, size,
      position: [run.position[0] + Math.cos(angle) * x + Math.sin(angle) * z, y, run.position[1] - Math.sin(angle) * x + Math.cos(angle) * z], rotation: angle,
      edge: role === 'front' ? { uSmjeruGoda: 2, kontraSmjeraGoda: 2 } : role === 'body' ? { uSmjeruGoda: 1, kontraSmjeraGoda: 0 } : { uSmjeruGoda: 0, kontraSmjeraGoda: 0 }, ...extra });
  };
  const appliance = (run: FurnitureRun, m: KitchenModule, type: Appliance['type'], size: Appliance['size'], position: Appliance['position']) => {
    const [x, y, z] = position, a = run.rotation;
    result.appliances.push({ id: m.id, type, size, rotation: a, position: [run.position[0] + Math.cos(a) * x + Math.sin(a) * z, y, run.position[1] - Math.sin(a) * x + Math.cos(a) * z] });
  };
  const counterDepth = depth + 40;
  const tops = new Map<string, { from: number; to: number; note: string }[]>();
  const top = (id: string, from: number, to: number, note = '') => tops.set(id, [...(tops.get(id) ?? []), { from, to, note }]);
  for (const run of runs) {
    let offset = 0;
    run.modules.forEach((m, index) => {
      const w = m.width, style = m.style ?? 'doors';
      const build = (upper: boolean, part?: { h: number; d: number; y: number; tag: string }) => {
        if (upper && (m.upper === 'none' || style === 'fridge' || style === 'tall' || style === 'ovens')) return;
        const h = part ? part.h : upper ? 720 : ['fridge', 'tall'].includes(style) ? (config.ceilingHeight ?? 2600) - base : height, d = part ? part.d : upper ? 320 : depth, y = part ? part.y : upper ? 1450 : base;
        const name = `${upper ? 'G' : 'D'}${index + 1}${part?.tag ?? ''}`;
        if (upper && m.upper === 'vitrine') appliance(run, m, 'vitrine', [w - 4, h - 4, 20], [offset + w / 2, y + h / 2, d + 10]);
        const kind = upper ? m.upper === 'open' || m.upper === 'vitrine' || m.upper === 'microwave' ? 'open' : 'doors' : style;
        const panel = (label: string, role: BoardRole, size: KitchenBoard['size'], pos: KitchenBoard['position'], extra: Partial<KitchenBoard> = {}) => add(run, m.id, `${name} · ${label}`, role, size, pos, extra);
        if (!upper && style === 'ovens') {
          // Visoka kolona: ladica-prostor, rerna na radnoj visini, mikrovalna iznad, pa vrata do vrha.
          const th = (config.ceilingHeight ?? 2600) - base, cx = offset + w / 2;
          for (const x of [t / 2, w - t / 2]) panel('bočna stranica', 'body', [t, th, d], [offset + x, y + th / 2, d / 2]);
          for (const [label, at] of [['dno', t / 2], ['polica rerne', 600 - t / 2], ['polica mikrovalne', 1200 - t / 2], ['pregrada', 1590 - t / 2], ['strop', th - t / 2]] as const) panel(label, 'body', [w - 2 * t, t, d], [cx, y + at, d / 2]);
          panel('leđa HDF 3 mm', 'back', [w, th, 3], [cx, y + th / 2, -1.5]);
          panel('fronta donja', 'front', [w - 4, 596, t], [cx, y + 300, d + t / 2], { hinge: 'left' });
          if (th - 1592 > 150) panel('fronta gornja', 'front', [w - 4, th - 1594, t], [cx, y + 1592 + (th - 1594) / 2, d + t / 2], { hinge: 'left' });
          appliance(run, m, 'oven', [Math.min(w - 40, 595), 595, d - 30], [cx, y + 898, d / 2 + 15]);
          appliance(run, m, 'oven', [Math.min(w - 40, 595), 380, 320], [cx, y + 1392, d - 145]);
          return;
        }
        if (!upper && m.cooktop) appliance(run, m, 'hob', [Math.min(w - 40, 560), 12, Math.min(depth - 80, 490)], [offset + w / 2, base + height + 38, depth / 2 + 10]);
        if (!upper && m.microwave) appliance(run, m, 'oven', [Math.min(w - 50, 500), 300, 320], [offset + w / 2, y + height / 2, d - 150]);
        // Ugradbena perilica nema korpus: samo dekorativna fronta.
        // Samostojeci side-by-side frizider: bez korpusa i sokle.
        if (!upper && style === 'fridge' && w >= 900) { appliance(run, m, 'fridge', [Math.min(w - 7, 913), 1808, 700], [offset + w / 2, 904, 360]); return; }
        if (!upper && style === 'dishwasher') { panel('fronta perilice', 'front', [w - 4, h - 4, t], [offset + w / 2, y + h / 2, d + t / 2]); return; }
        if (upper && m.upper === 'microwave') appliance(run, m, 'oven', [Math.min(w - 50, 500), 300, 300], [offset + w / 2, y + 180, d / 2 + 15]);
        if (upper && m.upper === 'hood' && part?.tag !== 'b') appliance(run, m, 'hood', [w, 50, 300], [offset + w / 2, y - 22, d / 2]);
        for (const x of [offset + t / 2, offset + w - t / 2]) panel('bočna stranica', 'body', [t, h, d], [x, y + h / 2, d / 2]);
        panel('dno', 'body', [w - 2 * t, t, d], [offset + w / 2, y + t / 2, d / 2]);
        if (upper || !kitchen || ['fridge', 'tall'].includes(style)) panel('strop', 'body', [w - 2 * t, t, d], [offset + w / 2, y + h - t / 2, d / 2]);
        else for (const z of [50, d - 50]) panel('vezna letva', 'body', style === 'sink' ? [w - 2 * t, 80, t] : [w - 2 * t, t, 100], [offset + w / 2, y + h - t / 2, z]);
        if (!['sink', 'oven', 'fridge', 'drawers'].includes(kind)) {
          const shelves = kind === 'tall' ? 4 : upper || kitchen ? 1 : config.shelves ?? 3;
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
          for (let i = 0; i < 2; i++) panel('klizna vrata', 'front', [w / 2 + 15, h - 4, t], [offset + w * (0.25 + i * 0.5), y + h / 2, d + t / 2 + i * (t + 4)], { motion: 'sliding', motionSign: i ? 0 : 1 });
        } else if (!['open', 'oven', 'fridge'].includes(kind)) {
          const doors = w > 600 ? 2 : 1, dw = (w - (doors + 1) * 2) / doors;
          const rows = kind === 'tall' ? 2 : 1;
          for (let row = 0; row < rows; row++) for (let i = 0; i < doors; i++) {
            const selected = upper ? m.upperHinge : m.hinge;
            const hinge = selected && selected !== 'auto' ? (i === 0 ? selected : selected === 'left' ? 'right' : 'left') : i ? 'right' : 'left';
            panel('fronta', 'front', [dw, h / rows - 4, t], [offset + 2 + dw / 2 + i * (dw + 2), y + (row + 0.5) * h / rows, d + t / 2], { hinge });
          }
        }
        if (!upper && kind === 'oven') {
          // Otvor za rernu zavrsava ispod gornjih letvi; mjere provjeriti u shemi aparata.
          const opening = Math.min(h - t - 66, 600), top = h - t - opening;
          panel('oslonac rerne', 'body', [w - 2 * t, t, d - 20], [offset + w / 2, y + top - t / 2, d / 2]);
          panel('maska ispod rerne', 'front', [w - 4, top - 4, t], [offset + w / 2, y + top / 2, d + t / 2]);
          appliance(run, m, 'oven', [Math.min(w - 40, 600), opening, d - 30], [offset + w / 2, y + top + opening / 2, d / 2 + 10]);
        }
        if (!upper && kind === 'fridge') appliance(run, m, 'fridge', [w - 40, 1950, d - 30], [offset + w / 2, y + 1000, d / 2 + 10]);
        // Iznad frizidera: polica i vratasca do vrha kolone, da nema otvorene rupe.
        const above = y + h - (y + 1980);
        if (!upper && kind === 'fridge' && above > 150) {
          panel('pregrada iznad frižidera', 'body', [w - 2 * t, t, d], [offset + w / 2, y + 1980 + t / 2, d / 2]);
          panel('vratašca iznad frižidera', 'front', [w - 4, above - 2, t], [offset + w / 2, y + 1980 + above / 2, d + t / 2], { hinge: 'left' });
        }
      };
      build(false);
      if (kitchen && config.uppers) {
        const top = Math.min(480, (config.ceilingHeight ?? 2600) - 2060);
        if (config.upperSplit && top >= 300) { build(true, m.upper === 'hood' ? { h: 360, d: 320, y: 1690, tag: 'a' } : { h: 600, d: 320, y: 1450, tag: 'a' }); build(true, { h: top, d: 580, y: 2050, tag: 'b' }); }
        else if (m.upper === 'hood') build(true, { h: 480, d: 320, y: 1690, tag: '' });
        else build(true);
      }
      if (kitchen && !['fridge', 'tall', 'ovens'].includes(style)) {
        const cuts = style === 'sink' || style === 'hob';
        top(run.id, offset, offset + w, cuts ? `otvor za ${MODULE_NAMES[style]} (D${index + 1}) prema šablonu` : '');
        if (cuts) appliance(run, m, style as 'sink' | 'hob', [Math.min(w - 80, 520), style === 'sink' ? 200 : 12, Math.min(depth - 80, style === 'sink' ? 420 : 460)], [offset + w / 2, base + height + 38, depth / 2 + 10]);
        add(run, m.id, `D${index + 1} · sokla`, 'front', [w, base - 10, t], [offset + w / 2, (base - 10) / 2, depth - 60]);
      }
      if (kitchen && ['fridge', 'tall', 'ovens'].includes(style) && !(style === 'fridge' && w >= 900)) add(run, m.id, `D${index + 1} · sokla`, 'front', [w, base - 10, t], [offset + w / 2, (base - 10) / 2, depth - 60]);
      offset += w;
    });
    const filler = run.length - offset;
    if (filler > 0.01) {
      add(run, `${run.id}-filler`, 'završna ispuna', 'front', [filler, height, t], [offset + filler / 2, base + height / 2, depth + t / 2]);
      if (kitchen) top(run.id, offset, run.length);
      if (kitchen && config.uppers) add(run, `${run.id}-filler`, 'gornja ispuna', 'front', [filler, 720, t], [offset + filler / 2, 1810, 329]);
    }
  }
  const blind = (left: boolean) => {
    const c = cornerSize(), id = left ? 'Ugao C' : 'Ugao B';
    const run = { id, position: [left ? 0 : config.length - c, 0] as [number, number], rotation: 0 };
    const build = (upper: boolean, part?: { h: number; d: number; y: number; tag: string }) => {
      const d = part?.d ?? (upper ? 320 : depth), h = part?.h ?? (upper ? 720 : height), y = part?.y ?? (upper ? 1450 : base), label = `${upper ? 'gornji slijepi' : 'donji slijepi'}${part?.tag ?? ''}`;
      // x se mjeri od slobodne strane prema uglu; lijevi ugao je zrcalna slika.
      const panel = (name: string, role: BoardRole, size: KitchenBoard['size'], [x, yy, z]: KitchenBoard['position'], extra: Partial<KitchenBoard> = {}) =>
        add(run, id, `${label} · ${name}`, role, size, [left ? c - x : x, yy, z], extra);
      for (const x of [t / 2, c - t / 2]) panel('bočna stranica', 'body', [t, h, d], [x, y + h / 2, d / 2]);
      panel('dno', 'body', [c - 2 * t, t, d], [c / 2, y + t / 2, d / 2]);
      if (upper) panel('strop', 'body', [c - 2 * t, t, d], [c / 2, y + h - t / 2, d / 2]);
      else for (const z of [50, d - 50]) panel('vezna letva', 'body', [c - 2 * t, t, 100], [c / 2, y + h - t / 2, z]);
      panel('polica', 'body', [c - 2 * t, t, d - 20], [c / 2, y + h / 2, d / 2]);
      panel('leđa HDF 3 mm', 'back', [c, h, 3], [c / 2, y + h / 2, -1.5]);
      const zone = c - d - BLENDA;
      panel('fronta (šarka 165°)', 'front', [zone - 4, h - 4, t], [zone / 2, y + h / 2, d + t / 2], { hinge: left ? 'right' : 'left' });
      panel('blenda A', 'front', [BLENDA, h, t], [zone + BLENDA / 2, y + h / 2, d + t / 2]);
      const back = Math.min(BLENDA, sideStart(config) - d) - t;
      if (back > 0) panel('blenda B', 'front', [t, h, back], [c - d - t / 2, y + h / 2, d + t + back / 2]);
    };
    build(false);
    // Sokla u uglu spaja red A sa soklom okomitog reda.
    const foot = base - 10, face = depth - 60, meet = c - face - t / 2;
    const plinth = (name: string, size: KitchenBoard['size'], x: number, z: number) => add(run, id, `donji slijepi · ${name}`, 'front', size, [left ? c - x : x, foot / 2, z]);
    plinth('sokla', [meet, foot, t], meet / 2, face);
    plinth('sokla povrat', [t, foot, sideStart(config) - face - t / 2], c - face, (face + t / 2 + sideStart(config)) / 2);
    if (!config.uppers) return;
    const top = Math.min(480, (config.ceilingHeight ?? 2600) - 2060);
    const levels = config.upperSplit && top >= 300 ? [{ h: 600, d: 320, y: 1450, tag: ' a' }, { h: top, d: 580, y: 2050, tag: ' b' }] : [{ h: 720, d: 320, y: 1450, tag: '' }];
    for (const level of levels) {
      build(true, level);
      const { h, d, y, tag } = level;
    // Gornji red okomitog zida: uski element izmedju slijepog korpusa i prvog elementa reda.
    const from = d + BLENDA, w = sideStart(config) - from, side = config.sideLength ?? 2400;
    const narrow = left ? { id, position: [0, side] as [number, number], rotation: Math.PI / 2 } : { id, position: [config.length, from] as [number, number], rotation: -Math.PI / 2 };
    const x0 = left ? side - from - w : 0;
    if (w < 100) continue; // duboki red: redovi okomitog zida pocinju odmah iza blende
      const panel = (name: string, role: BoardRole, size: KitchenBoard['size'], pos: KitchenBoard['position']) => add(narrow, id, `gornji uski${tag} · ${name}`, role, size, pos);
    for (const x of [x0 + t / 2, x0 + w - t / 2]) panel('bočna stranica', 'body', [t, h, d], [x, y + h / 2, d / 2]);
    panel('dno', 'body', [w - 2 * t, t, d], [x0 + w / 2, y + t / 2, d / 2]);
    panel('strop', 'body', [w - 2 * t, t, d], [x0 + w / 2, y + h - t / 2, d / 2]);
    panel('leđa HDF 3 mm', 'back', [w, h, 3], [x0 + w / 2, y + h / 2, -1.5]);
    panel('fronta', 'front', [w - 4, h - 4, t], [x0 + w / 2, y + h / 2, d + t / 2]);
    }
  };
  if (config.kind === 'l' || config.kind === 'u') {
    const c = cornerSize(), lengthOf = (id: string) => runs.find(r => r.id === id)?.length ?? 0;
    blind(false); top('A', lengthOf('A'), lengthOf('A') + c);
    top('B', counterDepth - sideStart(config), 0);
    if (config.kind === 'u') {
      blind(true); top('A', -c, 0);
      top('C', lengthOf('C'), lengthOf('C') + sideStart(config) - counterDepth);
    }
  }
  if (kitchen && config.handle && config.handle !== 'bar') for (const b of result.boards) {
    if (b.role !== 'front' || !b.label.includes('fronta') || b.position[1] > base + height) continue;
    b.handle = config.handle;
    // Gola: fronta pod radnom plocom je niza za profil.
    if (config.handle === 'gola') {
      b.size = [b.size[0], b.size[1] - GOLA_GAP, b.size[2]];
      b.position = [b.position[0], b.position[1] - GOLA_GAP / 2, b.position[2]];
      if (b.length >= b.width && b.length === b.size[1] + GOLA_GAP) b.length -= GOLA_GAP; else b.width -= GOLA_GAP;
    }
  }
  if (kitchen) for (const run of runs) {
    const merged: { from: number; to: number; notes: string[] }[] = [];
    for (const piece of (tops.get(run.id) ?? []).sort((a, b) => a.from - b.from)) {
      const last = merged[merged.length - 1];
      if (last && piece.from - last.to < 0.01) { last.to = Math.max(last.to, piece.to); if (piece.note) last.notes.push(piece.note); }
      else merged.push({ from: piece.from, to: piece.to, notes: piece.note ? [piece.note] : [] });
    }
    // Otok: 300 mm prepusta za sjedenje, leđna obloga i bokovi do poda.
    if (run.id === 'O') {
      for (const m of merged) add(run, 'O-counter', 'radna ploča otoka · prepust 300', 'counter', [m.to - m.from + 40, 38, counterDepth + 300], [(m.from + m.to) / 2, base + height + 19, (counterDepth - 300) / 2]);
      add(run, 'O-back', 'otok · leđna obloga', 'front', [run.length, height, t], [run.length / 2, base + height / 2, -t / 2 - 3]);
      for (const x of [-t / 2, run.length + t / 2]) add(run, 'O-side', 'otok · bočna obloga', 'front', [t, base + height, depth + t + 3], [x, (base + height) / 2, (depth - t - 3) / 2]);
      for (let i = 0, n = Math.floor(run.length / 600); i < n; i++) appliance(run, { id: `O-stool-${i}`, width: 380 }, 'stool', [380, 650, 380], [((i + 0.5) * run.length) / n, 325, -420]);
      continue;
    }
    for (const m of merged) if (m.to - m.from >= 100)
      add(run, `${run.id}-counter`, ['radna ploča', ...m.notes].join(' · '), 'counter', [m.to - m.from, 38, counterDepth], [(m.from + m.to) / 2, base + height + 19, counterDepth / 2]);
  }
  return result;
}

function addSpecialBoard(result: FurnitureDrawing, moduleId: string, label: string, role: BoardRole, size: KitchenBoard['size'], position: KitchenBoard['position'], extra: Partial<KitchenBoard> = {}) {
  const thickness = role === 'back' ? 3 : 18;
  const length = size[1] > thickness && (size[0] === thickness || size[2] === thickness) ? size[1] : size[0];
  const width = size[0] === thickness ? size[2] : size[2] === thickness ? size[0] : size[2];
  result.boards.push({ id: `board-${result.boards.length}`, moduleId, label, role, length, width, thickness, size, position,
    edge: role === 'front' ? { uSmjeruGoda: 2, kontraSmjeraGoda: 2 } : role === 'body' ? { uSmjeruGoda: 1, kontraSmjeraGoda: 0 } : { uSmjeruGoda: 0, kontraSmjeraGoda: 0 }, ...extra });
}

function slopeData(leftHeight: number, rightHeight: number, width: number) {
  return { leftHeight, rightHeight, angle: Math.atan(Math.abs(rightHeight - leftHeight) / width) * 180 / Math.PI };
}

export function drawUnderstairs(config: KitchenConfig, runs: FurnitureRun[]): FurnitureDrawing {
  const result: FurnitureDrawing = { boards: [], appliances: [] }, run = runs[0];
  if (!run) return result;
  const t = 18, depth = config.depth ?? 600, high = config.height ?? 2400, low = config.minHeight ?? 900;
  const heightAt = (x: number) => high - (high - low) * x / config.length;
  let offset = 0;
  run.modules.forEach((module, index) => {
    const w = module.width, name = `A · S${index + 1}`, left = heightAt(offset), right = heightAt(offset + w);
    const panel = (label: string, role: BoardRole, size: KitchenBoard['size'], position: KitchenBoard['position'], extra: Partial<KitchenBoard> = {}) => addSpecialBoard(result, module.id, `${name} · ${label}`, role, size, position, extra);
    for (const x of [offset + t / 2, offset + w - t / 2]) {
      const h = heightAt(x);
      panel('bočna stranica', 'body', [t, h, depth], [x, h / 2, depth / 2]);
    }
    panel('dno', 'body', [w - 2 * t, t, depth], [offset + w / 2, t / 2, depth / 2]);
    const backSlope = slopeData(left, right, w);
    panel(`leđa HDF 3 mm · kosi rez ${backSlope.angle.toFixed(1)}° · L ${Math.round(left)} / D ${Math.round(right)} mm`, 'back', [w, Math.max(left, right), 3], [offset + w / 2, Math.max(left, right) / 2, -1.5], { slope: backSlope });
    const style = module.style ?? 'doors';
    if (style !== 'drawers') {
      const shelfY = Math.max(t + 50, Math.min(left, right) / 2);
      panel('polica', 'body', [w - 2 * t, t, depth - 20], [offset + w / 2, shelfY, depth / 2]);
    }
    if (style === 'doors') {
      const doors = w > 600 ? 2 : 1, dw = (w - (doors + 1) * 2) / doors;
      for (let i = 0; i < doors; i++) {
        const x = offset + 2 + i * (dw + 2), hL = heightAt(x) - 4, hR = heightAt(x + dw) - 4;
        const slope = slopeData(hL, hR, dw), stock = Math.max(hL, hR);
        panel(`fronta · kosi rez ${slope.angle.toFixed(1)}° · L ${Math.round(hL)} / D ${Math.round(hR)} mm`, 'front', [dw, stock, t], [x + dw / 2, stock / 2, depth + t / 2], { slope, hinge: module.hinge && module.hinge !== 'auto' ? module.hinge : i ? 'right' : 'left' });
      }
    } else if (style === 'drawers') {
      const count = module.drawers ?? 3, usable = Math.min(left, right) - 4, row = usable / count, drawerDepth = depth - 70, inside = w - 2 * t - 26;
      for (let i = 0; i < count; i++) {
        const yy = (i + 0.5) * row, group = `${module.id}-drawer-${i}`, motion = { motion: 'drawer' as const, motionGroup: group };
        panel(`ladica ${i + 1} · fronta`, 'front', [w - 4, row - 4, t], [offset + w / 2, yy, depth + t / 2], motion);
        for (const x of [offset + w / 2 - inside / 2 + t / 2, offset + w / 2 + inside / 2 - t / 2]) panel(`ladica ${i + 1} · stranica`, 'body', [t, Math.min(row - 50, 180), drawerDepth], [x, yy - 10, depth / 2], motion);
        for (const z of [depth / 2 - drawerDepth / 2 + t / 2, depth / 2 + drawerDepth / 2 - t / 2]) panel(`ladica ${i + 1} · vezna stranica`, 'body', [inside - 2 * t, Math.min(row - 50, 180), t], [offset + w / 2, yy - 10, z], motion);
        panel(`ladica ${i + 1} · dno`, 'body', [inside - 2 * t, t, drawerDepth - 2 * t], [offset + w / 2, yy - Math.min(row - 50, 180) / 2, depth / 2], motion);
      }
      const bottom = usable + 2, hL = left - bottom, hR = right - bottom;
      if (Math.max(hL, hR) > 2) {
        const slope = slopeData(Math.max(2, hL), Math.max(2, hR), w - 4), stock = Math.max(hL, hR);
        panel(`kosa gornja fronta · kosi rez ${slope.angle.toFixed(1)}°`, 'front', [w - 4, stock, t], [offset + w / 2, bottom + stock / 2, depth + t / 2], { slope });
      }
    }
    offset += w;
  });
  return result;
}

export function drawCeilingWardrobe(config: KitchenConfig, runs: FurnitureRun[]): FurnitureDrawing {
  const result: FurnitureDrawing = { boards: [], appliances: [] }, run = runs[0];
  if (!run) return result;
  const t = 18, h = config.height ?? 2400, depth = config.depth ?? 600;
  let offset = 0;
  run.modules.forEach((module, index) => {
    const w = module.width, name = `A · O${index + 1}`;
    const panel = (label: string, role: BoardRole, size: KitchenBoard['size'], position: KitchenBoard['position'], extra: Partial<KitchenBoard> = {}) => addSpecialBoard(result, module.id, `${name} · ${label}`, role, size, position, extra);
    for (const x of [offset + t / 2, offset + w - t / 2]) panel('bočna stranica', 'body', [t, h, depth], [x, h / 2, depth / 2]);
    for (const y of [t / 2, h - t / 2]) panel(y === t / 2 ? 'dno' : 'strop', 'body', [w - 2 * t, t, depth], [offset + w / 2, y, depth / 2]);
    panel('leđa HDF 3 mm', 'back', [w, h, 3], [offset + w / 2, h / 2, -1.5]);
    const interior = module.interior ?? 'shelves';
    if (interior === 'shelves') for (let i = 1; i <= (config.shelves ?? 3); i++) panel('polica', 'body', [w - 2 * t, t, depth - 20], [offset + w / 2, t + (h - 2 * t) * i / ((config.shelves ?? 3) + 1), depth / 2]);
    if (interior === 'hanging') panel('gornja polica', 'body', [w - 2 * t, t, depth - 20], [offset + w / 2, h - 350, depth / 2]);
    if (interior === 'drawers') {
      const count = module.drawers ?? 3, row = 220, drawerDepth = depth - 70, inside = w - 2 * t - 26;
      for (let i = 0; i < count; i++) {
        const yy = t + (i + 0.5) * row, group = `${module.id}-drawer-${i}`, motion = { motion: 'drawer' as const, motionGroup: group };
        panel(`unutrašnja ladica ${i + 1} · fronta`, 'front', [w - 2 * t - 4, row - 4, t], [offset + w / 2, yy, depth - 30], motion);
        for (const x of [offset + w / 2 - inside / 2 + t / 2, offset + w / 2 + inside / 2 - t / 2]) panel(`unutrašnja ladica ${i + 1} · stranica`, 'body', [t, 160, drawerDepth], [x, yy, depth / 2], motion);
        for (const z of [depth / 2 - drawerDepth / 2 + t / 2, depth / 2 + drawerDepth / 2 - t / 2]) panel(`unutrašnja ladica ${i + 1} · vezna stranica`, 'body', [inside - 2 * t, 160, t], [offset + w / 2, yy, z], motion);
        panel(`unutrašnja ladica ${i + 1} · dno`, 'body', [inside - 2 * t, t, drawerDepth - 2 * t], [offset + w / 2, yy - 80, depth / 2], motion);
      }
      panel('polica iznad ladica', 'body', [w - 2 * t, t, depth - 20], [offset + w / 2, t + count * row + 20, depth / 2]);
    }
    const hinge = module.hinge && module.hinge !== 'auto' ? module.hinge : index % 2 ? 'right' : 'left';
    panel('fronta', 'front', [w - 4, h - 4, t], [offset + w / 2, h / 2, depth + t / 2], { hinge });
    offset += w;
  });
  return result;
}

// Runs share the same panel construction; returns start beyond the main worktop.
export function generateFurnitureBoards(config: KitchenConfig): KitchenBoard[] {
  return drawFurniture(config, createLayout(config)).boards;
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
    const edgeLengths: Part['edgeLengths'] = board.slope ? { D1: board.slope.leftHeight, D2: board.slope.rightHeight, Š1: board.width, Š2: Math.hypot(board.width, board.slope.rightHeight - board.slope.leftHeight) } : undefined;
    const slopeKey = board.slope ? `${board.slope.leftHeight}:${board.slope.rightHeight}:${board.slope.angle.toFixed(4)}` : '';
    const key = `${material}:${board.role}:${board.thickness}:${board.length}:${board.width}:${board.edge.uSmjeruGoda}:${board.edge.kontraSmjeraGoda}:${slopeKey}`;
    const existing = grouped.get(key);
    if (existing) {
      existing.quantity++;
      if (!existing.notes?.includes(board.label)) existing.notes += `; ${board.label}`;
    } else grouped.set(key, { id: board.id, length: board.length, width: board.width, quantity: 1,
      material, materialName, panelRole: board.role, edgeBanding: { ...board.edge }, edgeLengths, notes: board.label });
  }
  return [...grouped.values()];
}

export function kitchenProject(config: KitchenConfig, parts: Part[]): Omit<Project, 'id' | 'createdAt' | 'updatedAt' | 'isFavorite'> {
  return { name: `${FURNITURE_NAMES[config.kind ?? 'straight']} ${config.length} mm`, description: `Idejni nacrt; korpus/fronte 18 mm; HDF leđa 3 mm.${config.kind === 'understairs' ? ' Kosi paneli imaju označen ugao; plan rezanja koristi pravougaoni obrub.' : ''} Provjeriti spojeve, okove i konačne mjere prije rezanja.`, parts,
    settings: { sheetLength: 2800, sheetWidth: 2070, defaultMaterial: config.body, defaultMaterialName: config.bodyName } };
}