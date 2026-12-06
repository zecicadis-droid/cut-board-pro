import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Box, ChevronDown, DoorOpen, FileDown, Grid2X2, List, Plus, RotateCcw, Save, Table2, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { MaterialSelect } from '@/components/MaterialSelect';
import { DecorSwatch } from '@/components/DecorSwatch';
import { EdgePolicyControls, EdgeSummary } from '@/components/EdgeBandingControls';
import { HardwareEstimate } from '@/components/HardwareEstimate';
import { useAppSettings } from '@/hooks/useAppSettings';
import { useProjects } from '@/hooks/useProjects';
import { boardsToParts, type KitchenConfig } from '@/lib/kitchen';
import { createManualElement, createManualPlan, MANUAL_ELEMENT_NAMES, manualPlanToBoards, snapManualPosition, validateManualPlan, type ManualElement, type ManualElementType, type ManualPlan } from '@/lib/manual-drawing';
import { DEFAULT_EDGE_POLICY, kantText } from '@/lib/edge-banding';
import { estimateManualHardware, mergeHardwareCosts } from '@/lib/hardware';
import { exportToCSV, generatePartsPDF } from '@/lib/pdf-generator';
import { storageKey } from '@/lib/workshop-storage';
import type { Project } from '@/types';
import type { KitchenPalette } from '@/components/KitchenScene';
import { toast } from 'sonner';

const KitchenScene = lazy(() => import('@/components/KitchenScene'));
const library: ManualElementType[] = ['cabinet', 'shelf', 'drawer', 'door', 'partition'];

