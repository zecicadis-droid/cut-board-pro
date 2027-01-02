import type { KitchenConfig } from './kitchen';

export type WallId = 'A' | 'B' | 'C' | 'D';
export type OpeningKind = 'window' | 'door';
export interface Opening { wall: WallId; pos: number } // mm od lijevog kraja zida, gledano iznutra
export interface RoomSpec { width: number; depth: number; height: number; window: Opening; door: Opening }
export const OPENING = { window: { w: 1200, h: 1200, y: 900 }, door: { w: 900, h: 2050, y: 0 } };
export const WALL_THICKNESS = 200;

// Zid A je iza reda A. Kod L kuhinje red B mora lezati na zidu B, pa se prostorija poravnava udesno.
export function roomOf(config: KitchenConfig) {
  const saved = config.room;
  const width = Math.max(saved?.width ?? Math.max(config.length + 1200, 3600), config.length);
  const depth = Math.max(saved?.depth ?? 3400, config.sideLength && ['l', 'u'].includes(config.kind ?? '') ? config.sideLength : 1500);
  const x0 = config.kind === 'l' ? config.length - width : 0;
  return { width, depth, height: saved?.height ?? config.ceilingHeight ?? 2600, x0, window: saved?.window ?? { wall: 'D' as WallId, pos: 900 }, door: saved?.door ?? { wall: 'C' as WallId, pos: 400 } };
}
export type Room = ReturnType<typeof roomOf>;
export const wallLength = (room: { width: number; depth: number }, wall: WallId) => (wall === 'A' || wall === 'C' ? room.width : room.depth);
export const clampOpening = (room: { width: number; depth: number }, kind: OpeningKind, o: Opening): Opening =>
  ({ wall: o.wall, pos: Math.round(Math.max(0, Math.min(o.pos, wallLength(room, o.wall) - OPENING[kind].w))) });
