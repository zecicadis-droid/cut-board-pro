import { supabase } from '@/integrations/supabase/client';
import { canonical } from '@/lib/describe';
import { useState } from 'react';
import { LayoutGrid, MessageSquare, PenTool } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { NewProjectDialog } from '@/components/NewProjectDialog';
import { MaterialPricesDialog } from '@/components/MaterialPricesDialog';
import { useProjects } from '@/hooks/useProjects';
import { useAppSettings } from '@/hooks/useAppSettings';
import { useWorkshopCloud } from '@/contexts/WorkshopCloud';

const card = 'rounded-xl border border-border bg-card p-4';
const action = 'min-h-10 rounded-lg border border-border bg-card px-4 text-sm font-semibold hover:border-primary';
const primary = 'min-h-11 rounded-lg bg-primary px-5 font-semibold text-primary-foreground disabled:opacity-50';

const TYPES = [
  ['Kuhinje', 'kind=straight'], ['Plakari', 'kind=closet'], ['Ormarići i ormari', 'kind=wardrobe'], ['Komode', 'kind=sideboard'],
  ['TV elementi', 'kind=sideboard&l=1800&h=450&d=400'], ['Kupatilski elementi', 'kind=sideboard&l=800&h=600&d=460'],
  ['Kosi elementi (stepenice, potkrovlje)', 'kind=understairs'], ['Do plafona', 'kind=ceiling'],
];