export default function ManualDrawingPage() {
  const navigate = useNavigate(), [searchParams] = useSearchParams();
  const editId = searchParams.get('project');
  const { settings } = useAppSettings();
  const { createProject, getProject, updateProject } = useProjects();
  const existing = editId ? getProject(editId) : undefined;
  const [plan, setPlan] = useState<ManualPlan>(() => existing?.manualPlan ?? createManualPlan());
  const [selectedId, setSelectedId] = useState(plan.elements[0]?.id ?? '');
  const [space, setSpace] = useState({ width: String(plan.width), height: String(plan.height), depth: String(plan.depth) });
  const [view, setView] = useState<'2d' | '3d'>('2d');
  const [doorsOpen, setDoorsOpen] = useState(false);
  const [reset, setReset] = useState(0);
  const [ready, setReady] = useState(false);
  const [materialTarget, setMaterialTarget] = useState<'body' | 'front' | null>(null);
  const [materials, setMaterials] = useState({ body: settings.defaultMaterial, bodyName: settings.defaultMaterialName, front: 'w1000-matt', frontName: 'W1000 Matt – Bijela mat' });
  const [edgePolicy, setEdgePolicy] = useState(existing?.settings.edgePolicy ?? settings.edgePolicy ?? DEFAULT_EDGE_POLICY);
  const [palette, setPalette] = useState<KitchenPalette | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const drag = useRef<{ id: string; px: number; py: number; x: number; y: number } | null>(null);
  const onReady = useCallback(() => setReady(true), []);

  const selected = plan.elements.find(item => item.id === selectedId);
  const issues = useMemo(() => validateManualPlan(plan), [plan]);
  const boards = useMemo(() => manualPlanToBoards(plan), [plan]);
  const config = useMemo<KitchenConfig>(() => ({ length: plan.width, height: plan.height, depth: plan.depth, uppers: false, ...materials }), [plan.width, plan.height, plan.depth, materials]);
  const parts = useMemo(() => boardsToParts(boards, config), [boards, config]);
  const hardware = useMemo(() => estimateManualHardware(boards, settings.hardwarePrices), [boards, settings.hardwarePrices]);
  const issueCount = Object.values(issues).reduce((sum, messages) => sum + messages.length, 0);

  useEffect(() => {
    const styles = getComputedStyle(document.documentElement), token = (name: string) => styles.getPropertyValue(`--kitchen-${name}`).trim();
    const finish = (name: string, fallback: string) => {
      const lower = name.toLowerCase();
      if (/hrast|orah|bukva|bor |hikorija/.test(lower)) return token('oak');
      if (/crna|grafit|karbons|antracit/.test(lower)) return token('black');
      if (/siva|beton|kamen/.test(lower)) return token('grey');
      if (/bež|krem/.test(lower)) return token('beige');
      return token(fallback);
    };
    setPalette({ stage: token('stage'), body: finish(materials.bodyName, 'body'), front: finish(materials.frontName, 'front'), back: token('back'), counter: token('counter'), floor: token('floor'), light: token('light'), fill: token('fill'), grain: token('grain'), metal: token('metal'), glass: token('glass'), porcelain: token('porcelain'), wall: token('wall') });
  }, [materials.bodyName, materials.frontName]);

  const updateElement = (id: string, updates: Partial<ManualElement>) => setPlan(current => ({ ...current, elements: current.elements.map(item => item.id === id ? { ...item, ...updates } : item) }));
  const addElement = (type: ManualElementType) => {
    const element = createManualElement(type, plan, selected);
    setPlan(current => ({ ...current, elements: [...current.elements, element] })); setSelectedId(element.id);
  };
  const applySpace = (event: React.FormEvent) => {
    event.preventDefault();
    const width = Number(space.width), height = Number(space.height), depth = Number(space.depth);
    if (![width, height, depth].every(value => Number.isInteger(value) && value >= 100 && value <= 10000)) { toast.error('Dimenzije prostora moraju biti cijeli brojevi od 100 do 10.000 mm.'); return; }
    setPlan(current => ({ ...current, width, height, depth }));
  };
  const pointer = (event: React.PointerEvent) => {
    const svg = svgRef.current, matrix = svg?.getScreenCTM();
    if (!svg || !matrix) return { x: 0, y: 0 };
    const point = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse());
    return { x: point.x - 70, y: plan.height - point.y + 55 };
  };
  const startDrag = (event: React.PointerEvent, element: ManualElement) => {
    setSelectedId(element.id); event.currentTarget.setPointerCapture(event.pointerId);
    const point = pointer(event); drag.current = { id: element.id, px: point.x, py: point.y, x: element.x, y: element.y };
  };
  const moveDrag = (event: React.PointerEvent) => {
    const current = drag.current;
    if (!current) return;
    const element = plan.elements.find(item => item.id === current.id); if (!element) return;
    const point = pointer(event), snapped = snapManualPosition(plan, element, current.x + point.x - current.px, current.y + point.y - current.py);
    updateElement(current.id, snapped);
  };

  const exportProject = (): Project => {
    const now = new Date().toISOString();
    return { id: editId ?? 'drawing-preview', name: `Ručni nacrt ${plan.width} × ${plan.height} mm`, description: 'Ručni 2D nacrt; korpus i fronte 18 mm, leđa HDF 3 mm. Provjeriti spojeve, okove i konačne mjere prije rezanja.', createdAt: existing?.createdAt ?? now, updatedAt: now, isFavorite: existing?.isFavorite ?? false,
      parts, manualPlan: plan, additionalCosts: hardware, settings: { ...existing?.settings, sheetLength: existing?.settings.sheetLength ?? 2800, sheetWidth: existing?.settings.sheetWidth ?? 2070, defaultMaterial: materials.body, defaultMaterialName: materials.bodyName, edgePolicy } };
  };
  const save = () => {
    if (issueCount) { toast.error('Prvo ispravite označena preklapanja, mjere ili prekoračenja prostora.'); return; }
    const draft = exportProject(), furniture = editId ? getProject(editId) : undefined;
    if (furniture) updateProject(furniture.id, { parts, manualPlan: plan, settings: draft.settings, description: draft.description, additionalCosts: mergeHardwareCosts(furniture.additionalCosts ?? [], hardware) });
    const project = furniture ?? createProject(draft.name, draft.description, undefined, { parts, settings: draft.settings, manualPlan: plan, additionalCosts: hardware });
    try {
      const saved: Project[] = JSON.parse(localStorage.getItem(storageKey('cutmaster_projects')) ?? '[]');
      if (!saved.some(item => item.id === project.id && item.manualPlan && item.parts.length === parts.length)) { toast.error('Projekt nije spremljen. Provjerite slobodan prostor na uređaju.'); return; }
    } catch { toast.error('Spremanje nije dostupno na ovom uređaju.'); return; }
    toast.success('Nacrt i krojna lista su spremljeni.'); navigate(`/project/${project.id}`);
  };

  return <div className="min-h-screen bg-background text-foreground">
    <header className="border-b border-border bg-card safe-top"><div className="max-w-7xl mx-auto px-4 py-3 flex items-center gap-3">
      <Button variant="ghost" size="icon" aria-label="Nazad" onClick={() => navigate('/')}><ArrowLeft className="h-5 w-5" /></Button>
      <div className="flex-1"><h1 className="text-xl font-bold">Ručni nacrt</h1><p className="text-xs text-muted-foreground">2D sastavljanje · 3D prikaz · krojna lista</p></div>
      <Button size="sm" onClick={save}><Save className="h-4 w-4 mr-2" />Spremi</Button>
    </div></header>
    <main className="max-w-7xl mx-auto pb-10">
      <div className="grid lg:grid-cols-[310px_minmax(0,1fr)] border-b border-border">
        <aside className="p-4 space-y-5 bg-card border-b lg:border-b-0 lg:border-r border-border">
          <form onSubmit={applySpace} className="space-y-3"><h2 className="font-semibold">Dimenzije prostora</h2><div className="grid grid-cols-3 gap-2">
            {(['width', 'height', 'depth'] as const).map(key => <div key={key} className="space-y-1"><Label htmlFor={`space-${key}`} className="text-xs">{key === 'width' ? 'Širina' : key === 'height' ? 'Visina' : 'Dubina'}</Label><Input id={`space-${key}`} type="number" min="100" max="10000" value={space[key]} onChange={e => setSpace(current => ({ ...current, [key]: e.target.value }))} /></div>)}
          </div><Button type="submit" variant="outline" className="w-full">Primijeni dimenzije</Button></form>
          <div><h2 className="font-semibold mb-2">Biblioteka elemenata</h2><div className="grid grid-cols-2 gap-2">{library.map(type => <Button key={type} variant="outline" className="h-11 justify-start" onClick={() => addElement(type)}><Plus className="w-4 h-4 mr-2" />{MANUAL_ELEMENT_NAMES[type]}</Button>)}</div><p className="text-xs text-muted-foreground mt-2">Odaberite korpus prije dodavanja unutrašnjih elemenata.</p></div>
          <div><h2 className="font-semibold mb-2">Elementi nacrta</h2><div className="flex flex-wrap gap-2">{plan.elements.map(item => <Button key={item.id} variant={selectedId === item.id ? 'secondary' : 'outline'} size="sm" aria-label={`Uredi ${item.label}`} onClick={() => setSelectedId(item.id)}>{item.label}{issues[item.id] && <span className="text-destructive" aria-label="Ima upozorenje">!</span>}</Button>)}</div></div>
          <div className="space-y-2"><Label htmlFor="drawing-grid">Hvatanje na mrežu</Label><Select value={String(plan.grid)} onValueChange={value => setPlan(current => ({ ...current, grid: Number(value) }))}><SelectTrigger id="drawing-grid"><SelectValue /></SelectTrigger><SelectContent>{[1, 5, 10, 50, 100].map(value => <SelectItem key={value} value={String(value)}>{value} mm</SelectItem>)}</SelectContent></Select></div>
          {(['body', 'front'] as const).map(role => <div key={role} className="space-y-2"><Label>{role === 'body' ? 'Materijal korpusa' : 'Materijal fronti'}</Label><Button variant="outline" aria-label={role === 'body' ? 'Materijal korpusa' : 'Materijal fronti'} className="h-auto min-h-12 w-full justify-between py-3 text-left gap-2" onClick={() => setMaterialTarget(role)}><DecorSwatch material={{ id: materials[role], name: materials[`${role}Name`] }} image={settings.decorTextures?.[materials[role]]} /><span className="whitespace-normal break-words min-w-0 flex-1">{materials[`${role}Name`]}</span><ChevronDown className="h-4 w-4" /></Button></div>)}
          <EdgePolicyControls value={edgePolicy} onChange={setEdgePolicy} />
        </aside>
        <section className="min-w-0 order-first lg:order-none">
          <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 bg-secondary/40"><div className="flex gap-1"><Button variant={view === '2d' ? 'secondary' : 'outline'} size="sm" onClick={() => setView('2d')}><Grid2X2 className="w-4 h-4 mr-2" />2D nacrt</Button><Button variant={view === '3d' ? 'secondary' : 'outline'} size="sm" onClick={() => setView('3d')}><Box className="w-4 h-4 mr-2" />3D prikaz</Button></div><div className="flex gap-1">{view === '3d' && <Button variant="outline" size="sm" onClick={() => setDoorsOpen(value => !value)}><DoorOpen className="w-4 h-4 mr-2" />{doorsOpen ? 'Zatvori' : 'Otvori'}</Button>}<Button variant="outline" size="icon" aria-label="Vrati pogled" onClick={() => setReset(value => value + 1)}><RotateCcw className="w-4 h-4" /></Button></div></div>
          {view === '2d' ? <div className="p-2 sm:p-4 overflow-auto"><svg ref={svgRef} viewBox={`-70 -55 ${plan.width + 140} ${plan.height + 110}`} className="w-full min-w-[300px] max-h-[650px] touch-none select-none border border-border bg-card" aria-label="Interaktivni 2D nacrt" onPointerMove={moveDrag} onPointerUp={() => { drag.current = null; }} onPointerCancel={() => { drag.current = null; }}>
            <defs><pattern id="manual-grid" width={plan.grid} height={plan.grid} patternUnits="userSpaceOnUse"><path d={`M ${plan.grid} 0 L 0 0 0 ${plan.grid}`} fill="none" stroke="hsl(var(--border))" strokeWidth="0.7" /></pattern></defs>
            <rect width={plan.width} height={plan.height} fill="url(#manual-grid)" stroke="hsl(var(--foreground))" vectorEffect="non-scaling-stroke" />
            {plan.elements.map(element => <g key={element.id} data-element-id={element.id} role="button" aria-label={`${element.label}, povucite za pomjeranje`} onPointerDown={event => startDrag(event, element)} className="cursor-move">
              <rect x={element.x} y={plan.height - element.y - element.height} width={element.width} height={element.height} fill={element.type === 'door' || element.type === 'drawer' ? 'hsl(var(--primary) / 0.13)' : 'hsl(var(--card) / 0.75)'} stroke={issues[element.id] ? 'hsl(var(--destructive))' : selectedId === element.id ? 'hsl(var(--primary))' : 'hsl(var(--foreground))'} strokeWidth={selectedId === element.id ? 3 : 1.5} vectorEffect="non-scaling-stroke" />
              <text x={element.x + element.width / 2} y={plan.height - element.y - element.height / 2} textAnchor="middle" fontSize={Math.max(20, Math.min(38, plan.width / 35))} fill="hsl(var(--foreground))" pointerEvents="none">{element.label}</text>
            </g>)}
            <g stroke="hsl(var(--muted-foreground))" fill="hsl(var(--muted-foreground))" fontSize="24" vectorEffect="non-scaling-stroke"><line x1="0" y1={plan.height + 28} x2={plan.width} y2={plan.height + 28} /><text x={plan.width / 2} y={plan.height + 48} textAnchor="middle" stroke="none">{plan.width} mm</text><line x1={plan.width + 28} y1="0" x2={plan.width + 28} y2={plan.height} /><text x={plan.width + 48} y={plan.height / 2} transform={`rotate(90 ${plan.width + 48} ${plan.height / 2})`} textAnchor="middle" stroke="none">{plan.height} mm</text></g>
            {selected && <g fill="hsl(var(--primary))" fontSize="20"><text x={selected.x} y={plan.height - selected.y - selected.height - 10}>{selected.width} × {selected.height} × {selected.depth} mm</text></g>}
          </svg></div> : <div data-scene-ready={ready ? 'true' : undefined} className="h-[430px] sm:h-[560px] touch-none" aria-label="3D prikaz ručnog nacrta"><Suspense fallback={<div className="flex h-full items-center justify-center text-muted-foreground">Učitavanje 3D prikaza…</div>}>{palette && <KitchenScene boards={boards} length={plan.width} fronts frontView={false} reset={reset} palette={palette} onReady={onReady} doorsOpen={doorsOpen} materials={config} decorTextures={settings.decorTextures} />}</Suspense></div>}
          <div className="grid grid-cols-3 divide-x divide-border border-t border-border bg-card py-4 text-center"><div><p className="font-semibold text-lg">{plan.elements.length}</p><p className="text-xs text-muted-foreground">Elementa</p></div><div><p className="font-semibold text-lg">{boards.length}</p><p className="text-xs text-muted-foreground">Panela</p></div><div><p className={`font-semibold text-lg ${issueCount ? 'text-destructive' : ''}`}>{issueCount}</p><p className="text-xs text-muted-foreground">Upozorenja</p></div></div>
        </section>
      </div>
      {selected && <section className="p-4 lg:p-6 border-b border-border space-y-4"><div className="flex justify-between items-center"><h2 className="font-semibold text-lg">{selected.label}</h2><Button variant="ghost" className="text-destructive" onClick={() => { setPlan(current => ({ ...current, elements: current.elements.filter(item => item.id !== selected.id) })); setSelectedId(''); }}><Trash2 className="w-4 h-4 mr-2" />Ukloni</Button></div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">{([['width', 'Širina'], ['height', 'Visina'], ['depth', 'Dubina'], ['x', 'Položaj X'], ['y', 'Položaj Y'], ['z', 'Položaj Z']] as const).map(([key, label]) => <div key={key} className="space-y-1"><Label htmlFor={`selected-${key}`} className="text-xs">{label} (mm)</Label><Input id={`selected-${key}`} type="number" value={selected[key]} onChange={event => updateElement(selected.id, { [key]: Number(event.target.value) })} /></div>)}</div>
        {selected.type === 'door' && <div className="max-w-xs space-y-1"><Label htmlFor="manual-hinge">Strana šarki</Label><Select value={selected.hinge ?? 'left'} onValueChange={value => updateElement(selected.id, { hinge: value as 'left' | 'right' })}><SelectTrigger id="manual-hinge"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="left">Lijevo</SelectItem><SelectItem value="right">Desno</SelectItem></SelectContent></Select></div>}
        {issues[selected.id]?.map(message => <p key={message} role="alert" className="text-sm text-destructive">{message}</p>)}
      </section>}
      {issues.space && <p role="alert" className="p-4 text-sm text-destructive">{issues.space.join(' ')}</p>}
      <div className="px-4 lg:px-6"><HardwareEstimate costs={hardware} onApply={save} /></div>
      <section className="px-4 lg:px-6 pt-6"><div className="flex flex-wrap justify-between items-center gap-3 mb-4"><h2 className="font-semibold text-lg flex items-center gap-2"><Table2 className="h-5 w-5 text-primary" />Krojna lista <span className="text-sm font-normal text-muted-foreground">{parts.length} stavki</span></h2><div className="flex gap-2"><Button variant="outline" size="sm" onClick={() => generatePartsPDF(exportProject())}><FileDown className="h-4 w-4 mr-2" />PDF nacrt i lista</Button><Button variant="outline" size="sm" onClick={() => exportToCSV(exportProject())}><List className="h-4 w-4 mr-2" />CSV</Button></div></div>
        <div className="overflow-x-auto border-y border-border"><table className="w-full text-sm text-left min-w-[720px]"><thead className="bg-secondary/60 text-muted-foreground"><tr>{['Materijal / element', 'U smijeru goda (mm)', 'Kontra smijera goda (mm)', 'Kom', 'Kant'].map(title => <th key={title} className="p-3 font-medium">{title}</th>)}</tr></thead><tbody>{parts.map(part => <tr key={part.id} className="border-t border-border"><td className="p-3 max-w-[360px]"><p className="font-medium">{part.materialName}</p><p className="text-xs text-muted-foreground mt-1 break-words">{part.notes}</p></td><td className="p-3">{part.length}</td><td className="p-3">{part.width}</td><td className="p-3 font-semibold">{part.quantity}</td><td className="p-3 whitespace-pre-line">{kantText(part, edgePolicy)}</td></tr>)}</tbody></table></div><EdgeSummary parts={parts} policy={edgePolicy} />
      </section>
    </main>
    <MaterialSelect open={materialTarget !== null} onOpenChange={open => { if (!open) setMaterialTarget(null); }} selectedMaterial={materialTarget === 'body' ? materials.body : materials.front} onSelect={material => { if (materialTarget) setMaterials(current => ({ ...current, [materialTarget]: material.id, [`${materialTarget}Name`]: material.name })); }} />
  </div>;
}
