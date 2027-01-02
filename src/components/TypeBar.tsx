import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { canonical } from '@/lib/describe';
import type { KitchenConfig } from '@/lib/kitchen';
import { roomOf } from '@/lib/room';

const TYPES = [['Kuhinja', 'straight', ''], ['Plakar', 'closet', ''], ['Ormar', 'wardrobe', ''], ['Komoda', 'sideboard', ''], ['TV element', 'sideboard', '&l=1800&h=450&d=400'], ['Kupatilo', 'sideboard', '&l=800&h=600&d=460'], ['Kosi ormar', 'understairs', '']] as const;

export default function TypeBar({ config }: { config: KitchenConfig }) {
  const navigate = useNavigate();
  const [panel, setPanel] = useState<'' | 'kitchen' | 'text'>('');
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const room = roomOf(config);
  const [size, setSize] = useState({ kind: 'straight', l: '3600', s: '2400', rw: String(Math.max(room.width, 4200)), rd: '3400', rh: '2600' });
  const ask = async (body: { text?: string; image?: string }) => {
    const { data, error } = await supabase.functions.invoke('describe-furniture', { body }).catch(() => ({ data: null, error: true }));
    return !error && data?.kind ? canonical(data) : null;
  };
  const build = (opis: string) => { setPanel(''); navigate(`/?opis=${encodeURIComponent(opis)}`); };
  const photo = async (file?: File) => {
    if (!file) return;
    setBusy(true); setMessage('');
    try {
      const image = await createImageBitmap(file), k = Math.min(1, 1280 / Math.max(image.width, image.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(image.width * k); canvas.height = Math.round(image.height * k);
      canvas.getContext('2d')!.drawImage(image, 0, 0, canvas.width, canvas.height);
      const read = await ask({ image: canvas.toDataURL('image/jpeg', 0.85) });
      if (read) build(read); else setMessage('Crtež se ne može pročitati (AI servis nije podešen ili slika nije jasna).');
    } catch { setMessage('Slika se ne može otvoriti. Izaberite JPG ili PNG.'); }
    finally { setBusy(false); }
  };
  const small = 'min-h-10 rounded-lg border border-border bg-card px-3 text-xs font-semibold hover:border-primary';
  const field = 'mt-1 block h-10 w-32 rounded-lg border border-border bg-background px-2';
  return <section aria-label="Izbor namještaja" className="border-b-2 border-primary bg-card">
    <div className="flex flex-wrap items-center gap-2 px-3 py-2">
      <button type="button" className={small} aria-expanded={panel === 'text'} onClick={() => setPanel(panel === 'text' ? '' : 'text')}>✎ Iz teksta</button>
      <button type="button" className={small} onClick={() => navigate('/drawing')}>▦ 2D crtež</button>
      <label className={`${small} inline-flex cursor-pointer items-center`}>{busy ? 'Čitam…' : '📷 Slika crteža'}<input type="file" accept="image/*" className="sr-only" disabled={busy} onChange={e => { void photo(e.target.files?.[0]); e.target.value = ''; }} /></label>
      <strong className="ml-2 text-sm text-primary">Šta pravite?</strong>
      {TYPES.map(([name, kind, extra]) => {
        const active = name === 'Kuhinja' ? ['straight', 'l', 'u', 'parallel'].includes(config.kind ?? 'straight') : config.kind === kind && !extra;
        return <button key={name} type="button" aria-pressed={active} className={`min-h-11 rounded-xl border-2 px-4 text-sm font-bold ${active ? 'border-primary bg-primary text-primary-foreground' : 'border-primary/50 bg-background hover:border-primary'}`}
          onClick={() => (name === 'Kuhinja' ? setPanel(panel === 'kitchen' ? '' : 'kitchen') : navigate(`/?kind=${kind}${extra}`))}>{name}</button>;
      })}
    </div>
    {message && <p role="alert" className="px-3 pb-2 text-xs text-destructive">{message}</p>}
    {panel === 'kitchen' && <form className="flex flex-wrap items-end gap-3 border-t border-border px-3 py-3 text-xs" onSubmit={e => { e.preventDefault(); setPanel(''); navigate(`/?kind=${size.kind}&l=${size.l}&s=${size.s}&rw=${Math.max(Number(size.rw), Number(size.l))}&rd=${size.rd}&rh=${size.rh}&n=${Date.now()}`); }}>
      <label>Oblik<select className={field} value={size.kind} onChange={e => setSize({ ...size, kind: e.target.value })}><option value="straight">Ravna</option><option value="l">L</option><option value="u">U</option><option value="parallel">Paralelna</option></select></label>
      {([['l', 'Kuhinja, zid A (mm)'], ...(size.kind === 'straight' ? [] : [['s', 'Kuhinja, zid B (mm)']]), ['rw', 'Prostorija: širina'], ['rd', 'Prostorija: dubina'], ['rh', 'Visina']] as [keyof typeof size, string][]).map(([key, label]) => <label key={key}>{label}<input type="number" required min={1500} max={10000} className={field} value={size[key]} onChange={e => setSize({ ...size, [key]: e.target.value })} /></label>)}
      <button type="submit" className="min-h-11 rounded-lg bg-primary px-5 font-semibold text-primary-foreground">Napravi kuhinju</button>
    </form>}
    {panel === 'text' && <form className="flex flex-wrap gap-2 border-t border-border px-3 py-3" onSubmit={async e => { e.preventDefault(); setBusy(true); const read = await ask({ text }); setBusy(false); build(read ?? text); }}>
      <textarea required aria-label="Opišite namještaj" value={text} onChange={e => setText(e.target.value)} placeholder="Npr. L kuhinja 3,2 m i 2,4 m, bijele fronte" className="min-h-16 flex-1 rounded-lg border border-border bg-background p-2 text-sm" />
      <button type="submit" disabled={busy} className="min-h-11 rounded-lg bg-primary px-5 text-sm font-semibold text-primary-foreground">{busy ? 'Čitam…' : 'Prikaži u 3D'}</button>
    </form>}
  </section>;
}
