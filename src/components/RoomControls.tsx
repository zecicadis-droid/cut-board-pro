import type { KitchenConfig } from '@/lib/kitchen';
import { clampOpening, roomOf, wallLength, type OpeningKind, type RoomSpec, type WallId } from '@/lib/room';

export default function RoomControls({ config, onChange }: { config: KitchenConfig; onChange: (c: KitchenConfig) => void }) {
  const room = roomOf(config);
  const set = (patch: Partial<RoomSpec>) => onChange({ ...config, room: { ...room, ...patch }, ceilingHeight: patch.height ?? config.ceilingHeight });
  const field = 'h-9 w-20 rounded-md border border-border bg-background px-2';
  return <details className="px-4 py-1 text-xs"><summary className="cursor-pointer py-1 font-semibold">Prostorija {room.width} × {room.depth} mm, prozor i vrata</summary>
    <div className="flex flex-wrap items-center gap-3 py-2">
      {([['width', 'Širina'], ['depth', 'Dubina'], ['height', 'Visina']] as const).map(([key, label]) => <label key={key} className="flex items-center gap-1">{label}<input type="number" step={50} defaultValue={room[key]} key={room[key]} onBlur={e => set({ [key]: Number(e.target.value) || room[key] })} className={field} /></label>)}
      {([['window', 'Prozor'], ['door', 'Vrata']] as [OpeningKind, string][]).map(([kind, label]) => <span key={kind} className="flex items-center gap-1">{label}
        <select aria-label={`${label}: zid`} value={room[kind].wall} onChange={e => set({ [kind]: clampOpening(room, kind, { ...room[kind], wall: e.target.value as WallId }) })} className="h-9 rounded-md border border-border bg-background px-2">{(['A', 'B', 'C', 'D'] as const).map(w => <option key={w} value={w}>Zid {w}</option>)}</select>
        <input type="range" aria-label={`${label}: položaj`} min={0} max={wallLength(room, room[kind].wall)} step={50} value={room[kind].pos} onChange={e => set({ [kind]: clampOpening(room, kind, { ...room[kind], pos: Number(e.target.value) }) })} className="w-28" />
      </span>)}
    </div>
  </details>;
}