// Smanjuje fotografiju prije slanja.
async function shrink(file: File) {
  const image = await createImageBitmap(file), k = Math.min(1, 1280 / Math.max(image.width, image.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(image.width * k); canvas.height = Math.round(image.height * k);
  canvas.getContext('2d')!.drawImage(image, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/jpeg', 0.85);
}

export default function HomePage() {
  const navigate = useNavigate();
  const { projects } = useProjects();
  const { settings } = useAppSettings();
  const cloud = useWorkshopCloud();
  const [choice, setChoice] = useState<'' | 'catalog' | 'drawing' | 'text'>('');
  const [newProject, setNewProject] = useState(false);
  const [prices, setPrices] = useState(false);
  const [inquiry, setInquiry] = useState(false);
  const [form, setForm] = useState({ name: '', contact: '', note: '', projectId: '' });
  const [sent, setSent] = useState('');
  const [description, setDescription] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const recent = [...projects].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));

  const ask = async (body: { text?: string; image?: string }) => {
    const { data, error } = await supabase.functions.invoke('describe-furniture', { body }).catch(() => ({ data: null, error: true }));
    return !error && data?.kind ? canonical(data) : null;
  };
  const build = (text: string) => navigate(`/kitchen?opis=${encodeURIComponent(text)}`);
  const fromPhoto = async (file?: File) => {
    if (!file) return;
    setBusy(true); setError('');
    try {
      const read = await ask({ image: await shrink(file) });
      if (read) return build(read);
      setError('Crtež se trenutno ne može pročitati (AI servis nije podešen ili slika nije jasna). Nacrtajte ga ovdje ili opišite riječima.');
    } catch { setError('Slika se ne može otvoriti. Izaberite JPG ili PNG.'); }
    finally { setBusy(false); }
  };

  // Nema servera za upite: korisnik ga sam salje (dijeljenje na telefonu ili preuzimanje).
  const send = async (event: React.FormEvent) => {
    event.preventDefault();
    const project = projects.find(p => p.id === form.projectId);
    const text = `Upit za radionicu\nIme: ${form.name}\nKontakt: ${form.contact}\nNapomena: ${form.note}${project ? `\nProjekat: ${project.name}` : ''}`;
    // Prilaze se samo geometrija, bez cijena i postavki radionice.
    const data = project ? { name: project.name, parts: project.parts.map(({ length, width, quantity, material }) => ({ length, width, quantity, material })) } : null;
    const file = new File([`${text}\n\n${data ? JSON.stringify(data, null, 2) : ''}`], 'cutmaster-upit.txt', { type: 'text/plain' });
    try {
      if (navigator.canShare?.({ files: [file] })) { await navigator.share({ title: 'Upit za radionicu', text, files: [file] }); setSent('Upit je predan aplikaciji koju ste izabrali.'); return; }
    } catch { setSent('Slanje je prekinuto.'); return; }
    const url = URL.createObjectURL(file), link = document.createElement('a');
    link.href = url; link.download = file.name; link.click(); URL.revokeObjectURL(url);
    setSent('Upit je preuzet kao fajl. Pošaljite ga radionici e-poštom ili porukom.');
  };

  const options = [
    ['catalog', 'Izaberi namještaj', 'Kuhinje, plakari, komode i ostalo, spremno za uređivanje.', LayoutGrid],
    ['drawing', 'Iz crteža', 'Nacrtajte u 2D ili uslikajte crtež s papira i dobijte 3D.', PenTool],
    ['text', 'Opiši riječima', 'Napišite šta želite, a mi složimo prijedlog.', MessageSquare],
  ] as const;
  return <div className="flex min-h-screen flex-col bg-background text-foreground">
    <header className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-3">
      <div className="flex items-center gap-3"><img src="/icon-512.png" alt="" className="h-9 w-9 rounded-lg" /><span className="text-lg font-bold">CutMaster</span></div>
      <nav className="flex flex-wrap gap-2">
        <button type="button" className={action} onClick={() => navigate('/projects')}>Moji projekti</button>
        <button type="button" className={action} onClick={() => setPrices(true)}>Cijene</button>
        <button type="button" className={action} onClick={() => navigate('/account')}>{cloud.user ? 'Profil' : 'Prijava'}</button>
      </nav>
    </header>
    <main className="mx-auto w-full max-w-4xl flex-1 space-y-6 px-4 py-8">
      <h1 className="text-center text-3xl font-bold">Kako želite napraviti namještaj?</h1>
      <div className="grid gap-3 md:grid-cols-3">
        {options.map(([id, title, text, Icon]) => <button key={id} type="button" aria-pressed={choice === id} onClick={() => setChoice(id)} className={`${card} flex flex-col items-start gap-2 text-left hover:border-primary ${choice === id ? 'border-primary ring-1 ring-primary' : ''}`}>
          <Icon className="h-7 w-7 text-primary" aria-hidden /><span className="text-lg font-bold">{title}</span><span className="text-sm text-muted-foreground">{text}</span>
        </button>)}
      </div>

      {choice === 'catalog' && <section aria-label="Vrste namještaja" className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {TYPES.map(([title, query]) => <button key={title} type="button" className={`${card} min-h-24 font-semibold hover:border-primary`} onClick={() => navigate(`/kitchen?${query}`)}>{title}</button>)}
        <button type="button" className={`${card} min-h-24 font-semibold hover:border-primary`} onClick={() => setNewProject(true)}>Ostalo (ručna krojna lista)</button>
      </section>}

      {choice === 'drawing' && <section aria-label="Iz crteža" className="grid gap-3 sm:grid-cols-2">
        <div className={card}><h2 className="mb-2 font-semibold">Nacrtaj u 2D</h2><p className="mb-3 text-sm text-muted-foreground">Složite elemente mišem i pogledajte ih u 3D.</p><button type="button" className={primary} onClick={() => navigate('/drawing')}>Otvori crtanje</button></div>
        <div className={card}><h2 className="mb-2 font-semibold">Uslikaj crtež s papira</h2><p className="mb-3 text-sm text-muted-foreground">Napišite mjere na crtežu. Slika se šalje AI servisu, a prijedlog obavezno provjerite.</p>
          <label className={`${primary} inline-flex cursor-pointer items-center`}>{busy ? 'Čitam crtež…' : 'Izaberi sliku'}<input type="file" accept="image/*" className="sr-only" disabled={busy} onChange={e => { void fromPhoto(e.target.files?.[0]); e.target.value = ''; }} /></label>
          {error && <p role="alert" className="mt-3 text-sm text-destructive">{error}</p>}
        </div>
      </section>}

      {choice === 'text' && <form className="space-y-3" onSubmit={async e => { e.preventDefault(); setBusy(true); build((await ask({ text: description })) ?? description); }}>
        <label htmlFor="opis" className="block font-semibold">Opišite namještaj</label>
        <textarea id="opis" required value={description} onChange={e => setDescription(e.target.value)} placeholder="Npr. L kuhinja 3,2 m i 2,4 m, bijele fronte, gornji do plafona" className="min-h-28 w-full rounded-xl border border-border bg-card p-4" />
        <button type="submit" className={primary} disabled={busy}>{busy ? 'Čitam opis…' : 'Prikaži u 3D'}</button>
      </form>}

      {recent.length > 0 && <section aria-label="Zadnji projekti"><h2 className="mb-2 font-semibold">Nastavite gdje ste stali</h2>
        <div className="flex gap-3 overflow-x-auto">{recent.slice(0, 5).map(p => <button key={p.id} type="button" className={`${card} w-48 shrink-0 text-left hover:border-primary`} onClick={() => navigate(`/project/${p.id}`)}><span className="block truncate font-semibold">{p.name}</span><span className="text-xs text-muted-foreground">{new Date(p.updatedAt).toLocaleDateString('bs-BA')}</span></button>)}</div>
      </section>}

      <div className="text-center"><button type="button" className="text-sm underline" aria-expanded={inquiry} onClick={() => setInquiry(v => !v)}>Želite da radionica ovo izradi? Pošaljite upit</button></div>
      {inquiry && <form onSubmit={send} className={`${card} grid gap-3`}>
        {([['name', 'Ime'], ['contact', 'Telefon ili e-pošta']] as const).map(([key, label]) => <label key={key} className="text-sm">{label}<input required value={form[key]} onChange={e => setForm({ ...form, [key]: e.target.value })} className="mt-1 h-10 w-full rounded-lg border border-border bg-background px-3" /></label>)}
        <label className="text-sm">Napomena<textarea value={form.note} onChange={e => setForm({ ...form, note: e.target.value })} className="mt-1 min-h-20 w-full rounded-lg border border-border bg-background p-3" /></label>
        <label className="text-sm">Projekat<select value={form.projectId} onChange={e => setForm({ ...form, projectId: e.target.value })} className="mt-1 h-10 w-full rounded-lg border border-border bg-background px-3"><option value="">Bez projekta</option>{recent.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
        <button type="submit" className={action}>Pošalji</button>
        <p role="status" className="text-sm">{sent}</p>
      </form>}
    </main>
    <footer className="border-t border-border px-4 py-4 text-center text-xs text-muted-foreground">{`${settings.companyName ?? ''} ${settings.companyPhone ?? ''}`.trim() || 'CutMaster'}</footer>
    <MaterialPricesDialog open={prices} onOpenChange={setPrices} />
    <NewProjectDialog open={newProject} onOpenChange={setNewProject} />
  </div>;
}
