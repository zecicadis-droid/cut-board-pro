import type { KitchenBoard } from './kitchen';

// Ručni nacrt koristi mm; x/y su donji lijevi kut fronte, z je udubljenje od zida.
export type ManualElementType = 'cabinet' | 'shelf' | 'drawer' | 'door' | 'partition';
export interface ManualElement {
  id: string;
  type: ManualElementType;
  label: string;
  x: number; y: number; z: number;
  width: number; height: number; depth: number;
  hinge?: 'left' | 'right';
}
export interface ManualPlan {
  width: number; height: number; depth: number; grid: number;
  elements: ManualElement[];
}

export const MANUAL_ELEMENT_NAMES: Record<ManualElementType, string> = {
  cabinet: 'Korpus', shelf: 'Polica', drawer: 'Ladica', door: 'Vrata', partition: 'Pregrada',
};

export function createManualPlan(): ManualPlan {
  return { width: 1200, height: 2100, depth: 600, grid: 10, elements: [{
    id: 'cabinet-1', type: 'cabinet', label: 'Korpus 1', x: 0, y: 0, z: 0, width: 1200, height: 2100, depth: 600,
  }] };
}

const containedByCabinet = (element: ManualElement, other: ManualElement) => other.type === 'cabinet' && element.type !== 'cabinet' &&
  element.x >= other.x && element.y >= other.y && element.x + element.width <= other.x + other.width && element.y + element.height <= other.y + other.height;
const intersects = (a: ManualElement, b: ManualElement) => a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y && a.z < b.z + b.depth && a.z + a.depth > b.z;

export function validateManualPlan(plan: ManualPlan) {
  const issues: Record<string, string[]> = {};
  const add = (id: string, message: string) => { issues[id] = [...(issues[id] ?? []), message]; };
  if (![plan.width, plan.height, plan.depth].every(v => Number.isFinite(v) && v > 0)) add('space', 'Dimenzije prostora moraju biti veće od nule.');
  for (const element of plan.elements) {
    if (![element.x, element.y, element.z, element.width, element.height, element.depth].every(Number.isFinite)) add(element.id, 'Sve mjere moraju biti brojevi.');
    if (element.width <= 0 || element.height <= 0 || element.depth <= 0) add(element.id, 'Širina, visina i dubina moraju biti veće od nule.');
    if (element.x < 0 || element.y < 0 || element.z < 0 || element.x + element.width > plan.width || element.y + element.height > plan.height || element.z + element.depth > plan.depth + 18) add(element.id, 'Element prelaze zadate dimenzije prostora.');
    if (element.type === 'shelf' && element.height !== 18) add(element.id, 'Polica je ploča debljine 18 mm.');
    if (element.type === 'partition' && element.width !== 18) add(element.id, 'Pregrada je ploča debljine 18 mm.');
    if (element.type === 'door' && element.depth !== 18) add(element.id, 'Vrata su ploča debljine 18 mm.');
  }
  for (const [index, a] of plan.elements.entries()) for (const b of plan.elements.slice(index + 1)) {
    if (containedByCabinet(a, b) || containedByCabinet(b, a) || !intersects(a, b)) continue;
    add(a.id, `Preklapa se s elementom ${b.label}.`); add(b.id, `Preklapa se s elementom ${a.label}.`);
  }
  return issues;
}

export function snapManualPosition(plan: ManualPlan, element: ManualElement, x: number, y: number) {
  const grid = Math.max(1, plan.grid);
  const candidates = (value: number, targets: number[]) => {
    const snapped = Math.round(value / grid) * grid;
    return targets.reduce((best, target) => Math.abs(target - value) < Math.abs(best - value) && Math.abs(target - value) <= grid / 2 ? target : best, snapped);
  };
  const others = plan.elements.filter(item => item.id !== element.id);
  const xs = [0, plan.width - element.width, ...others.flatMap(item => [item.x, item.x + item.width, item.x - element.width, item.x + item.width - element.width])];
  const ys = [0, plan.height - element.height, ...others.flatMap(item => [item.y, item.y + item.height, item.y - element.height, item.y + item.height - element.height])];
  return { x: candidates(x, xs), y: candidates(y, ys) };
}

