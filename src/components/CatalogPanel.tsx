import { useState, type ReactNode } from 'react';
import { fitRun, validateLayout, type FurnitureRun, type KitchenConfig, type KitchenModule } from '@/lib/kitchen';

type Item = { id: string; tab: string; name: string; width?: number; patch: Partial<KitchenModule>; art: 'door' | 'doors' | 'drawers' | 'open' | 'sink' | 'oven' | 'hob' | 'tall' };
const ITEMS: Item[] = [
  { id: 'd1', tab: 'Donji', name: 'Donji s 1 vratima', width: 450, patch: { style: 'doors' }, art: 'door' },
  { id: 'd2', tab: 'Donji', name: 'Donji s 2 vrata', width: 800, patch: { style: 'doors' }, art: 'doors' },
  { id: 'l', tab: 'Donji', name: 'Ladičar', width: 600, patch: { style: 'drawers' }, art: 'drawers' },
  { id: 'o', tab: 'Donji', name: 'Otvorene police', width: 400, patch: { style: 'open' }, art: 'open' },
  { id: 's', tab: 'Donji', name: 'Sudoper', width: 800, patch: { style: 'sink' }, art: 'sink' },
  { id: 'r', tab: 'Donji', name: 'Ugradbena rerna', width: 600, patch: { style: 'oven' }, art: 'oven' },
  { id: 'p', tab: 'Donji', name: 'Ploča za kuhanje', width: 600, patch: { style: 'hob' }, art: 'hob' },
  { id: 'pp', tab: 'Donji', name: 'Ugradbena perilica', width: 600, patch: { style: 'dishwasher' }, art: 'oven' },
  { id: 'gh', tab: 'Gornji', name: 'Ugradbena napa', patch: { upper: 'hood' }, art: 'hob' },
  { id: 'gm', tab: 'Gornji', name: 'Mikrovalna', patch: { upper: 'microwave' }, art: 'oven' },
  { id: 'gv', tab: 'Gornji', name: 'Gornji s vratima', patch: { upper: 'doors' }, art: 'doors' },
  { id: 'go', tab: 'Gornji', name: 'Gornji otvoreni', patch: { upper: 'open' }, art: 'open' },
  { id: 'gs', tab: 'Gornji', name: 'Staklena vitrina', patch: { upper: 'vitrine' }, art: 'doors' },
  { id: 'gn', tab: 'Gornji', name: 'Bez gornjeg', patch: { upper: 'none' }, art: 'door' },
  { id: 'f', tab: 'Visoki', name: 'Kolona za frižider', width: 600, patch: { style: 'fridge' }, art: 'tall' },
  { id: 'fs', tab: 'Visoki', name: 'Samostojeći frižider', width: 920, patch: { style: 'fridge', upper: 'none' }, art: 'tall' },
  { id: 'v', tab: 'Visoki', name: 'Visoka ostava', width: 600, patch: { style: 'tall' }, art: 'tall' },
];
const PATHS: Record<Item['art'], string> = {
  door: 'M8 4h24v40H8zM27 20v8', doors: 'M4 4h32v40H4zM20 4v40M16 20v8M24 20v8', drawers: 'M6 4h28v40H6zM6 17h28M6 31h28M16 10h8M16 24h8M16 38h8',
  open: 'M6 4h28v40H6zM6 17h28M6 31h28', sink: 'M4 14h32v30H4zM10 14v6h20v-6M20 14V6h6', oven: 'M6 4h28v40H6zM6 14h28M11 20h18v18H11zM13 9h4M23 9h4',
  hob: 'M4 16h32v28H4zM8 10h24v6H8zM13 13h3M24 13h3', tall: 'M10 2h20v44H10zM10 30h20M26 18v8M26 33v6',
};

