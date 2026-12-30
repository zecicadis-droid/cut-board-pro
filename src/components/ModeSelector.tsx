import { Hammer, Home } from 'lucide-react';
import type { UserMode } from '@/hooks/useUserMode';

const CARDS = [
  { id: 'pro' as const, title: 'Profesionalac', button: 'Uđi u radionicu', icon: Hammer, hover: 'hover:border-[#f97316]', accent: 'text-[#f97316]', solid: 'bg-[#f97316]',
    text: 'Za stolare i radionice: tačne krojne liste, nesting, kalkulacija s rabatima i izvoz za mašine.', tags: ['Krojna lista', 'Nesting', 'Cijene i marža', 'DXF izvoz'] },
  { id: 'diy' as const, title: 'Uradi sam', button: 'Počni planirati', icon: Home, hover: 'hover:border-[#3b82f6]', accent: 'text-[#3b82f6]', solid: 'bg-[#3b82f6]',
    text: 'Za kupce i entuzijaste: složi namještaj u 3D, vidi cijenu i pošalji upit radionici.', tags: ['3D planer', 'Gotovi moduli', 'Procjena cijene', 'Pošalji upit'] },
];

export function ModeSelector({ mode, onSelect, compact = false }: { mode: UserMode | null; onSelect: (m: UserMode) => void; compact?: boolean }) {
  if (compact) return <div role="group" aria-label="Režim rada" className="flex rounded-lg border border-[#232735] p-0.5">
    {CARDS.map(c => <button key={c.id} type="button" aria-pressed={mode === c.id} onClick={() => onSelect(c.id)}
      className={`min-h-9 rounded-md px-3 text-xs font-semibold ${mode === c.id ? `${c.solid} text-[#0e1015]` : 'text-[#f8fafc]'}`}>{c.title}</button>)}
  </div>;
  return <div className="grid gap-4 md:grid-cols-2">
    {CARDS.map(c => <article key={c.id} className={`flex flex-col rounded-xl border border-[#232735] bg-[#161922] p-6 transition duration-150 hover:-translate-y-0.5 motion-reduce:transform-none motion-reduce:transition-none ${c.hover}`}>
      <c.icon className={`h-7 w-7 ${c.accent}`} aria-hidden />
      <h2 className="mt-3 text-2xl font-bold">{c.title}</h2>
      <p className="mt-2 text-sm text-slate-300">{c.text}</p>
      <ul className="my-4 flex flex-wrap gap-2">{c.tags.map(t => <li key={t} className="rounded border border-[#232735] px-2 py-1 font-mono text-[11px] text-slate-300">{t}</li>)}</ul>
      <button type="button" onClick={() => onSelect(c.id)} className={`mt-auto min-h-11 rounded-lg font-semibold text-[#0e1015] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${c.solid}`}>{c.button}</button>
    </article>)}
  </div>;
}
