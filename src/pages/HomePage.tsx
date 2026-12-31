import { supabase } from '@/integrations/supabase/client';
import { canonical } from '@/lib/describe';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ModeSelector } from '@/components/ModeSelector';
import { NewProjectDialog } from '@/components/NewProjectDialog';
import { MaterialPricesDialog } from '@/components/MaterialPricesDialog';
import { useUserMode } from '@/hooks/useUserMode';
import { useProjects } from '@/hooks/useProjects';
import { useAppSettings } from '@/hooks/useAppSettings';
import { useWorkshopCloud } from '@/contexts/WorkshopCloud';
import { calculateProjectPrice } from '@/lib/price-calculator';

const card = 'rounded-xl border border-[#232735] bg-[#161922] p-4';
const action = 'min-h-10 rounded-lg border border-[#232735] bg-[#161922] px-4 text-sm font-semibold hover:border-[#f97316]';

function Wireframe() {
  return <svg aria-hidden className="pointer-events-none absolute inset-0 h-full w-full opacity-25" preserveAspectRatio="xMidYMid slice" viewBox="0 0 1200 700" fill="none">
    <defs><pattern id="cad" width="40" height="40" patternUnits="userSpaceOnUse"><path d="M40 0H0V40" stroke="#232735" /></pattern></defs>
    <rect width="1200" height="700" fill="url(#cad)" />
    <g stroke="#94a3b8"><path d="M80 430h180v200H80zM80 430l50-35h180l-50 35M310 395v200l-50 35M170 430v200M80 660h180M80 652v16M260 652v16" /><path d="M930 60h170v230H930zM930 60l40-30h170l-40 30M1140 30v230l-40 30M930 175h170M900 60v230M892 60h16M892 290h16" /></g>
    <g fill="#94a3b8" fontFamily="monospace" fontSize="14"><text x="135" y="680">600 mm</text><text x="835" y="180">720 mm</text></g>
  </svg>;
}

