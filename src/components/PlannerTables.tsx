import CuttingCenters from '@/components/CuttingCenters';
import { useState, type ReactNode } from 'react';
import type { AdditionalCost, Part } from '@/types';
import { calculateNesting } from '@/lib/nesting';
import type { ProjectSettings } from '@/types';

const TABS = ['Krojna lista', 'Materijali', 'Okov', 'Optimizacija', 'Rezni centri', 'Upozorenja'] as const;

export default function PlannerTables({ parts, hardware, settings, warnings, actions }: { parts: Part[]; hardware: AdditionalCost[]; settings: ProjectSettings; warnings: string[]; actions: ReactNode }) {
  const [tab, setTab] = useState<(typeof TABS)[number]>('Krojna lista');
  const [open, setOpen] = useState(true);
  const groups = [...new Set(parts.map(p => p.materialName ?? p.material))].map(name => {
    const own = parts.filter(p => (p.materialName ?? p.material) === name);
    return { name, count: own.reduce((s, p) => s + p.quantity, 0), area: own.reduce((s, p) => s + (p.length * p.width * p.quantity) / 1e6, 0) };
  });
  // Nesting se racuna samo dok je kartica otvorena.
  const nesting = open && tab === 'Optimizacija' ? calculateNesting(parts, settings) : null;
  const cell = 'px-3 py-1.5';
  return <section aria-label="Tablice" className="border-t border-border bg-card">
    <div className="flex flex-wrap items-center gap-1 border-b border-border px-2 py-1">
      {TABS.map(t => <button key={t} type="button" aria-pressed={open && tab === t} onClick={() => { setTab(t); setOpen(true); }} className={`min-h-9 rounded-md px-3 text-xs font-medium ${open && tab === t ? 'bg-secondary' : 'text-muted-foreground'}`}>{t}{t === 'Upozorenja' && warnings.length ? ` (${warnings.length})` : ''}</button>)}
      <div className="ml-auto flex gap-1">{actions}<button type="button" className="min-h-9 px-2 text-xs" aria-expanded={open} onClick={() => setOpen(v => !v)}>{open ? 'Sakrij' : 'Prikaži'}</button></div>
    </div>
    {open && <div className="h-60 overflow-auto text-xs">
      {tab === 'Krojna lista' && <table className="w-full min-w-[640px] text-left">
        <thead className="sticky top-0 bg-secondary text-muted-foreground"><tr>{['Br.', 'Element', 'Materijal', 'Dužina', 'Širina', 'Kom', 'Kant: duže / kraće'].map(h => <th key={h} className={cell}>{h}</th>)}</tr></thead>
        <tbody>{parts.map((p, i) => <tr key={p.id} className="border-t border-border"><td className={cell}>{i + 1}</td><td className={`${cell} max-w-[280px] truncate`} title={p.notes}>{p.notes}</td><td className={cell}>{p.materialName}</td><td className={`${cell} font-mono`}>{p.length}</td><td className={`${cell} font-mono`}>{p.width}</td><td className={cell}>{p.quantity}</td><td className={cell}>{p.edgeBanding?.uSmjeruGoda ?? 0} / {p.edgeBanding?.kontraSmjeraGoda ?? 0} str.</td></tr>)}</tbody>
      </table>}
      {tab === 'Materijali' && <ul>{groups.map(g => <li key={g.name} className="flex justify-between border-b border-border px-3 py-2"><span>{g.name}</span><span className="font-mono">{g.count} kom · {g.area.toFixed(2)} m²</span></li>)}</ul>}
      {tab === 'Okov' && <ul>{hardware.map(h => <li key={h.id} className="flex justify-between border-b border-border px-3 py-2"><span>{h.name}</span><span className="font-mono">{h.quantity} × {h.pricePerUnit.toFixed(2)} = {h.total.toFixed(2)} KM</span></li>)}</ul>}
      {nesting && <div className="space-y-3 p-3">
        <p className="font-medium">Ploča ukupno: {nesting.totalSheets}{nesting.unplaced.length ? ` · ne staje: ${nesting.unplaced.length}` : ''}</p>
        <div className="flex flex-wrap gap-3">{nesting.sheets.map((s, i) => <figure key={i} className="w-56"><svg viewBox={`0 0 ${s.sheetLength} ${s.sheetWidth}`} className="w-full border border-border bg-background">{s.pieces.map((p, j) => <rect key={j} x={p.x} y={p.y} width={p.rotated ? p.part.width : p.part.length} height={p.rotated ? p.part.length : p.part.width} fill="#d9b98c" stroke="#6b4f2a" strokeWidth="8" />)}</svg><figcaption className="text-muted-foreground">{s.pieces[0]?.part.materialName} · {s.sheetLength} × {s.sheetWidth}</figcaption></figure>)}</div>
      </div>}
      {tab === 'Rezni centri' && <CuttingCenters parts={parts} settings={settings} />}
      {tab === 'Upozorenja' && <ul className="p-3">{warnings.length ? warnings.map(w => <li key={w} className="py-1">{w}</li>) : <li>Nema upozorenja. Mjere ipak provjerite prije rezanja.</li>}</ul>}
    </div>}
  </section>;
}
