import type { AdditionalCost } from '@/types';
import { Button } from '@/components/ui/button';
import { Wrench, Save } from 'lucide-react';
export function HardwareEstimate({ costs, onApply }: { costs: AdditionalCost[]; onApply: () => void }) {
  return <section className="py-5 border-y border-border space-y-3"><div className="flex flex-wrap items-center justify-between gap-3"><h2 className="font-semibold flex items-center gap-2"><Wrench className="h-5 w-5 text-primary" />Proračun okova</h2><Button variant="outline" size="sm" onClick={onApply}><Save />Primijeni u predračun</Button></div><div className="grid sm:grid-cols-2 gap-x-8">{costs.map(c=><div key={c.id} className="flex justify-between gap-3 border-b border-border py-2 text-sm"><span>{c.name}</span><span className="shrink-0 tabular-nums font-medium">{c.quantity} · {c.total.toFixed(2)} KM</span></div>)}</div><p className="text-xs text-muted-foreground">Procjena za planiranje: šarke po vratima 2 do 900 mm, 3 do 1600 mm, 4 do 2100 mm, zatim 5. Ugaone i teške fronte provjeriti prema proizvođaču; klizni sistemi su kompleti. Cijene okova postavite na početnoj stranici.</p></section>;
}
