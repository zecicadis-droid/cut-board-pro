import type { EdgeBanding, EdgePolicy, Part } from '@/types';
import { DEFAULT_EDGE_POLICY, EDGE_SIDES, EDGE_THICKNESSES, resolveEdges, summarizeEdges, edgePriceKey } from '@/lib/edge-banding';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

export function EdgePolicyControls({ value = DEFAULT_EDGE_POLICY, onChange }: { value?: EdgePolicy; onChange: (value: EdgePolicy) => void }) {
  return <div className="space-y-3"><h3 className="font-semibold">Debljina kant trake</h3>{(['frontThickness', 'bodyThickness'] as const).map(key => <div key={key} className="grid grid-cols-[minmax(0,1fr)_100px] gap-3 items-center"><Label htmlFor={`edge-${key}`}>{key === 'frontThickness' ? 'Vidljive ivice / fronte' : 'Nevidljive ivice / korpus i police'}</Label><Select value={String(value[key])} onValueChange={v => onChange({ ...value, [key]: Number(v) })}><SelectTrigger id={`edge-${key}`}><SelectValue /></SelectTrigger><SelectContent>{EDGE_THICKNESSES.map(t => <SelectItem key={t} value={String(t)}>{t} mm</SelectItem>)}</SelectContent></Select></div>)}</div>;
}

export function EdgeSideControls({ part, policy, onChange }: { part: Part; policy?: EdgePolicy; onChange: (band: EdgeBanding) => void }) {
  const resolved = resolveEdges(part, policy);
  return <div className="space-y-3">{EDGE_SIDES.map(side => {
    const edge = resolved.find(e => e.side === side);
    return <div key={side} className="space-y-1"><div className="grid grid-cols-[minmax(0,1fr)_110px] gap-2 items-center"><Label htmlFor={`band-${side}`}>{side} · {side.startsWith('D') ? 'U smijeru goda' : 'Kontra smijera goda'}</Label><Select value={edge ? String(edge.thickness) : 'none'} onValueChange={v => {
      const initialSides = Object.fromEntries(EDGE_SIDES.map(s => { const current = resolved.find(e => e.side === s); return [s, current ? { thickness: current.thickness, decor: current.decor } : null]; }));
      const sides = { ...initialSides, [side]: v === 'none' ? null : { thickness: Number(v), decor: edge?.decor } } as EdgeBanding['sides'];
      const count = (a: typeof side, b: typeof side) => Number(sides?.[a] != null) + Number(sides?.[b] != null);
      onChange({ ...part.edgeBanding, sides, uSmjeruGoda: count('D1', 'D2') as 0 | 1 | 2, kontraSmjeraGoda: count('Š1', 'Š2') as 0 | 1 | 2 } as EdgeBanding);
    }}><SelectTrigger id={`band-${side}`}><SelectValue /></SelectTrigger><SelectContent><SelectItem value="none">Bez kanta</SelectItem>{EDGE_THICKNESSES.map(t => <SelectItem key={t} value={String(t)}>{t} mm</SelectItem>)}</SelectContent></Select></div>{edge && <Input aria-label={`Dekor kanta ${side}`} value={part.edgeBanding.sides?.[side]?.decor ?? ''} placeholder={part.materialName || part.material} onChange={e => onChange({ ...part.edgeBanding, sides: { ...part.edgeBanding.sides, [side]: { thickness: edge.thickness, decor: e.target.value } } })} />}</div>;
  })}</div>;
}

export function EdgeSummary({ parts, policy, prices, fallback = 0, onPriceChange }: { parts: Part[]; policy?: EdgePolicy; prices?: Record<string, number>; fallback?: number; onPriceChange?: (key: string, value: number | undefined) => void }) {
  const groups = summarizeEdges(parts, policy, prices, fallback);
  if (!groups.length) return null;
  return <section className="py-4 border-t border-border space-y-3" aria-label="Rezime kant trake"><h3 className="font-semibold">Rezime kant trake</h3>{groups.map(g => <div key={edgePriceKey(g.decor, g.thickness)} className="text-sm flex flex-wrap justify-between gap-2"><div className="min-w-0 flex-1"><p className="break-words">{g.decor}</p><p className="text-muted-foreground">{g.thickness} mm · {g.meters.toFixed(2)} m{prices && ` · ${g.total.toFixed(2)} KM`}</p></div>{onPriceChange && <div className="w-24"><Label className="text-xs" htmlFor={`edge-price-${edgePriceKey(g.decor, g.thickness)}`}>KM/m</Label><Input id={`edge-price-${edgePriceKey(g.decor, g.thickness)}`} type="number" min="0" step="0.01" value={prices?.[edgePriceKey(g.decor, g.thickness)] ?? ''} placeholder={String(g.pricePerMeter)} onChange={e => onPriceChange(edgePriceKey(g.decor, g.thickness), e.target.value === '' ? undefined : Math.max(0, Number(e.target.value)))} /></div>}</div>)}<p className="text-sm font-semibold">Ukupno: {groups.reduce((s, g) => s + g.meters, 0).toFixed(2)} m</p></section>;
}