export default function HomePage() {
  const navigate = useNavigate();
  const { mode, setMode } = useUserMode();
  const { projects } = useProjects();
  const { settings } = useAppSettings();
  const cloud = useWorkshopCloud();
  const [newProject, setNewProject] = useState(false);
  const [prices, setPrices] = useState(false);
  const [inquiry, setInquiry] = useState(false);
  const [form, setForm] = useState({ name: '', contact: '', note: '', projectId: '' });
  const [sent, setSent] = useState('');
  const [description, setDescription] = useState('');
  const [thinking, setThinking] = useState(false);
  useEffect(() => { document.documentElement.classList.add('cad-dark'); return () => document.documentElement.classList.remove('cad-dark'); }, []);

  const recent = [...projects].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  const price = (p: (typeof projects)[number]) => {
    if (!p.parts.length) return null;
    const total = calculateProjectPrice(p.parts, p.settings, settings.materialPrices, settings.edgeBandingPricePerMeter, settings.priceType, settings.edgeBandingPrices).totalPrice;
    return total > 0 ? `${total.toFixed(2)} KM` : null;
  };
  const area = projects.reduce((s, p) => s + p.parts.reduce((a, q) => a + (q.length * q.width * q.quantity) / 1e6, 0), 0);
  const open = (kind: string) => navigate(`/kitchen?kind=${kind}`);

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

  return <div className="flex min-h-screen flex-col bg-[#0e1015] font-sans text-[#f8fafc]">
    <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[#232735] px-4 py-3">
      <div className="flex items-center gap-3"><img src="/icon-512.png" alt="" className="h-9 w-9 rounded-lg" /><span className="text-lg font-bold">CutMaster</span></div>
      <div className="flex items-center gap-2">
        {mode && <ModeSelector compact mode={mode} onSelect={setMode} />}
        <button type="button" className={action} onClick={() => navigate('/account')}>{cloud.user ? 'Profil' : 'Prijava'}</button>
      </div>
    </header>

    <main className="relative flex-1 px-4 py-8">
      {!mode && <Wireframe />}
      <div className="relative mx-auto max-w-5xl space-y-6">
        {!mode && <>
          <div className="py-6 text-center"><h1 className="text-3xl font-bold md:text-4xl">Šta želiš da uradiš?</h1><p className="mt-3 text-slate-300">CutMaster projektuje, računa i priprema proizvodnju pločastog namještaja.</p></div>
          <ModeSelector mode={mode} onSelect={setMode} />
        </>}

        {mode === 'pro' && <>
          <div className="flex items-center justify-between gap-3"><h1 className="text-2xl font-bold">Radionica</h1><button type="button" className="min-h-10 rounded-lg bg-[#f97316] px-4 text-sm font-semibold text-[#0e1015]" onClick={() => setNewProject(true)}>Novi projekat</button></div>
          <section aria-label="Zadnji projekti" className="flex gap-3 overflow-x-auto pb-1">
            {!recent.length && <p className={`${card} w-full text-sm text-slate-300`}>Još nema projekata.</p>}
            {recent.slice(0, 6).map(p => <button key={p.id} type="button" className={`${card} w-52 shrink-0 text-left hover:border-[#f97316]`} onClick={() => navigate(`/project/${p.id}`)}>
              <span className="block truncate font-semibold">{p.name}</span>
              <span className="block font-mono text-xs text-slate-400">{new Date(p.updatedAt).toLocaleDateString('bs-BA')}</span>
              <span className="block text-xs text-slate-400">{p.parts.length ? 'S krojnom listom' : 'Prazan'}</span>
              <span className="mt-2 block font-mono text-sm text-[#10b981]">{price(p) ?? 'Cijena nije unesena'}</span>
            </button>)}
          </section>
          <section aria-label="Moduli" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {[['Kuhinje po mjeri', 'Ravna, L, U i paralelna', () => open('straight')], ['Ugradbeni plakari', 'Police i klizna vrata', () => open('closet')], ['Kosi ormari', 'Potkrovlje i stepenice', () => open('understairs')], ['Slobodan unos dijelova', 'Ručna krojna lista', () => setNewProject(true)]].map(([title, text, go]) => <article key={title as string} className={card}>
              <h2 className="font-semibold">{title as string}</h2><p className="mb-3 text-xs text-slate-400">{text as string}</p>
              <button type="button" className={action} onClick={go as () => void}>Otvori</button>
            </article>)}
          </section>
          <section aria-label="Brzi alati" className="flex flex-wrap gap-2">
            <button type="button" className={action} onClick={() => navigate('/projects')}>Krojna lista i izvoz</button>
            <button type="button" className={action} onClick={() => setPrices(true)}>Cjenovnik materijala</button>
            <button type="button" className={action} onClick={() => navigate('/index')}>Postavke radionice</button>
          </section>
          <dl className="grid gap-3 sm:grid-cols-3">
            {[['Projekata', String(projects.length)], ['Zadnja ponuda', (recent[0] && price(recent[0])) || 'Nema podataka'], ['Ukupna kvadratura', area ? `${area.toFixed(2)} m²` : 'Nema podataka']].map(([k, v]) => <div key={k} className={card}><dt className="text-xs text-slate-400">{k}</dt><dd className="font-mono text-lg">{v}</dd></div>)}
          </dl>
        </>}

        {mode === 'diy' && <>
          <form className="space-y-3" onSubmit={async e => {
            e.preventDefault(); setThinking(true);
            // AI ako je dostupan; inace obicno prepoznavanje u planeru.
            const { data, error } = await supabase.functions.invoke('describe-furniture', { body: { text: description } }).catch(() => ({ data: null, error: true }));
            navigate(`/kitchen?diy=1&opis=${encodeURIComponent(!error && data?.kind ? canonical(data) : description)}`);
          }}>
            <label htmlFor="opis" className="block text-2xl font-bold">Opiši namještaj koji želiš napraviti</label>
            <textarea id="opis" required value={description} onChange={e => setDescription(e.target.value)} placeholder="Npr. L kuhinja 3,2 m i 2,4 m, bijele fronte, gornji do plafona" className="min-h-32 w-full rounded-xl border border-[#232735] bg-[#161922] p-4" />
            <button type="submit" className="min-h-11 rounded-lg bg-[#3b82f6] px-5 font-semibold text-[#0e1015]">{thinking ? 'Čitam opis…' : 'Prikaži u 3D'}</button>
          </form>
          <details className={`${card} text-sm text-slate-300`}><summary className="cursor-pointer font-semibold">Saznaj više</summary><p className="mt-2">Radionica prije izrade provjerava mjere i računa kako izrezati ploče uz što manje otpada (nesting), uključujući širinu reza pile (kerf).</p></details>
          <button type="button" aria-expanded={inquiry} className="min-h-11 rounded-lg bg-[#3b82f6] px-5 font-semibold text-[#0e1015]" onClick={() => setInquiry(v => !v)}>Pošalji upit radionici</button>
          {inquiry && <form onSubmit={send} className={`${card} grid gap-3`}>
            {([['name', 'Ime'], ['contact', 'Kontakt (telefon ili e-pošta)']] as const).map(([key, label]) => <label key={key} className="text-sm">{label}<input required value={form[key]} onChange={e => setForm({ ...form, [key]: e.target.value })} className="mt-1 h-10 w-full rounded-lg border border-[#232735] bg-[#0e1015] px-3" /></label>)}
            <label className="text-sm">Napomena<textarea value={form.note} onChange={e => setForm({ ...form, note: e.target.value })} className="mt-1 min-h-20 w-full rounded-lg border border-[#232735] bg-[#0e1015] p-3" /></label>
            <label className="text-sm">Projekat<select value={form.projectId} onChange={e => setForm({ ...form, projectId: e.target.value })} className="mt-1 h-10 w-full rounded-lg border border-[#232735] bg-[#0e1015] px-3"><option value="">Bez projekta</option>{recent.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
            <button type="submit" className={action}>Pošalji</button>
            <p role="status" className="text-sm text-[#10b981]">{sent}</p>
          </form>}
        </>}
      </div>
    </main>

    <footer className="border-t border-[#232735] px-4 py-4 text-center text-xs text-slate-400">
      {settings.companyName || settings.companyPhone ? `${settings.companyName} ${settings.companyPhone}`.trim() : 'Kontakt radionice nije unesen.'}
    </footer>
    <MaterialPricesDialog open={prices} onOpenChange={setPrices} />
    <NewProjectDialog open={newProject} onOpenChange={setNewProject} />
  </div>;
}
