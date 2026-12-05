import { ArrowLeft, ArrowRight, Plus, Trash2, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { isKitchen, MODULE_NAMES, STANDARD_WIDTHS, type FurnitureRun, type KitchenConfig, type KitchenModule, type ModuleStyle } from '@/lib/kitchen';

interface Props { config: KitchenConfig; runs: FurnitureRun[]; onChange: (runs: FurnitureRun[]) => void; onReset: () => void }

export default function FurnitureLayoutEditor({ config, runs, onChange, onReset }: Props) {
  const kitchen = isKitchen(config.kind);
  const change = (runId: string, id: string, updates: Partial<KitchenModule>) => onChange(runs.map(r => r.id === runId ? { ...r, modules: r.modules.map(m => m.id === id ? { ...m, ...updates } : m) } : r));
  const move = (runId: string, index: number, direction: number) => onChange(runs.map(r => {
    if (r.id !== runId) return r;
    const modules = [...r.modules], target = index + direction;
    if (target < 0 || target >= modules.length) return r;
    [modules[index], modules[target]] = [modules[target], modules[index]];
    return { ...r, modules };
  }));
  return <section id="furniture-layout" className="px-4 lg:px-6 py-5 border-b border-border space-y-5 scroll-mt-4">
    <div className="flex flex-wrap justify-between items-center gap-3"><h2 className="font-semibold text-lg">Raspored elemenata</h2><Button variant="outline" size="sm" onClick={onReset}><RotateCcw className="w-4 h-4 mr-2" />Standardni raspored</Button></div>
    {runs.map(run => {
      const remaining = Math.round((run.length - run.modules.reduce((sum, m) => sum + m.width, 0)) * 100) / 100;
      return <div key={run.id} className="space-y-3">
        <div className="flex justify-between items-center gap-2"><h3 className="font-medium">Red {run.id} <span className="text-muted-foreground font-normal text-sm">· {run.length} mm</span></h3><span className="text-xs text-muted-foreground">Ispuna {remaining} mm</span></div>
        <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-3">
          {run.modules.map((m, index) => <div key={m.id} className="border border-border rounded-lg bg-card p-3 space-y-3 min-w-0" data-module-id={m.id}>
            <div className="flex justify-between items-center"><span className="font-semibold">{run.id}{index + 1}</span><div className="flex gap-1">
              <Button variant="ghost" size="icon" className="h-9 w-9" disabled={index === 0} title="Pomjeri lijevo" aria-label={`Pomjeri ${run.id}${index + 1} lijevo`} onClick={() => move(run.id, index, -1)}><ArrowLeft className="w-4 h-4" /></Button>
              <Button variant="ghost" size="icon" className="h-9 w-9" disabled={index === run.modules.length - 1} title="Pomjeri desno" aria-label={`Pomjeri ${run.id}${index + 1} desno`} onClick={() => move(run.id, index, 1)}><ArrowRight className="w-4 h-4" /></Button>
              <Button variant="ghost" size="icon" className="h-9 w-9 text-destructive" disabled={run.modules.length === 1} title="Ukloni element" aria-label={`Ukloni ${run.id}${index + 1}`} onClick={() => onChange(runs.map(r => r.id === run.id ? { ...r, modules: r.modules.filter(item => item.id !== m.id) } : r))}><Trash2 className="w-4 h-4" /></Button>
            </div></div>
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1"><Label htmlFor={`width-${m.id}`} className="text-xs">Širina (mm)</Label><Select value={String(m.width)} onValueChange={v => change(run.id, m.id, { width: Number(v) })}><SelectTrigger id={`width-${m.id}`} className="h-11"><SelectValue /></SelectTrigger><SelectContent>{!STANDARD_WIDTHS.includes(m.width) && <SelectItem value={String(m.width)}>{Math.round(m.width * 100) / 100} mm</SelectItem>}{STANDARD_WIDTHS.map(w => <SelectItem key={w} value={String(w)} disabled={w > remaining + m.width}>{w} mm</SelectItem>)}</SelectContent></Select></div>
              <div className="space-y-1"><Label htmlFor={`style-${m.id}`} className="text-xs">{kitchen ? 'Donji element' : config.kind === 'understairs' ? 'Tip sekcije' : 'Fronta'}</Label><Select value={m.style ?? 'doors'} onValueChange={v => change(run.id, m.id, { style: v as ModuleStyle })}><SelectTrigger id={`style-${m.id}`} className="h-11"><SelectValue /></SelectTrigger><SelectContent>{Object.entries(MODULE_NAMES).filter(([style]) => (kitchen || !['sink','oven','hob','fridge','tall'].includes(style)) && (config.kind !== 'understairs' || ['doors','drawers','open'].includes(style)) && (config.kind !== 'ceiling' || style === 'doors')).map(([value, name]) => <SelectItem key={value} value={value} disabled={(['sink','oven','hob','fridge','sliding'].includes(value) && m.width < 600)}>{name}</SelectItem>)}</SelectContent></Select></div>
            </div>
            {!['drawers','sliding','open','oven','fridge'].includes(m.style ?? 'doors') && <div className="space-y-1"><Label htmlFor={`hinge-${m.id}`} className="text-xs">Šarke donjih vrata</Label><Select value={m.hinge ?? 'auto'} onValueChange={v => change(run.id, m.id, { hinge: v as KitchenModule['hinge'] })}><SelectTrigger id={`hinge-${m.id}`} className="h-11"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="auto">Standardno</SelectItem><SelectItem value="left">Lijevo</SelectItem><SelectItem value="right">Desno</SelectItem></SelectContent></Select></div>}
            {kitchen && config.uppers && !['fridge','tall'].includes(m.style ?? '') && (m.upper ?? 'doors') === 'doors' && <div className="space-y-1"><Label htmlFor={`upper-hinge-${m.id}`} className="text-xs">Šarke gornjih vrata</Label><Select value={m.upperHinge ?? 'auto'} onValueChange={v => change(run.id,m.id,{upperHinge:v as KitchenModule['upperHinge']})}><SelectTrigger id={`upper-hinge-${m.id}`} className="h-11"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="auto">Standardno</SelectItem><SelectItem value="left">Lijevo</SelectItem><SelectItem value="right">Desno</SelectItem></SelectContent></Select></div>}
            {m.style === 'drawers' && <div className="space-y-1"><Label htmlFor={`drawer-${m.id}`} className="text-xs">Broj ladica</Label><Input id={`drawer-${m.id}`} type="number" min="2" max="6" value={m.drawers ?? 3} onChange={e => { const n = Number(e.target.value); if (Number.isInteger(n) && n >= 2 && n <= 6) change(run.id, m.id, { drawers: n }); }} className="h-11" /></div>}
            {config.kind === 'ceiling' && <div className="space-y-1"><Label htmlFor={`interior-${m.id}`} className="text-xs">Unutrašnji raspored</Label><Select value={m.interior ?? 'shelves'} onValueChange={v => change(run.id, m.id, { interior: v as KitchenModule['interior'] })}><SelectTrigger id={`interior-${m.id}`} className="h-11"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="shelves">Police</SelectItem><SelectItem value="hanging">Šipka za vješalice i gornja polica</SelectItem><SelectItem value="drawers">Unutrašnje ladice i polica</SelectItem></SelectContent></Select></div>}
            {config.kind === 'ceiling' && m.interior === 'drawers' && <div className="space-y-1"><Label htmlFor={`inner-drawer-${m.id}`} className="text-xs">Broj unutrašnjih ladica</Label><Input id={`inner-drawer-${m.id}`} type="number" min="2" max="6" value={m.drawers ?? 3} onChange={e => { const n = Number(e.target.value); if (Number.isInteger(n) && n >= 2 && n <= 6) change(run.id, m.id, { drawers: n }); }} className="h-11" /></div>}
            {kitchen && config.uppers && <div className="space-y-1"><Label htmlFor={`upper-${m.id}`} className="text-xs">Gornji element</Label><Select value={['fridge','tall'].includes(m.style ?? '') ? 'none' : m.upper ?? 'doors'} disabled={['fridge','tall'].includes(m.style ?? '')} onValueChange={v => change(run.id, m.id, { upper: v as KitchenModule['upper'] })}><SelectTrigger id={`upper-${m.id}`} className="h-11"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="doors">Vrata</SelectItem><SelectItem value="open">Otvorene police</SelectItem><SelectItem value="none">Bez gornjeg elementa</SelectItem></SelectContent></Select></div>}
          </div>)}
        </div>
        <Button variant="outline" className="h-11" disabled={remaining < 300} onClick={() => onChange(runs.map(r => r.id === run.id ? { ...r, modules: [...r.modules, { id: `${r.id}-${globalThis.crypto.randomUUID()}`, width: STANDARD_WIDTHS.filter(w => w <= remaining).at(-1) ?? 300, style: 'doors', upper: 'doors', drawers: 3 }] } : r))}><Plus className="w-4 h-4 mr-2" />Dodaj element u red {run.id}</Button>
      </div>;
    })}
  </section>;
}