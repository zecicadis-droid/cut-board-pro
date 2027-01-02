import TypeBar from '@/components/TypeBar';
import { fullKitchen, type OvenPlace } from '@/lib/full-kitchen';
import RoomControls from '@/components/RoomControls';
import { roomOf } from '@/lib/room';
import { islandLength } from '@/lib/kitchen';
import { fitRun } from '@/lib/kitchen';
import { withAppliances, CUTLIST_PAID, ergonomicWarnings, parseDescription } from '@/lib/describe';
import CatalogPanel from '@/components/CatalogPanel';
import PlannerTables from '@/components/PlannerTables';
import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Box, ChevronDown, DoorOpen, DoorClosed, Eye, EyeOff, List, RotateCcw, Save, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { MaterialSelect } from '@/components/MaterialSelect';
import { useAppSettings } from '@/hooks/useAppSettings';
import { useProjects } from '@/hooks/useProjects';
import { MODULE_NAMES, boardsToParts, drawFurniture, createLayout, validateLayout, cornerSize, isKitchen, kitchenProject, FURNITURE_NAMES, type FurnitureRun, type FurnitureKind, type KitchenConfig } from '@/lib/kitchen';
import FurnitureLayoutEditor from '@/components/FurnitureLayoutEditor';
import { exportToCSV, generatePartsPDF } from '@/lib/pdf-generator';
import type { KitchenPalette } from '@/components/KitchenScene';
import type { Project } from '@/types';
import { toast } from 'sonner';
import { estimateHardware, mergeHardwareCosts } from '@/lib/hardware';
import { HardwareEstimate } from '@/components/HardwareEstimate';
import { storageKey } from '@/lib/workshop-storage';
import { EdgePolicyControls, EdgeSummary } from '@/components/EdgeBandingControls';
import { DEFAULT_EDGE_POLICY, kantText } from '@/lib/edge-banding';
import { DecorSwatch } from '@/components/DecorSwatch';
import AiRenderDialog, { captureScene } from '@/components/AiRenderDialog';

const KitchenScene = lazy(() => import('@/components/KitchenScene'));