export function createManualElement(type: ManualElementType, plan: ManualPlan, selected?: ManualElement): ManualElement {
  const id = globalThis.crypto?.randomUUID?.() ?? `element-${Date.now()}`;
  const count = plan.elements.filter(item => item.type === type).length + 1;
  const cabinet = selected?.type === 'cabinet' ? selected : plan.elements.find(item => item.type === 'cabinet');
  const base: ManualElement = { id, type, label: `${MANUAL_ELEMENT_NAMES[type]} ${count}`, x: 0, y: 0, z: 0, width: 300, height: 300, depth: Math.min(500, plan.depth) };
  if (type === 'cabinet') return { ...base, width: Math.min(600, plan.width), height: Math.min(900, plan.height), depth: plan.depth };
  if (type === 'shelf') return { ...base, x: (cabinet?.x ?? 0) + 18, y: (cabinet?.y ?? 0) + Math.round((cabinet?.height ?? 600) / 2), z: (cabinet?.z ?? 0) + 18, width: Math.max(18, (cabinet?.width ?? 336) - 36), height: 18, depth: Math.max(18, (cabinet?.depth ?? 500) - 38) };
  if (type === 'partition') return { ...base, x: (cabinet?.x ?? 0) + Math.round((cabinet?.width ?? 300) / 2), y: (cabinet?.y ?? 0) + 18, z: (cabinet?.z ?? 0) + 18, width: 18, height: Math.max(18, (cabinet?.height ?? 600) - 36), depth: Math.max(18, (cabinet?.depth ?? 500) - 38) };
  if (type === 'door') return { ...base, x: cabinet?.x ?? 0, y: cabinet?.y ?? 0, z: (cabinet?.z ?? 0) + (cabinet?.depth ?? plan.depth), width: cabinet?.width ?? 300, height: cabinet?.height ?? 600, depth: 18, hinge: 'left' };
  return { ...base, x: (cabinet?.x ?? 0) + 18, y: (cabinet?.y ?? 0) + 18, z: (cabinet?.z ?? 0) + 20, width: Math.max(50, (cabinet?.width ?? 336) - 36), height: 180, depth: Math.max(100, (cabinet?.depth ?? 500) - 90), hinge: undefined };
}

export function manualPlanToBoards(plan: ManualPlan): KitchenBoard[] {
  const boards: KitchenBoard[] = [];
  const add = (element: ManualElement, suffix: string, role: KitchenBoard['role'], size: [number, number, number], position: [number, number, number], extra: Partial<KitchenBoard> = {}) => {
    const thickness = role === 'back' ? 3 : 18;
    const length = size[1] > thickness && (size[0] === thickness || size[2] === thickness) ? size[1] : size[0];
    const width = size[0] === thickness ? size[2] : size[2] === thickness ? size[0] : size[2];
    boards.push({ id: `${element.id}-${suffix}-${boards.length}`, moduleId: element.id, label: `${element.label} · ${suffix}`, role, length, width, thickness, size, position,
      edge: role === 'front' ? { uSmjeruGoda: 2, kontraSmjeraGoda: 2 } : role === 'body' ? { uSmjeruGoda: 1, kontraSmjeraGoda: 0 } : { uSmjeruGoda: 0, kontraSmjeraGoda: 0 }, ...extra });
  };
  for (const element of plan.elements) {
    const { x, y, z, width: w, height: h, depth: d } = element;
    if (element.type === 'cabinet') {
      for (const xx of [x + 9, x + w - 9]) add(element, 'bočna stranica', 'body', [18, h, d], [xx, y + h / 2, z + d / 2]);
      for (const yy of [y + 9, y + h - 9]) add(element, yy === y + 9 ? 'dno' : 'strop', 'body', [w - 36, 18, d], [x + w / 2, yy, z + d / 2]);
      add(element, 'leđa HDF 3 mm', 'back', [w, h, 3], [x + w / 2, y + h / 2, z - 1.5]);
    } else if (element.type === 'shelf') add(element, 'polica', 'body', [w, 18, d], [x + w / 2, y + 9, z + d / 2]);
    else if (element.type === 'partition') add(element, 'pregrada', 'body', [18, h, d], [x + 9, y + h / 2, z + d / 2]);
    else if (element.type === 'door') add(element, 'fronta', 'front', [w, h, 18], [x + w / 2, y + h / 2, z + 9], { hinge: element.hinge ?? 'left' });
    else {
      const group = `${element.id}-drawer`, frontZ = z + d + 9, boxDepth = Math.max(50, d - 20), boxHeight = Math.max(50, Math.min(180, h - 30));
      add(element, 'fronta', 'front', [w, h, 18], [x + w / 2, y + h / 2, frontZ], { motion: 'drawer', motionGroup: group });
      for (const xx of [x + 9, x + w - 9]) add(element, 'stranica ladice', 'body', [18, boxHeight, boxDepth], [xx, y + h / 2, z + boxDepth / 2], { motion: 'drawer', motionGroup: group });
      for (const zz of [z + 9, z + boxDepth - 9]) add(element, 'vezna stranica ladice', 'body', [w - 36, boxHeight, 18], [x + w / 2, y + h / 2, zz], { motion: 'drawer', motionGroup: group });
      add(element, 'dno ladice', 'body', [w - 36, 18, boxDepth - 36], [x + w / 2, y + h / 2 - boxHeight / 2, z + boxDepth / 2], { motion: 'drawer', motionGroup: group });
    }
  }
  return boards;
}
