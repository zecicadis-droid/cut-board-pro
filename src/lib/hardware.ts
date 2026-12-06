import type { AdditionalCost } from '@/types';
import { drawFurniture, isKitchen, type KitchenConfig, type FurnitureRun } from './kitchen';

// Planning allowances, not a substitute for the selected hardware manufacturer's tables.
export const HARDWARE_NAMES = { hinges: 'Šarke s montažnim pločicama', handles: 'Ručke', runners: 'Vodilice za ladice (par)', legs: 'Nogice', shelfPins: 'Nosači polica', sliding: 'Klizni sistem (komplet)', hangers: 'Ovjes gornjih elemenata (par)', rods: 'Šipka za vješalice' };
export type HardwareKey = keyof typeof HARDWARE_NAMES;
export function hingesPerDoor(height: number) { return height <= 900 ? 2 : height <= 1600 ? 3 : height <= 2100 ? 4 : 5; }
export function estimateHardware(config: KitchenConfig, runs: FurnitureRun[], prices: Partial<Record<HardwareKey, number>> = {}): AdditionalCost[] {
  return hardwareFromBoards(drawFurniture(config, runs).boards, prices, config, runs);
}
export function estimateManualHardware(boards: ReturnType<typeof drawFurniture>['boards'], prices: Partial<Record<HardwareKey, number>> = {}) {
  return hardwareFromBoards(boards, prices);
}
function hardwareFromBoards(boards: ReturnType<typeof drawFurniture>['boards'], prices: Partial<Record<HardwareKey, number>> = {}, config?: KitchenConfig, runs: FurnitureRun[] = []): AdditionalCost[] {
  const doors = boards.filter(b => b.hinge);
  const drawers = boards.filter(b => b.role === 'front' && b.motion === 'drawer');
  const sliding = boards.filter(b => b.motion === 'sliding');
  const shelves = boards.filter(b => /· (polica|gornja polica|polica iznad ladica)$/.test(b.label)).length;
  const corners = config?.kind === 'u' ? 2 : config?.kind === 'l' ? 1 : 0;
  const kitchen = config ? isKitchen(config.kind) : false;
  const quantities: Record<HardwareKey, number> = {
    hinges: doors.reduce((sum, b) => sum + hingesPerDoor(b.size[1]), 0),
    handles: doors.length + drawers.length + sliding.length,
    runners: drawers.length,
    legs: kitchen ? runs.reduce((sum, r) => sum + r.modules.length * 4, 0) + corners * 6 : 0,
    shelfPins: (shelves + corners * (config?.uppers ? 2 : 1)) * 4,
    sliding: sliding.length / 2,
    hangers: kitchen && config?.uppers ? runs.reduce((sum, r) => sum + r.modules.filter(m => m.upper !== 'none' && !['tall', 'fridge'].includes(m.style ?? '')).length, 0) + corners : 0,
    rods: config?.kind === 'ceiling' ? runs.reduce((sum, r) => sum + r.modules.filter(m => m.interior === 'hanging').length, 0) : 0,
  };
  const categories = { hinges: 'sarke', handles: 'rucke', runners: 'ladice', legs: 'nogice', shelfPins: 'police', sliding: 'klizni_mehanizmi', hangers: 'ostalo', rods: 'ostalo' } as const;
  return (Object.keys(quantities) as HardwareKey[]).filter(key => quantities[key] > 0).map(key => ({ id: `auto-hardware-${key}`, name: HARDWARE_NAMES[key], category: categories[key], quantity: quantities[key], pricePerUnit: prices[key] ?? 0, total: quantities[key] * (prices[key] ?? 0) }));
}
export function mergeHardwareCosts(existing: AdditionalCost[], calculated: AdditionalCost[]) {
  return [...existing.filter(c => !c.id.startsWith('auto-hardware-')), ...calculated];
}
