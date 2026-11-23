import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Box, ChevronDown, Eye, EyeOff, FileDown, List, RotateCcw, Save, Table2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { MaterialSelect } from '@/components/MaterialSelect';
import { useAppSettings } from '@/hooks/useAppSettings';
import { useProjects } from '@/hooks/useProjects';
import { boardsToParts, generateBoards, kitchenProject, planModules, STANDARD_WIDTHS, type KitchenConfig } from '@/lib/kitchen';
import { exportToCSV, generatePartsPDF } from '@/lib/pdf-generator';
import type { KitchenPalette } from '@/components/KitchenScene';
import type { Project } from '@/types';
import { toast } from 'sonner';

const KitchenScene = lazy(() => import('@/components/KitchenScene'));

export default function KitchenPlannerPage() {
  const navigate = useNavigate();
  const { settings } = useAppSettings();
  const { createProject } = useProjects();
  const [config, setConfig] = useState<KitchenConfig>(() => ({ length: 3000, uppers: true, body: settings.defaultMaterial, bodyName: settings.defaultMaterialName, front: 'w1000-matt', frontName: 'W1000 Matt – Bijela mat' }));
  const [lengthInput, setLengthInput] = useState('3000');
  const [modules, setModules] = useState(() => planModules(3000));
  const [materialTarget, setMaterialTarget] = useState<'body' | 'front' | null>(null);
  const [fronts, setFronts] = useState(true);
  const [frontView, setFrontView] = useState(false);
  const [reset, setReset] = useState(0);
  const [palette, setPalette] = useState<KitchenPalette | null>(null);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState('');
  const sceneRef = useRef<HTMLDivElement>(null);
  const onReady = useCallback(() => setReady(true), []);
  useEffect(() => {
    const styles = getComputedStyle(document.documentElement);
    const token = (name: string) => styles.getPropertyValue(`--kitchen-${name}`).trim();
    const finish = (name: string, fallback: string) => {
      const lower = name.toLowerCase();
      if (/hrast|orah|bukva|bor |hikorija/.test(lower)) return token('oak');
      if (/crna|grafit|karbons|antracit/.test(lower)) return token('black');
      if (/siva|beton|kamen/.test(lower)) return token('grey');
      if (/bež|krem/.test(lower)) return token('beige');
      return token(fallback);
    };
    setPalette({ stage: token('stage'), body: finish(config.bodyName, 'body'), front: finish(config.frontName, 'front'), back: token('back'), counter: token('counter'), floor: token('floor'), light: token('light'), fill: token('fill'), grain: token('grain') });
  }, [config.bodyName, config.frontName]);
  const boards = useMemo(() => generateBoards(config, modules), [config, modules]);
  const parts = useMemo(() => boardsToParts(boards, config), [boards, config]);
  const usedLength = modules.reduce((sum, m) => sum + m.width, 0);
  const filler = config.length - usedLength;
  const area = parts.reduce((sum, p) => sum + p.length * p.width * p.quantity, 0) / 1e6;

  const generate = (e: React.FormEvent) => {
    e.preventDefault();
    const length = Number(lengthInput);
    const next = planModules(length);
    if (!next.length) { setError('Unesite cijeli broj od 300 do 10.000 mm.'); return; }
    setError(''); setConfig(previous => ({ ...previous, length })); setModules(next); setReset(value => value + 1);
  };
  const exportProject = (): Project => {
    const now = new Date().toISOString();
    return { ...kitchenProject(config, parts), description: 'Korpus/fronte 18 mm; HDF 3 mm; radna ploca 38 mm.', id: 'kitchen-preview', createdAt: now, updatedAt: now, isFavorite: false };
  };
  const save = () => {
    const draft = kitchenProject(config, parts);
    const project = createProject(draft.name, draft.description, undefined, { parts: draft.parts, settings: draft.settings });
    // The existing project storage is offline-first; verify it wrote before navigating.
    try {
      const saved: Project[] = JSON.parse(localStorage.getItem('cutmaster_projects') ?? '[]');
      if (!saved.some(p => p.id === project.id && p.parts.length === parts.length)) { toast.error('Projekt nije spremljen. Provjerite slobodan prostor na uređaju.'); return; }
    } catch { toast.error('Spremanje nije dostupno na ovom uređaju.'); return; }
    toast.success('Kuhinja je spremljena s krojnom listom.');
    navigate(`/project/${project.id}`);
  };

  return <div className="min-h-screen bg-background text-foreground">
    <header className="border-b border-border bg-card safe-top">
      <div className="max-w-6xl mx-auto px-4 py-3 flex items-center gap-3">
        <Button variant="ghost" size="icon" aria-label="Nazad na projekte" onClick={() => navigate('/')}><ArrowLeft className="h-5 w-5" /></Button>
        <div className="flex-1 min-w-0"><p className="text-xs text-muted-foreground">CutMaster / Planiranje</p><h1 className="text-xl font-bold">Kuhinja u 3D</h1></div>
        <Button variant="outline" size="sm" onClick={save}><Save className="h-4 w-4 mr-2" />Spremi</Button>
      </div>
    </header>
    <main className="max-w-6xl mx-auto pb-10">
      <div className="grid lg:grid-cols-[320px_minmax(0,1fr)] border-b border-border">
        <aside className="p-4 lg:p-6 space-y-5 bg-card border-b lg:border-b-0 lg:border-r border-border">
          <div><h2 className="font-semibold">Ravna kuhinja</h2><p className="text-sm text-muted-foreground">Donji i gornji elementi</p></div>
          <form onSubmit={generate} className="space-y-2">
            <Label htmlFor="kitchen-length">Ukupna dužina (mm)</Label>
            <div className="flex gap-2"><Input id="kitchen-length" type="number" inputMode="numeric" min="300" max="10000" step="1" value={lengthInput} onChange={e => setLengthInput(e.target.value)} className="h-12 text-lg" /><Button type="submit" className="h-12 px-4"><Box className="h-4 w-4 mr-2" />Izradi</Button></div>
            {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          </form>
          <div className="flex items-center justify-between"><Label htmlFor="upper-cabinets">Gornji elementi</Label><Switch id="upper-cabinets" checked={config.uppers} onCheckedChange={uppers => setConfig(prev => ({ ...prev, uppers }))} /></div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-3">
            {(['body', 'front'] as const).map(role => <div key={role} className="space-y-2">
              <Label>{role === 'body' ? 'Materijal korpusa' : 'Materijal fronti'}</Label>
              <Button variant="outline" className="h-auto min-h-12 w-full justify-between py-3 text-left" onClick={() => setMaterialTarget(role)}><span className="whitespace-normal break-words">{role === 'body' ? config.bodyName : config.frontName}</span><ChevronDown className="h-4 w-4 shrink-0 ml-2" /></Button>
            </div>)}
          </div>
          <details className="text-sm border-t border-border pt-3"><summary className="cursor-pointer font-medium">Konstrukcija i mjere</summary><div className="text-muted-foreground mt-3 space-y-2">
            <p>Korpus i fronte 18 mm; leđa HDF 3 mm. Donji korpus 720 × 560 mm, nogice 150 mm. Gornji korpus 720 × 320 mm, donja visina 1450 mm.</p>
            <p>Radna ploča 38 × 600 mm; fronte s razmakom 2 mm. Širine iznad 600 mm imaju dvije fronte.</p>
            <p className="text-foreground">Idejni nacrt: prije rezanja provjerite mjere, spojeve radne ploče i okove. Uređaji, otvori za sudoper, bušenja i kant odbitak nisu obračunati. HDF i radna ploča zasebne su stavke.</p>
          </div></details>
        </aside>
        <section className="min-w-0 flex flex-col">
          <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 bg-secondary/40">
            <span className="text-sm font-semibold">{config.length} mm <span className="font-normal text-muted-foreground">/ {modules.length} korpusa po redu</span></span>
            <div className="flex gap-1">
              <Button variant={frontView ? 'outline' : 'secondary'} size="icon" title="Perspektiva" aria-label="Perspektiva" onClick={() => setFrontView(false)}><Box className="w-4 h-4" /></Button>
              <Button variant={frontView ? 'secondary' : 'outline'} size="icon" title="Pogled sprijeda" aria-label="Pogled sprijeda" onClick={() => setFrontView(true)}><List className="w-4 h-4" /></Button>
              <Button variant="outline" size="icon" title={fronts ? 'Sakrij fronte' : 'Prikaži fronte'} aria-label={fronts ? 'Sakrij fronte' : 'Prikaži fronte'} onClick={() => setFronts(v => !v)}>{fronts ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}</Button>
              <Button variant="outline" size="icon" title="Vrati pogled" aria-label="Vrati pogled" onClick={() => setReset(v => v + 1)}><RotateCcw className="w-4 h-4" /></Button>
            </div>
          </div>
          <div ref={sceneRef} data-scene-ready={ready ? 'true' : undefined} className="relative h-[360px] sm:h-[440px] lg:h-[520px] min-w-0 touch-none" aria-label="3D nacrt kuhinje">
            <Suspense fallback={<div className="flex h-full items-center justify-center text-muted-foreground">Učitavanje 3D prikaza…</div>}>
              {palette && <KitchenScene boards={boards} length={config.length} fronts={fronts} frontView={frontView} reset={reset} palette={palette} onReady={onReady} />}
            </Suspense>
          </div>
          <div className="grid grid-cols-3 divide-x divide-border border-t border-border bg-card py-4 text-center mt-auto">
            <div><p className="font-semibold text-lg">{boards.length}</p><p className="text-xs text-muted-foreground">Komada</p></div>
            <div><p className="font-semibold text-lg">{area.toFixed(2)} m²</p><p className="text-xs text-muted-foreground">Ukupna površina</p></div>
            <div><p className="font-semibold text-lg">{filler} mm</p><p className="text-xs text-muted-foreground">Završna ispuna</p></div>
          </div>
        </section>
      </div>
      <section className="px-4 lg:px-6 py-5 border-b border-border">
        <h2 className="font-semibold mb-3">Raspored korpusa <span className="text-muted-foreground font-normal text-sm">· slijeva nadesno</span></h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3">
          {modules.map((module, index) => <div key={module.id} className="min-w-0 space-y-1.5">
            <Label htmlFor={`width-${module.id}`} className="text-xs text-muted-foreground">D{index + 1}{config.uppers ? ` / G${index + 1}` : ''}</Label>
            <Select value={String(module.width)} onValueChange={value => setModules(prev => prev.map(m => m.id === module.id ? { ...m, width: Number(value) } : m))}>
              <SelectTrigger id={`width-${module.id}`} className="h-11 bg-card"><SelectValue /></SelectTrigger>
              <SelectContent>{STANDARD_WIDTHS.map(width => <SelectItem key={width} value={String(width)} disabled={width > filler + module.width}>{width} mm</SelectItem>)}</SelectContent>
            </Select>
          </div>)}
        </div>
        {filler > 200 && <p className="mt-3 text-sm text-destructive">Ispuna je {filler} mm. Ponovo izradite raspored za optimalne širine korpusa.</p>}
      </section>
      <section className="px-4 lg:px-6 pt-6">
        <div className="flex flex-wrap justify-between items-center gap-3 mb-4">
          <h2 className="font-semibold text-lg flex items-center gap-2"><Table2 className="h-5 w-5 text-primary" />Krojna lista <span className="text-sm font-normal text-muted-foreground">{parts.length} stavki</span></h2>
          <div className="flex flex-wrap gap-2"><Button variant="outline" size="sm" onClick={() => generatePartsPDF(exportProject())}><FileDown className="h-4 w-4 mr-2" />PDF</Button><Button variant="outline" size="sm" onClick={() => exportToCSV(exportProject())}><Table2 className="h-4 w-4 mr-2" />CSV</Button><Button size="sm" onClick={save}><Save className="h-4 w-4 mr-2" />Spremi kao projekt</Button></div>
        </div>
        <div className="overflow-x-auto border-y border-border">
          <table className="w-full text-sm text-left min-w-[720px]">
            <thead className="bg-secondary/60 text-muted-foreground"><tr>{['Materijal / element', 'U smijeru goda (mm)', 'Kontra smijera goda (mm)', 'Kom', 'Kant: u smijeru / kontra'].map(title => <th key={title} className="p-3 font-medium">{title}</th>)}</tr></thead>
            <tbody>{parts.map(part => <tr key={part.id} className="border-t border-border"><td className="p-3 max-w-[360px]"><p className="font-medium">{part.materialName}</p><p className="text-xs text-muted-foreground mt-1 break-words">{part.notes}</p></td><td className="p-3 tabular-nums">{part.length}</td><td className="p-3 tabular-nums">{part.width}</td><td className="p-3 font-semibold tabular-nums">{part.quantity}</td><td className="p-3">{part.edgeBanding.uSmjeruGoda}X / {part.edgeBanding.kontraSmjeraGoda}X</td></tr>)}</tbody>
          </table>
        </div>
      </section>
    </main>
    <MaterialSelect open={materialTarget !== null} onOpenChange={open => { if (!open) setMaterialTarget(null); }} selectedMaterial={materialTarget === 'body' ? config.body : config.front} onSelect={material => {
      if (materialTarget === 'body') setConfig(prev => ({ ...prev, body: material.id, bodyName: material.name }));
      else if (materialTarget === 'front') setConfig(prev => ({ ...prev, front: material.id, frontName: material.name }));
    }} />
  </div>;
}