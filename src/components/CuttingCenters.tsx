import { useState } from 'react';
import type { Part, ProjectSettings } from '@/types';
import { useLocalStorage } from '@/hooks/useLocalStorage';
import { calculateNesting } from '@/lib/nesting';
import { centerOffer, newCenter, type Center } from '@/lib/centers';

export default function CuttingCenters({ parts, settings }: { parts: Part[]; settings: ProjectSettings }) {
  const [centers, setCenters] = useLocalStorage<Center[]>('cutmaster:centers', ['Tis', 'JAF Frischeis', 'Pinoles', 'Artinvest'].map(newCenter));
  const [activeId, setActive] = useLocalStorage<string>('cutmaster:center', '');
  const [name, setName] = useState('');
  const center = centers.find(c => c.id === activeId) ?? centers[0];
  const nesting = calculateNesting(parts, settings);
  const offer = center && centerOffer(parts, nesting.sheets, settings, center);
  const update = (patch: Partial<Center>) => setCenters(list => list.map(c => (c.id === center.id ? { ...c, ...patch } : c)));
  const input = 'h-9 w-24 rounded-md border border-border bg-background px-2 text-right';
  const price = (label: string, value: number | undefined, onChange: (v: number | undefined) => void) =>
    <input type="number" min={0} step="0.01" aria-label={label} value={value ?? ''} placeholder="KM" className={input} onChange={e => onChange(e.target.value === '' ? undefined : Math.max(0, Number(e.target.value)))} />;
  return <div className="space-y-3 p-3">
    <div className="flex flex-wrap items-center gap-2">
      <select aria-label="Rezni centar" value={center?.id ?? ''} onChange={e => setActive(e.target.value)} className="h-9 rounded-md border border-border bg-background px-2">{centers.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
      <input aria-label="Naziv novog centra" placeholder="Novi centar" value={name} onChange={e => setName(e.target.value)} className="h-9 rounded-md border border-border bg-background px-2" />
      <button type="button" className="h-9 rounded-md border border-border px-3" disabled={!name.trim()} onClick={() => { const c = newCenter(name.trim()); setCenters(list => [...list, c]); setActive(c.id); setName(''); }}>Dodaj</button>
    </div>
    {center && offer && <>
      <p className="text-muted-foreground">Unesite cijene iz ponude centra. Ploče se računaju po cijelim tablama iz optimizacije.</p>
      <ul className="space-y-1">{offer.boards.map(b => <li key={b.material} className="flex flex-wrap items-center justify-between gap-2">
        <span>{b.name} · {b.sheets} tabli · {b.area.toFixed(2)} m²</span>
        <span className="flex items-center gap-2">{price(`Cijena po m²: ${b.name}`, center.boards[b.material], v => update({ boards: { ...center.boards, [b.material]: v } }))}/m²<b className="w-24 text-right font-mono">{b.total === null ? '—' : b.total.toFixed(2)}</b></span>
      </li>)}</ul>
      <ul className="space-y-1 border-t border-border pt-2">{offer.edges.map(e => <li key={e.key} className="flex flex-wrap items-center justify-between gap-2">
        <span>{e.label} · {e.metres.toFixed(1)} m</span>
        <span className="flex items-center gap-2">{price(`Cijena po metru: ${e.label}`, center.edges[e.key], v => update({ edges: { ...center.edges, [e.key]: v } }))}/m<b className="w-24 text-right font-mono">{e.total === null ? '—' : e.total.toFixed(2)}</b></span>
      </li>)}</ul>
      <p className="text-right font-semibold">Ukupno {center.name}: {offer.total.toFixed(2)} KM{offer.missing ? ` (nedostaje ${offer.missing} cijena)` : ''}</p>
    </>}
  </div>;
}