export default function CatalogPanel({ config, runs, onChange, onError, children }: { config: KitchenConfig; runs: FurnitureRun[]; onChange: (r: FurnitureRun[]) => void; onError: (m: string) => void; children: ReactNode }) {
  const [tab, setTab] = useState('Donji');
  const [query, setQuery] = useState('');
  const [runId, setRunId] = useState('A');
  const [target, setTarget] = useState(-1);
  const run = runs.find(r => r.id === runId) ?? runs[0];
  const kitchen = !config.kind || ['straight', 'l', 'u', 'parallel'].includes(config.kind);
  const items = ITEMS.filter(i => (kitchen || ['door', 'doors', 'drawers', 'open'].includes(i.art) && i.tab === 'Donji') && (query ? i.name.toLowerCase().includes(query.toLowerCase()) : i.tab === tab));

  const apply = (item: Item) => {
    if (!run) return;
    const at = target < run.modules.length ? target : -1;
    if (!item.width && at < 0) return onError('Prvo izaberite element u polju „Mjesto“.');
    const width = item.width ?? run.modules[at].width;
    const id = at >= 0 ? run.modules[at].id : crypto.randomUUID();
    const placed = at >= 0 ? run.modules.map((m, i) => (i === at ? { ...m, ...item.patch, width } : m)) : [...run.modules, { id, width, ...item.patch }];
    // Ostali elementi se rastegnu ili suze da red ostane pun.
    const fitted = fitRun({ ...run, modules: placed }, id);
    const modules = fitted.modules;
    if (modules.reduce((s, m) => s + m.width, 0) > run.length + 0.5) return onError(`Nema mjesta za ${width} mm. Zamijenite neki element umjesto dodavanja.`);
    const next = runs.map(r => (r.id === run.id ? { ...r, modules } : r));
    const invalid = validateLayout(config, next);
    if (invalid) return onError(invalid);
    onChange(next);
  };
  const select = 'h-9 min-w-0 rounded-md border border-border bg-background px-2 text-xs';
  return <aside aria-label="Katalog elemenata" className="flex min-h-0 flex-col border-b border-border bg-card lg:border-b-0 lg:border-r">
    <div className="space-y-2 p-3">
      <h2 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Katalog</h2>
      <input aria-label="Pretraži katalog" placeholder="Pretraži katalog…" value={query} onChange={e => setQuery(e.target.value)} className={`${select} w-full`} />
      <div className="flex rounded-md bg-secondary p-0.5">{['Donji', 'Gornji', 'Visoki'].map(t => <button key={t} type="button" aria-pressed={tab === t} onClick={() => setTab(t)} className={`min-h-8 flex-1 rounded text-xs font-medium ${tab === t ? 'bg-card shadow-sm' : 'text-muted-foreground'}`}>{t}</button>)}</div>
      <div className="grid grid-cols-[70px_1fr] gap-2">
        <select aria-label="Red" value={run?.id} onChange={e => { setRunId(e.target.value); setTarget(-1); }} className={select}>{runs.map(r => <option key={r.id} value={r.id}>Red {r.id}</option>)}</select>
        <select aria-label="Mjesto" value={target} onChange={e => setTarget(Number(e.target.value))} className={select}><option value={-1}>Dodaj na kraj</option>{run?.modules.map((m, i) => <option key={m.id} value={i}>Zamijeni D{i + 1} ({m.width} mm)</option>)}</select>
      </div>
    </div>
    <ul className="max-h-80 min-h-0 flex-1 overflow-y-auto lg:max-h-none">{items.map(item => <li key={item.id}><button type="button" onClick={() => apply(item)} className="flex w-full items-center gap-3 border-t border-border px-3 py-2 text-left hover:bg-secondary">
      <svg aria-hidden viewBox="0 0 40 48" className="h-12 w-10 shrink-0 rounded border border-border bg-background p-0.5" fill="none" stroke="currentColor" strokeWidth="1.5"><path d={PATHS[item.art]} /></svg>
      <span className="flex-1 text-sm font-medium">{item.name}</span><span className="font-mono text-xs text-muted-foreground">{item.width ? `${item.width} mm` : ''}</span>
    </button></li>)}</ul>
    <div className="max-h-[40%] space-y-2 overflow-y-auto border-t border-border p-3"><h2 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Materijali projekta</h2>{children}</div>
  </aside>;
}