export default function KitchenPlannerPage({ demo = false }: { demo?: boolean }) {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { settings } = useAppSettings();
  const { createProject, getProject, updateProject } = useProjects();
  const editId = demo ? null : searchParams.get('project');
  const savedPlan = editId ? getProject(editId)?.furniturePlan : undefined;
  const [edgePolicy, setEdgePolicy] = useState(() => (editId ? getProject(editId)?.settings.edgePolicy : undefined) ?? settings.edgePolicy ?? DEFAULT_EDGE_POLICY);
  const [config, setConfig] = useState<KitchenConfig>(() => {
    if (savedPlan) return savedPlan.config;
    const described = searchParams.get('opis') ? parseDescription(searchParams.get('opis')!) : undefined;
    const requested = described?.kind ?? searchParams.get('kind') ?? 'straight';
    const kind = (Object.keys(FURNITURE_NAMES).includes(requested) ? requested : 'straight') as FurnitureKind;
    const special = kind === 'understairs' || kind === 'ceiling';
    const base = { kind, ceilingHeight: 2600, length: special ? 2400 : kind === 'sideboard' ? 1200 : ['closet','wardrobe'].includes(kind) ? 1800 : 3000,
      height: special ? 2400 : kind === 'sideboard' ? 800 : ['closet','wardrobe'].includes(kind) ? 2100 : 720,
      depth: special || ['closet','wardrobe'].includes(kind) ? 600 : kind === 'sideboard' ? 450 : 560,
      minHeight: 900, sections: 4, doorCount: 4, sideLength: 2400, aisle: 1200, shelves: 3, uppers: true,
      body: demo ? 'h1145' : settings.defaultMaterial, bodyName: demo ? 'H1145 – Hrast Sonoma' : settings.defaultMaterialName, front: 'w1000-matt', frontName: 'W1000 Matt – Bijela mat' };
    // Pocetne mjere iz izbora na pocetnoj (TV i kupatilski elementi).
    const preset = (key: string) => Number(searchParams.get(key)) || undefined;
    if (!described) {
      const next = { ...base, sideLength: preset('s') ?? base.sideLength, length: preset('l') ?? base.length, height: preset('h') ?? base.height, depth: preset('d') ?? base.depth };
      const rw = preset('rw'), rd = preset('rd'), rh = preset('rh');
      if (!rw || !rd) return next;
      // Red ne moze biti duzi od zida na kojem stoji.
      return { ...next, length: Math.min(next.length, rw), ceilingHeight: rh ?? next.ceilingHeight, room: { ...roomOf(next), width: rw, depth: rd, height: rh ?? 2600 } };
    }
    return { ...base, length: described.length ?? base.length, sideLength: described.side ?? base.sideLength, upperSplit: described.split,
      ...(described.oak ? { front: 'h1145', frontName: 'H1145 – Hrast Sonoma' } : {}), ...(described.white ? { front: 'w1000-matt', frontName: 'W1000 Matt – Bijela mat' } : {}) };
  });
  const [lengthInput, setLengthInput] = useState(String(config.length));
  const [heightInput, setHeightInput] = useState(String(config.height ?? 720));
  const [depthInput, setDepthInput] = useState(String(config.depth ?? 560));
  const [sideInput, setSideInput] = useState(String(config.sideLength ?? 2400));
  const [aisleInput, setAisleInput] = useState(String(config.aisle ?? 1200));
  const [shelvesInput, setShelvesInput] = useState(String(config.shelves ?? 3));
  const [minHeightInput, setMinHeightInput] = useState(String(config.minHeight ?? 900));
  const [sectionsInput, setSectionsInput] = useState(String(config.sections ?? 4));
  const [doorCountInput, setDoorCountInput] = useState(String(config.doorCount ?? 4));
  const [doorsOpen, setDoorsOpen] = useState(false);
  const [runs, setRuns] = useState<FurnitureRun[]>(() => {
    if (savedPlan) return savedPlan.runs;
    const initial = fullKitchen(createLayout(config), config);
    if (searchParams.get('opis') && isKitchen(config.kind) && initial[0]) initial[0] = withAppliances(initial[0], parseDescription(searchParams.get('opis')!));
    if (demo && !searchParams.get('opis') && initial[0]) initial[0].modules = initial[0].modules.map((m,i)=>({...m, style: (['drawers','sink','oven','hob','fridge'] as const)[i] ?? 'doors', upper: i===3 ? 'hood' : 'doors' }));
    return initial;
  });
  const [materialTarget, setMaterialTarget] = useState<'body' | 'front' | null>(null);
  const [fronts, setFronts] = useState(true);
  const [frontView, setFrontView] = useState(false);
  const [reset, setReset] = useState(0);
  const [palette, setPalette] = useState<KitchenPalette | null>(null);
  const [renderOpen, setRenderOpen] = useState(false);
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
    setPalette({ stage: token('stage'), body: finish(config.bodyName, 'body'), front: finish(config.frontName, 'front'), back: token('back'), counter: token('counter'), floor: token('floor'), light: token('light'), fill: token('fill'), grain: token('grain'), metal: token('metal'), glass: token('glass'), porcelain: token('porcelain'), wall: token('wall') });
  }, [config.bodyName, config.frontName]);
  const drawing = useMemo(() => drawFurniture(config, runs), [config, runs]);
  const { boards, appliances } = drawing;
  const parts = useMemo(() => boardsToParts(boards, config), [boards, config]);
  const kitchen = isKitchen(config.kind);
  const kind = config.kind ?? 'straight';
  const firstRun = runs[0];
  // Premjestanje rerne i mikrovalne: visoka kolona ili donji elementi.
  const [ovenPlace, setOvenPlace] = useState<OvenPlace>('tall');
  const moveOvens = (place: OvenPlace) => { setOvenPlace(place); setRuns(prev => fullKitchen(prev, config, place)); };
  const filler = firstRun ? Math.round(firstRun.length - firstRun.modules.reduce((sum, m) => sum + m.width, 0)) : 0;
  const hardware = useMemo(() => estimateHardware(config,runs,settings.hardwarePrices),[config,runs,settings.hardwarePrices]);
  const area = parts.reduce((sum, p) => sum + p.length * p.width * p.quantity, 0) / 1e6;

  const generate = (e: React.FormEvent) => {
    e.preventDefault();
    const length = Number(lengthInput);
    const height = Number(heightInput), depth = Number(depthInput), sideLength = Number(sideInput), aisle = Number(aisleInput), shelves = Number(shelvesInput);
    const minHeight = Number(minHeightInput), sections = Number(sectionsInput), doorCount = Number(doorCountInput);
    if (!Number.isInteger(length) || length < 300 || length > 10000) { setError('Unesite cijeli broj od 300 do 10.000 mm.'); return; }
    if (!Number.isInteger(height) || height < 300 || height > (kitchen ? 1000 : 2800)) { setError(`Visina mora biti od 300 do ${kitchen ? 1000 : 2800} mm.`); return; }
    if (!Number.isInteger(depth) || depth < 350 || depth > 800) { setError('Dubina mora biti od 350 do 800 mm.'); return; }
    const corner = cornerSize({ ...config, depth });
    if (['l', 'u', 'parallel'].includes(kind) && (!Number.isInteger(sideLength) || sideLength < (kind === 'parallel' ? 600 : corner + 300) || sideLength > 6000)) { setError(`Dužina B mora biti od ${kind === 'parallel' ? 600 : corner + 300} do 6000 mm.`); return; }
    if (kind === 'u' && length < 2 * corner + 300) { setError(`U kuhinja zahtijeva širinu A najmanje ${2 * corner + 300} mm.`); return; }
    if (kind === 'l' && length < corner + 300) { setError(`L kuhinja zahtijeva širinu A najmanje ${corner + 300} mm.`); return; }
    if (kind === 'parallel' && (!Number.isInteger(aisle) || aisle < 900 || aisle > 2500)) { setError('Prolaz mora biti od 900 do 2500 mm.'); return; }
    if (!kitchen && kind !== 'understairs' && (!Number.isInteger(shelves) || shelves < 0 || shelves > 8)) { setError('Broj polica mora biti od 0 do 8 po odjeljku.'); return; }
    if (kind === 'understairs' && (!Number.isInteger(minHeight) || minHeight < 300 || minHeight >= height || !Number.isInteger(sections) || sections < 1 || sections > 10)) { setError('Najmanja visina mora biti najmanje 300 mm i manja od najveće; sekcija može biti 1–10.'); return; }
    if (kind === 'ceiling' && (!Number.isInteger(doorCount) || doorCount < 2 || doorCount > 8)) { setError('Broj vrata mora biti od 2 do 8.'); return; }
    const next = { ...config, length, height, depth, sideLength, aisle, shelves, minHeight, sections, doorCount };
    const layout = fullKitchen(createLayout(next), next, ovenPlace), invalid = validateLayout(next, layout);
    if (invalid) { setError(invalid); return; }
    setError(''); setConfig(next); setRuns(layout); setDoorsOpen(false); setReset(value => value + 1);
  };
  const changeKind = (value: string) => {
    const nextKind = value as FurnitureKind;
    const nextKitchen = isKitchen(nextKind);
    const special = nextKind === 'understairs' || nextKind === 'ceiling';
    const length = special ? 2400 : nextKitchen ? 3000 : nextKind === 'sideboard' ? 1200 : 1800;
    const height = special ? 2400 : nextKitchen ? 720 : nextKind === 'sideboard' ? 800 : 2100;
    const depth = special ? 600 : nextKitchen ? 560 : nextKind === 'sideboard' ? 450 : 600;
    const next = { ...config, kind: nextKind, length, height, depth, minHeight: 900, sections: 4, doorCount: 4 };
    setConfig(next);
    setLengthInput(String(length)); setHeightInput(String(height)); setDepthInput(String(depth)); setMinHeightInput('900'); setSectionsInput('4'); setDoorCountInput('4');
    setRuns(fullKitchen(createLayout(next), next, ovenPlace)); setDoorsOpen(false); setFronts(true); setError(''); setReset(v => v + 1);
  };
  // Nijedan put uredjivanja ne smije ostaviti prazninu u kuhinji.
  useEffect(() => {
    if (!isKitchen(config.kind)) return;
    const next = runs.map(r => fitRun(r));
    if (next.some((r, i) => r !== runs[i])) setRuns(next);
  }, [runs, config.kind]);
  const exportProject = (): Project => {
    const now = new Date().toISOString();
    const draft = kitchenProject(config, parts);
    // Spremljene postavke projekta (rez, obrez, kant) vrijede i za izvoz iz planera.
    const stored = editId ? getProject(editId)?.settings : undefined;
    return { ...draft, settings: { ...draft.settings, ...stored, edgePolicy }, additionalCosts: hardware, description: 'Korpus/fronte 18 mm; HDF 3 mm; radna ploca 38 mm.', id: 'kitchen-preview', createdAt: now, updatedAt: now, isFavorite: false };
  };
  const save = () => {
    const draft = kitchenProject(config, parts);
    draft.settings = { ...draft.settings, edgePolicy };
    const furniturePlan = { config, runs };
    const existing = editId ? getProject(editId) : undefined;
    if (existing) updateProject(existing.id, { parts, settings: { ...existing.settings, edgePolicy }, furniturePlan, description: draft.description, additionalCosts: mergeHardwareCosts(existing.additionalCosts ?? [], hardware) });
    const project = existing ?? createProject(draft.name, draft.description, undefined, { parts: draft.parts, settings: draft.settings, furniturePlan, additionalCosts: hardware });
    // The existing project storage is offline-first; verify it wrote before navigating.
    try {
      const saved: Project[] = JSON.parse(localStorage.getItem(storageKey('cutmaster_projects')) ?? '[]');
      if (!saved.some(p => p.id === project.id && p.parts.length === parts.length)) { toast.error('Projekt nije spremljen. Provjerite slobodan prostor na uređaju.'); return; }
    } catch { toast.error('Spremanje nije dostupno na ovom uređaju.'); return; }
    toast.success('Namještaj je spremljen s krojnom listom.');
    navigate(`/project/${project.id}`);
  };

  return <div className="min-h-screen bg-background text-foreground">
    <header className="border-b border-border bg-card safe-top">
      <div className="max-w-6xl mx-auto px-4 py-3 flex items-center gap-3">
        <Button variant="ghost" size="icon" aria-label="Nazad na projekte" onClick={() => navigate('/projects')}><ArrowLeft className="h-5 w-5" /></Button>
        <img src="/icon-512.png" alt="" className="w-8 h-8 rounded-lg" />
        <div className="flex-1 min-w-0"><h1 className="text-xl font-bold">{demo ? 'CutMaster' : 'Namještaj u 3D'}</h1><p className="text-xs text-muted-foreground">{demo ? 'Primjer kuhinje' : 'Planiranje i krojna lista'}</p></div>
        <Button variant="outline" size="sm" onClick={save}><Save className="h-4 w-4 mr-2" />Spremi</Button>
      </div>
    </header>
    <TypeBar config={config} />
    <main className="pb-10">
      <div className="grid lg:grid-cols-[260px_minmax(0,1fr)_300px] lg:h-[calc(100vh-76px)] border-b border-border">
        <CatalogPanel config={config} runs={runs} onError={m => toast.error(m)} onChange={next => { setRuns(next); setDoorsOpen(false); }}>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-3">
            {(['body', 'front'] as const).map(role => <div key={role} className="space-y-2">
              <Label>{role === 'body' ? 'Materijal korpusa' : 'Materijal fronti'}</Label>
              <Button variant="outline" aria-label={role === 'body' ? 'Materijal korpusa' : 'Materijal fronti'} className="h-auto min-h-12 w-full justify-between py-3 text-left gap-2" onClick={() => setMaterialTarget(role)}><DecorSwatch material={{id:config[role],name:role==='body'?config.bodyName:config.frontName}} image={settings.decorTextures?.[config[role]]} /><span className="whitespace-normal break-words min-w-0 flex-1">{role === 'body' ? config.bodyName : config.frontName}</span><ChevronDown className="h-4 w-4 shrink-0" /></Button>
            </div>)}
          </div>
        </CatalogPanel>
        <section className="min-w-0 min-h-0 flex flex-col order-first lg:order-none">
          <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 bg-secondary/40">
            <span className="text-sm font-semibold">{FURNITURE_NAMES[kind]} <span className="font-normal text-muted-foreground">· {config.length} mm</span></span>
            <div className="flex flex-wrap gap-1">
              <Button variant="ghost" size="sm" onClick={()=>document.getElementById('furniture-layout')?.scrollIntoView({block:'start'})}><List className="w-4 h-4 mr-2" />Uredi raspored</Button><Button variant="outline" size="sm" disabled={!fronts} onClick={() => setDoorsOpen(v => !v)} aria-pressed={doorsOpen}>{doorsOpen ? <DoorClosed className="w-4 h-4 mr-2" /> : <DoorOpen className="w-4 h-4 mr-2" />}{doorsOpen ? 'Zatvori fronte' : 'Otvori fronte'}</Button>
              <Button variant="outline" size="icon" title={fronts ? 'Sakrij fronte' : 'Prikaži fronte'} aria-label={fronts ? 'Sakrij fronte' : 'Prikaži fronte'} onClick={() => setFronts(v => !v)}>{fronts ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}</Button>
              <Button variant="outline" size="icon" title="Vrati pogled" aria-label="Vrati pogled" onClick={() => setReset(v => v + 1)}><RotateCcw className="w-4 h-4" /></Button>
              <Button variant="secondary" size="sm" title="AI render za ponudu" aria-label="AI render" onClick={() => setRenderOpen(true)}><Sparkles className="w-4 h-4 mr-1" />AI render</Button>
            </div>
          </div>
          <RoomControls config={config} onChange={setConfig} />
          {kitchen && <label className="flex items-center gap-2 px-4 py-1 text-xs">Rerna i mikrovalna
            <select value={ovenPlace} onChange={e => moveOvens(e.target.value as OvenPlace)} className="h-9 rounded-md border border-border bg-background px-2"><option value="tall">U visokom elementu</option><option value="base">U donjim elementima</option></select></label>}
          {kitchen && <label className="flex items-center gap-2 px-4 py-1 text-xs">Ručke
            <select value={config.handle ?? 'bar'} onChange={e => setConfig(prev => ({ ...prev, handle: e.target.value as 'bar' | 'gola' | 'jpull' }))} className="h-9 rounded-md border border-border bg-background px-2">
              <option value="bar">Klasične</option><option value="gola">Gola profil</option><option value="jpull">J-Pull</option>
            </select></label>}
          {['straight', 'l'].includes(config.kind ?? 'straight') && <label className="flex items-center gap-2 px-4 py-1 text-xs"><input type="checkbox" checked={!!config.island} onChange={e => { const next = { ...config, island: e.target.checked }; setConfig(next); setRuns(prev => [...prev.filter(r => r.id !== 'O'), ...createLayout(next).filter(r => r.id === 'O')]); }} />Otok sa stolicama{config.island && !islandLength(config) ? ' (zid je prekratak)' : ''}</label>}
          {kitchen && config.uppers && <label className="flex items-center gap-2 px-4 py-1 text-xs"><input type="checkbox" checked={!!config.upperSplit} onChange={e => setConfig(prev => ({ ...prev, upperSplit: e.target.checked }))} />Gornji elementi u dva reda (do plafona)</label>}
          <div ref={sceneRef} data-scene-ready={ready ? 'true' : undefined} className="relative h-[62vh] sm:h-[520px] lg:h-auto lg:flex-1 lg:min-h-[420px] min-w-0 touch-none" aria-label="3D nacrt namještaja" data-doors-open={doorsOpen} data-texture-resolution={window.matchMedia('(max-width: 767px)').matches ? 128 : 512}>
            <Suspense fallback={<div className="flex h-full items-center justify-center text-muted-foreground">Učitavanje 3D prikaza…</div>}>
              {palette && <KitchenScene room={roomOf(config)} onOpening={(kind, opening) => setConfig(prev => ({ ...prev, room: { ...roomOf(prev), [kind]: opening } }))} presentation={renderOpen} movable={firstRun?.modules.map(m => m.id)} onIsland={(dx, dz) => setRuns(prev => prev.map(r => {
            if (r.id !== 'O') return r;
            // Prolaz do reda A ostaje najmanje 900 mm.
            const minZ = 2 * ((config.depth ?? 560) + 40) + 900;
            return { ...r, position: [r.position[0] + dx, Math.max(minZ, r.position[1] + dz)] };
          }))} onReorder={(id, to) => setRuns(prev => prev.map((r, n) => {
            if (n) return r;
            const modules = r.modules.filter(m => m.id !== id), moved = r.modules.find(m => m.id === id);
            if (moved) modules.splice(to, 0, moved);
            return { ...r, modules };
          }))} boards={boards} length={config.length} fronts={fronts} frontView={frontView} reset={reset} palette={palette} onReady={onReady} doorsOpen={doorsOpen} appliances={appliances} materials={config} decorTextures={settings.decorTextures} />}
            </Suspense>
          </div>
          <PlannerTables parts={parts} hardware={hardware} settings={exportProject().settings}
            warnings={[...(kitchen ? ergonomicWarnings(firstRun) : []), ...(kitchen && filler > 0 ? [`Red A: nepopunjeno ${filler} mm (ispuna).`] : []), ...(validateLayout(config, runs) ? [validateLayout(config, runs)!] : [])]}
            actions={<><Button variant="outline" size="sm" onClick={() => generatePartsPDF(exportProject())}>PDF</Button><Button variant="outline" size="sm" onClick={() => exportToCSV(exportProject())}>CSV</Button></>} />
        </section>
        <aside className="lg:order-3 lg:overflow-y-auto p-4 space-y-5 bg-card border-b lg:border-b-0 lg:border-l border-border">
          <div className="space-y-2"><Label htmlFor="furniture-kind">Vrsta namještaja</Label><Select value={kind} onValueChange={changeKind}><SelectTrigger id="furniture-kind" className="h-12"><SelectValue /></SelectTrigger><SelectContent>{Object.entries(FURNITURE_NAMES).map(([value, name]) => <SelectItem key={value} value={value}>{name}</SelectItem>)}</SelectContent></Select></div>
          <form onSubmit={generate} className="space-y-2">
            <Label htmlFor="kitchen-length">{kitchen ? 'Dužina A (mm)' : 'Širina (mm)'}</Label>
            <Input id="kitchen-length" type="number" inputMode="numeric" min="300" max="10000" step="1" value={lengthInput} onChange={e => setLengthInput(e.target.value)} className="h-12 text-lg" />
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2"><Label htmlFor="furniture-height">{kind === 'understairs' ? 'Najveća visina' : kitchen ? 'Visina korpusa' : 'Visina'} (mm)</Label><Input id="furniture-height" type="number" min="300" max={kitchen ? 1000 : 2800} value={heightInput} onChange={e => setHeightInput(e.target.value)} className="h-12" /></div>
              <div className="space-y-2"><Label htmlFor="furniture-depth">Dubina (mm)</Label><Input id="furniture-depth" type="number" min="350" max="800" value={depthInput} onChange={e => setDepthInput(e.target.value)} className="h-12" /></div>
            </div>
            {kind === 'understairs' && <div className="grid grid-cols-2 gap-3"><div className="space-y-2"><Label htmlFor="min-height">Najmanja visina (mm)</Label><Input id="min-height" type="number" min="300" max={Number(heightInput) - 1} value={minHeightInput} onChange={e=>setMinHeightInput(e.target.value)} className="h-12" /></div><div className="space-y-2"><Label htmlFor="sections">Broj sekcija</Label><Input id="sections" type="number" min="1" max="10" value={sectionsInput} onChange={e=>setSectionsInput(e.target.value)} className="h-12" /></div></div>}
            {kind === 'ceiling' && <div className="space-y-2"><Label htmlFor="door-count">Broj vrata</Label><Input id="door-count" type="number" min="2" max="8" value={doorCountInput} onChange={e=>setDoorCountInput(e.target.value)} className="h-12" /></div>}
            {['l', 'u', 'parallel'].includes(kind) && <div className="space-y-2"><Label htmlFor="side-length">{kind === 'u' ? 'Dužina B i C' : 'Dužina B'} (mm)</Label><Input id="side-length" type="number" min={Number(depthInput) + 340} max="6000" value={sideInput} onChange={e => setSideInput(e.target.value)} className="h-12" /></div>}
            {kind === 'parallel' && <div className="space-y-2"><Label htmlFor="aisle">Prolaz (mm)</Label><Input id="aisle" type="number" min="900" max="2500" value={aisleInput} onChange={e => setAisleInput(e.target.value)} className="h-12" /></div>}
            {!kitchen && kind !== 'understairs' && <div className="space-y-2"><Label htmlFor="shelves">Police po odjeljku</Label><Input id="shelves" type="number" min="0" max="8" value={shelvesInput} onChange={e => setShelvesInput(e.target.value)} className="h-12" /></div>}
            <Button type="submit" className="h-12 w-full"><Box className="h-4 w-4 mr-2" />Izradi</Button>
            {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          </form>
          {kitchen && <div className="space-y-2"><Label htmlFor="ceiling-height">Visina plafona (mm)</Label><Input id="ceiling-height" type="number" min="2200" max="2800" value={config.ceilingHeight ?? 2600} onChange={e=> { const h = Number(e.target.value); if (Number.isInteger(h) && h >= 2200 && h <= 2800) setConfig(prev=>({...prev,ceilingHeight:h})); }} className="h-12" /></div>}
          {kitchen && <div className="flex items-center justify-between"><Label htmlFor="upper-cabinets">Gornji elementi</Label><Switch id="upper-cabinets" checked={config.uppers} onCheckedChange={uppers => setConfig(prev => ({ ...prev, uppers }))} /></div>}
          <EdgePolicyControls value={edgePolicy} onChange={setEdgePolicy} />
          <details className="text-sm border-t border-border pt-3"><summary className="cursor-pointer font-medium">Konstrukcija i mjere</summary><div className="text-muted-foreground mt-3 space-y-2">
            <p>Korpus i fronte 18 mm; leđa HDF 3 mm. Fronte s razmakom 2 mm. {kitchen ? `Donji korpus ${config.height} × ${config.depth} mm, nogice 150 mm. Gornji korpus 720 × 320 mm, donja visina 1450 mm. Radna ploča 38 mm.` : `${config.length} × ${config.height} × ${config.depth} mm. Vrata na šarkama; jednaki odjeljci.`}</p>
            {kind === 'understairs' && <p>Kosina ide od {config.height} mm lijevo do {config.minHeight} mm desno. Krojna lista navodi lijevu i desnu visinu, ugao i pravougaoni obrub za slaganje na ploči. Kosa fronta iznad ladica zatvara preostali trokut.</p>}
            {kind === 'ceiling' && <p>Broj vanjskih vrata: {config.doorCount ?? 4}. Za svaki odjeljak posebno odaberite police, vješalice ili unutrašnje ladice. Ostavite montažni zazor prema stvarnoj visini prostora.</p>}
            {['l', 'u'].includes(kind) && <p>Ugao: slijepi korpus {cornerSize(config)} mm na zidu A, blenda 70 mm i čeoni spoj radnih ploča. Šarke 165° i spojeve provjeriti prema odabranom okovu.</p>}
            <p className="text-foreground">Idejni nacrt: uređaji nisu pločasti materijal. Otvori su označeni, a radna ploča navedena kao puni pravougaoni komad. Prije rezanja provjerite šablone uređaja, spojeve, vodilice, bušenja i kant odbitak. Okovi su procijenjeni zasebno; provjerite izbor prije narudžbe. Visoki elementi imaju dvije etaže fronti i soklu do poda; ostavite montažni zazor pri plafonu prema stvarnim mjerama.</p>
          </div></details>
        </aside>
      </div>
      <FurnitureLayoutEditor config={config} runs={runs} onReset={() => { setRuns(fullKitchen(createLayout(config), config, ovenPlace)); setReset(v=>v+1); }} onChange={next => { const invalid = validateLayout(config,next); if (invalid) { toast.error(invalid); return; } setRuns(next); setDoorsOpen(false); setReset(v=>v+1); }} />
      {appliances.length > 0 && <section className="px-4 lg:px-6 py-4 border-b border-border"><h2 className="font-semibold mb-2">Uređaji i otvori</h2><ul className="text-sm text-muted-foreground space-y-1">{appliances.map(a=><li key={a.id}>{a.type==='sink'?'Sudoper':a.type==='hob'?'Ploča za kuhanje':a.type==='oven'?'Rerna':'Frižider'} · {a.size[0]} × {a.size[1]} × {a.size[2]} mm</li>)}</ul></section>}
      <div className="px-4 lg:px-6"><HardwareEstimate costs={hardware} onApply={save} /></div>
    </main>
    <AiRenderDialog open={renderOpen} onOpenChange={setRenderOpen} projectId={editId ?? 'kitchen-preview'} screenshot={() => captureScene(sceneRef.current?.querySelector('canvas') ?? null)} />
    <MaterialSelect open={materialTarget !== null} onOpenChange={open => { if (!open) setMaterialTarget(null); }} selectedMaterial={materialTarget === 'body' ? config.body : config.front} onSelect={material => {
      if (materialTarget === 'body') setConfig(prev => ({ ...prev, body: material.id, bodyName: material.name }));
      else if (materialTarget === 'front') setConfig(prev => ({ ...prev, front: material.id, frontName: material.name }));
    }} />
  </div>;
}