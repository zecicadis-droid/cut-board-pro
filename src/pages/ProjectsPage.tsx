import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Star, Folder, Cloud, Hammer, Wrench, MoreVertical, Trash2, Edit2, LayoutGrid, Settings, DollarSign, Ruler, Building2, Box, ArrowRight, PencilRuler } from 'lucide-react';
import { useProjects } from '@/hooks/useProjects';
import { useAppSettings } from '@/hooks/useAppSettings';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { NewProjectDialog } from '@/components/NewProjectDialog';
import { AdBanner } from '@/components/AdBanner';
import { BottomTabBar } from '@/components/BottomTabBar';
import { MaterialPricesDialog } from '@/components/MaterialPricesDialog';
import { useWorkshopCloud } from '@/contexts/WorkshopCloud';
import { SYNC_LABELS } from './AccountPage';
import { HARDWARE_NAMES, type HardwareKey } from '@/lib/hardware';
import { EdgePolicyControls } from '@/components/EdgeBandingControls';
import { EDGE_THICKNESSES } from '@/lib/edge-banding';

export default function ProjectsPage({ listing = false }: { listing?: boolean }) {
  const navigate = useNavigate();
  const { projects, toggleFavorite, deleteProject } = useProjects();
  const { settings: appSettings, updateSettings, setMaterialPrice } = useAppSettings();
  const cloud = useWorkshopCloud();
  const [showPrices,setShowPrices] = useState(false);
  const [settingsTab,setSettingsTab] = useState('prices');
  const [showNewProject, setShowNewProject] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [projectToDelete, setProjectToDelete] = useState<string | null>(null);
  const [showSettings, setShowSettings] = useState(false);

  const sortedProjects = [...projects].sort((a,b) => Number(b.isFavorite)-Number(a.isFavorite) || new Date(b.updatedAt).getTime()-new Date(a.updatedAt).getTime());
  const openSettings = (tab: string) => { setSettingsTab(tab); setShowSettings(true); };
  const handleDeleteConfirm = () => {
    if (projectToDelete) {
      deleteProject(projectToDelete);
      setProjectToDelete(null);
    }
    setDeleteDialogOpen(false);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('hr-HR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
  };

  return (
    <div className="min-h-screen bg-workshop">
      {/* Header */}
      <header className="header-gradient sticky top-0 z-40 px-4 py-3 safe-top">
        <div className="max-w-4xl mx-auto">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <img src="/icon-512.png" alt="CutMaster" className="w-10 h-10 rounded-xl shadow-md" />
              <div>
                <h1 className="text-xl font-bold text-primary-foreground tracking-normal">CutMaster</h1>
                <p className="text-xs text-primary-foreground/70 font-medium">Lista Rezova</p>
              </div>
            </div>
            <Button 
              variant="ghost" 
              size="icon" 
              className="text-primary-foreground"
              aria-label="Postavke aplikacije" onClick={() => openSettings('general')}
            >
              <Settings className="w-5 h-5" />
            </Button>
          </div>
        </div>
      </header>

      <main className="px-4 pt-5 pb-28 max-w-4xl mx-auto">
        {!listing ? <>
          <div className="flex justify-between items-start gap-3 mb-5"><div><p className="text-xs text-muted-foreground font-medium uppercase">CutMaster · radni prostor</p><h2 className="text-2xl font-bold mt-1">{cloud.name ? `Radionica · ${cloud.name}` : 'Moja radionica'}</h2></div><Button variant="ghost" size="icon" title="Korisnički račun" aria-label="Korisnički račun" onClick={()=>navigate('/account')}><Cloud className="w-5 h-5"/></Button></div>
          <Button variant="outline" className="w-full h-auto min-h-20 p-4 justify-between bg-card border-primary/30 rounded-lg mb-5" onClick={()=>navigate('/projects')}><span className="flex items-center gap-3"><Folder className="w-6 h-6 text-primary"/><span className="text-left"><span className="block font-semibold text-lg">Projekti</span><span className="block text-xs text-muted-foreground font-normal">{projects.length} spremljeno · {projects.filter(p=>p.isFavorite).length} favorita</span></span></span><ArrowRight/></Button>
          <div className="flex justify-between items-center mb-3"><h3 className="font-semibold">Nova izrada</h3><span className="text-xs text-muted-foreground">Mjere · 3D · krojna lista</span></div>
          <div className="grid grid-cols-2 md:grid-cols-4 xl:grid-cols-7 gap-3 mb-6">
            {[{label:'Kuhinja',sub:'Ravna · L · U · paralelna',kind:'straight',icon:Box},{label:'Plakar',sub:'Police i klizna vrata',kind:'closet',icon:LayoutGrid},{label:'Ormar',sub:'Vrata i odjeljci',kind:'wardrobe',icon:Building2},{label:'Komoda',sub:'Ladice i fronte',kind:'sideboard',icon:Hammer},{label:'Ispod stepeništa',sub:'Kosi paneli i sekcije',kind:'understairs',icon:PencilRuler},{label:'Do plafona',sub:'Vrata i unutrašnjost',kind:'ceiling',icon:Building2}].map(item=><Button key={item.kind} variant="outline" className="h-auto min-h-28 p-3 bg-card rounded-lg flex-col items-start justify-between whitespace-normal text-left" onClick={()=>navigate(`/kitchen?kind=${item.kind}`)}><item.icon className="text-primary w-5 h-5"/><span><span className="block font-semibold">{item.label}</span><span className="block text-xs text-muted-foreground font-normal mt-1">{item.sub}</span></span></Button>)}
            <Button variant="outline" className="h-auto min-h-28 p-3 bg-card rounded-lg flex-col items-start justify-between whitespace-normal text-left" onClick={()=>navigate('/drawing')}><PencilRuler className="text-primary w-5 h-5"/><span><span className="block font-semibold">Ručni nacrt</span><span className="block text-xs text-muted-foreground font-normal mt-1">2D · 3D · krojna lista</span></span></Button>
          </div>
          <h3 className="font-semibold mb-3">Alati radionice</h3><div className="grid sm:grid-cols-2 gap-x-5 mb-5">
            <Button variant="ghost" className="h-14 justify-between border-b border-border rounded-none" onClick={()=>setShowNewProject(true)}><span className="flex gap-3 items-center"><Plus/>Nova krojna lista</span><ArrowRight/></Button>
            <Button variant="ghost" className="h-14 justify-between border-b border-border rounded-none" onClick={()=>setShowPrices(true)}><span className="flex gap-3 items-center"><DollarSign/>Cijene materijala</span><ArrowRight/></Button>
            <Button variant="ghost" className="h-14 justify-between border-b border-border rounded-none" onClick={()=>openSettings('hardware')}><span className="flex gap-3 items-center"><Wrench/>Okovi i rad</span><ArrowRight/></Button>
            <Button variant="ghost" className="h-14 justify-between border-b border-border rounded-none" onClick={()=>openSettings('dimensions')}><span className="flex gap-3 items-center"><Ruler/>Dimenzije ploča</span><ArrowRight/></Button>
          </div>
          <Button variant="secondary" className="w-full h-auto min-h-14 py-3 justify-between whitespace-normal text-left mb-5" onClick={()=>navigate('/account')}><span className="flex items-center gap-3"><Cloud/><span><span className="block font-medium">{cloud.user?'Moj račun':'Prijava i sinhronizacija'}</span><span className="block text-xs text-muted-foreground font-normal">{SYNC_LABELS[cloud.status]}</span></span></span><ArrowRight/></Button>
          <AdBanner/>
        </> : <>
          <div className="flex justify-between items-center mb-5"><h2 className="text-2xl font-bold">Projekti</h2><Button onClick={()=>setShowNewProject(true)}><Plus/>Novi projekt</Button></div>
        {sortedProjects.length === 0 ? (
          <div className="text-center py-12">
            <div className="w-16 h-16 bg-secondary rounded-2xl mx-auto mb-4 flex items-center justify-center shadow-sm">
              <Folder className="w-8 h-8 text-muted-foreground" />
            </div>
            <h2 className="text-lg font-semibold text-foreground mb-1">
              Nema projekata
            </h2>
            <p className="text-sm text-muted-foreground mb-6">
              Kreirajte prvi projekt ili izradite namještaj u 3D.
            </p>
            {(
              <Button
                onClick={() => setShowNewProject(true)}
                className="bg-copper hover:bg-copper/90 text-primary-foreground rounded-xl h-12 px-6 font-semibold shadow-md"
              >
                <Plus className="w-5 h-5 mr-2" />
                Novi Projekt
              </Button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {sortedProjects.map((project) => (
              <div
                key={project.id}
                className="card-wood p-4 cursor-pointer active:scale-[0.99] transition-all duration-150 list-item-enter"
                onClick={() => navigate(`/project/${project.id}`)}
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-2">
                      <LayoutGrid className="w-4 h-4 text-copper flex-shrink-0" />
                      <h3 className="font-bold text-foreground text-lg truncate">{project.name}</h3>
                      {project.isFavorite && <Star className="w-4 h-4 text-copper fill-copper flex-shrink-0" />}
                    </div>
                    {project.description && (
                      <p className="text-sm text-muted-foreground truncate mb-3">{project.description}</p>
                    )}
                    <div className="flex items-center gap-3 text-xs text-muted-foreground font-medium">
                      <span className="bg-secondary/60 px-2 py-1 rounded-lg">{project.parts.length} dijelova</span>
                      <span className="text-muted-foreground/60">{formatDate(project.updatedAt)}</span>
                    </div>
                  </div>

                  <DropdownMenu>
                    <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                      <Button variant="ghost" size="icon" className="flex-shrink-0 h-8 w-8 rounded-lg hover:bg-secondary/60">
                        <MoreVertical className="w-4 h-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="rounded-xl">
                      <DropdownMenuItem onClick={(e) => { e.stopPropagation(); toggleFavorite(project.id); }} className="rounded-lg">
                        <Star className="w-4 h-4 mr-2" />
                        {project.isFavorite ? 'Ukloni iz favorita' : 'Dodaj u favorite'}
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={(e) => { e.stopPropagation(); navigate(`/project/${project.id}/settings`); }} className="rounded-lg">
                        <Edit2 className="w-4 h-4 mr-2" />
                        Uredi
                      </DropdownMenuItem>
                      <DropdownMenuItem className="text-destructive rounded-lg" onClick={(e) => { e.stopPropagation(); setProjectToDelete(project.id); setDeleteDialogOpen(true); }}>
                        <Trash2 className="w-4 h-4 mr-2" />
                        Obrisi
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </div>
            ))}
          </div>
        )}
        </>}
      </main>

      {/* FAB */}
      <Button onClick={() => setShowNewProject(true)} className="fab" aria-label="Novi projekt" hidden={!listing}>
        <Plus className="w-6 h-6" />
      </Button>

      <MaterialPricesDialog open={showPrices} onOpenChange={setShowPrices} />
      <BottomTabBar />
      <NewProjectDialog open={showNewProject} onOpenChange={setShowNewProject} />

      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent className="rounded-2xl">
          <AlertDialogHeader>
            <AlertDialogTitle>Obrisati projekt?</AlertDialogTitle>
            <AlertDialogDescription>Ova akcija se ne moze ponistiti.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="rounded-xl">Odustani</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteConfirm} className="bg-destructive text-destructive-foreground rounded-xl">Obrisi</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Settings Sheet */}
      <Sheet open={showSettings} onOpenChange={setShowSettings}>
        <SheetContent side="bottom" className="h-[90vh] overflow-y-auto">
          <SheetHeader className="mb-4">
            <SheetTitle className="flex items-center gap-2">
              <Settings className="w-5 h-5" />
              Postavke aplikacije
            </SheetTitle>
          </SheetHeader>

          <Tabs value={settingsTab} onValueChange={setSettingsTab} className="w-full">
            <TabsList className="grid w-full grid-cols-4 mb-4">
              <TabsTrigger value="prices">
                <DollarSign className="w-4 h-4 mr-1" />
                Cijene
              </TabsTrigger>
              <TabsTrigger value="dimensions">
                <Ruler className="w-4 h-4 mr-1" />
                Dimenzije
              </TabsTrigger>
              <TabsTrigger value="hardware"><Wrench className="w-4 h-4 mr-1" />Okovi</TabsTrigger>
              <TabsTrigger value="general">
                <Building2 className="w-4 h-4 mr-1" />
                Opće
              </TabsTrigger>
            </TabsList>

            {/* CIJENE TAB */}
            <TabsContent value="prices" className="space-y-6">
              {/* Tip cijene */}
              <div>
                <Label className="label-workshop mb-2 block">Nacin obracuna cijene</Label>
                <div className="grid grid-cols-2 gap-2">
                  <Button
                    variant={appSettings.priceType === 'sheet' ? 'default' : 'outline'}
                    onClick={() => updateSettings({ priceType: 'sheet' })}
                    className="h-12"
                  >
                    Po ploci
                  </Button>
                  <Button
                    variant={appSettings.priceType === 'sqm' ? 'default' : 'outline'}
                    onClick={() => updateSettings({ priceType: 'sqm' })}
                    className="h-12"
                  >
                    Po m²
                  </Button>
                </div>
                <p className="text-xs text-muted-foreground mt-2">
                  {appSettings.priceType === 'sqm' 
                    ? 'Cijena se racuna po m², ali ako se iskoristi cijela ploca, racuna se cijena ploce.' 
                    : 'Cijena se uvijek racuna po broju potrebnih ploca.'}
                </p>
              </div>

              {/* Kant traka */}
              <div>
                <Label className="label-workshop">Cijena kant trake (KM/m)</Label>
                <Input
                  type="number"
                  step="0.01"
                  min="0"
                  value={appSettings.edgeBandingPricePerMeter || ''}
                  onChange={(e) => updateSettings({ edgeBandingPricePerMeter: e.target.value === '' ? 0 : parseFloat(e.target.value) })}
                  className="input-workshop mt-1"
                  placeholder="Unesite cijenu..."
                />
                <p className="text-xs text-muted-foreground mt-1">
                  Ostavite prazno ili 0 ako ne zelite racunati kant traku
                </p>
              </div>

              <Button variant="outline" className="w-full h-12" onClick={()=>setShowPrices(true)}><DollarSign/>Svi materijali i cijene</Button>
              <div className="space-y-3"><h3 className="font-semibold">Cijena kanta po debljini (KM/m)</h3>{EDGE_THICKNESSES.map(t => <div key={t} className="grid grid-cols-[minmax(0,1fr)_110px] gap-3 items-center"><Label htmlFor={`band-price-${t}`}>{t} mm</Label><Input id={`band-price-${t}`} type="number" min="0" step="0.01" placeholder={String(appSettings.edgeBandingPricePerMeter || 0)} value={appSettings.edgeBandingPrices?.[String(t)] ?? ''} onChange={e => { const prices = { ...appSettings.edgeBandingPrices }; if (e.target.value === '') delete prices[String(t)]; else prices[String(t)] = Math.max(0, Number(e.target.value)); updateSettings({ edgeBandingPrices: prices }); }} /></div>)}</div>

            </TabsContent>

            {/* DIMENZIJE TAB */}
            <TabsContent value="dimensions" className="space-y-6">
              <div>
                <h3 className="font-semibold mb-3">Standardne dimenzije ploca (mm)</h3>
                
                <div className="space-y-4">
                  <div className="p-4 bg-muted/50 rounded-xl">
                    <p className="font-medium mb-3">Iverica (PAL)</p>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <Label className="text-xs">Duzina</Label>
                        <Input
                          type="number"
                          value={appSettings.ivericaSheetLength}
                          onChange={(e) => updateSettings({ ivericaSheetLength: parseInt(e.target.value) || 2800 })}
                          className="mt-1"
                        />
                      </div>
                      <div>
                        <Label className="text-xs">Sirina</Label>
                        <Input
                          type="number"
                          value={appSettings.ivericaSheetWidth}
                          onChange={(e) => updateSettings({ ivericaSheetWidth: parseInt(e.target.value) || 2070 })}
                          className="mt-1"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="p-4 bg-muted/50 rounded-xl">
                    <p className="font-medium mb-3">MDF Fronte</p>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <Label className="text-xs">Duzina</Label>
                        <Input
                          type="number"
                          value={appSettings.mdfSheetLength}
                          onChange={(e) => updateSettings({ mdfSheetLength: parseInt(e.target.value) || 2800 })}
                          className="mt-1"
                        />
                      </div>
                      <div>
                        <Label className="text-xs">Sirina</Label>
                        <Input
                          type="number"
                          value={appSettings.mdfSheetWidth}
                          onChange={(e) => updateSettings({ mdfSheetWidth: parseInt(e.target.value) || 1220 })}
                          className="mt-1"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <EdgePolicyControls value={appSettings.edgePolicy} onChange={edgePolicy => updateSettings({ edgePolicy, defaultEdgeBandingWidth: edgePolicy.frontThickness })} />


            </TabsContent>

            <TabsContent value="hardware" className="space-y-4"><h3 className="font-semibold">Cijene okova (KM)</h3>{(Object.keys(HARDWARE_NAMES) as HardwareKey[]).map(key=><div key={key} className="grid grid-cols-[minmax(0,1fr)_100px] items-center gap-3"><Label htmlFor={`price-${key}`}>{HARDWARE_NAMES[key]}</Label><Input id={`price-${key}`} type="number" min="0" step="0.01" value={appSettings.hardwarePrices?.[key] || ''} placeholder="0" onChange={e=>updateSettings({hardwarePrices:{...appSettings.hardwarePrices,[key]:Math.max(0,Number(e.target.value))}})}/></div>)}<div className="border-t border-border pt-4 space-y-2"><Label htmlFor="labor-price">Cijena rada (KM/sat)</Label><Input id="labor-price" type="number" min="0" step="0.01" value={appSettings.laborCostPerHour || ''} onChange={e=>updateSettings({laborCostPerHour:Math.max(0,Number(e.target.value))})}/></div></TabsContent>
            {/* OPĆE TAB */}
            <TabsContent value="general" className="space-y-6">
              <div>
                <Label className="label-workshop">Naziv firme / radionice</Label>
                <Input
                  value={appSettings.companyName}
                  onChange={(e) => updateSettings({ companyName: e.target.value })}
                  className="input-workshop mt-1"
                  placeholder="npr. Stolarska radionica Maric"
                />
              </div>

              <div>
                <Label className="label-workshop">Kontakt telefon</Label>
                <Input
                  value={appSettings.companyPhone}
                  onChange={(e) => updateSettings({ companyPhone: e.target.value })}
                  className="input-workshop mt-1"
                  placeholder="npr. +387 61 123 456"
                />
              </div>

              <div>
                <Label className="label-workshop">Default kolicina</Label>
                <Input
                  type="number"
                  min="1"
                  value={appSettings.defaultQuantity}
                  onChange={(e) => updateSettings({ defaultQuantity: parseInt(e.target.value) || 1 })}
                  className="input-workshop mt-1"
                />
              </div>

              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <Label>Prikazi cijene u listi</Label>
                    <p className="text-xs text-muted-foreground">Prikaz cijena pored svakog dijela</p>
                  </div>
                  <Switch
                    checked={appSettings.showPriceInList}
                    onCheckedChange={(checked) => updateSettings({ showPriceInList: checked })}
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <Label>Automatsko spremanje</Label>
                    <p className="text-xs text-muted-foreground">Spremi promjene automatski</p>
                  </div>
                  <Switch
                    checked={appSettings.autoSaveProjects}
                    onCheckedChange={(checked) => updateSettings({ autoSaveProjects: checked })}
                  />
                </div>
              </div>
            </TabsContent>
          </Tabs>
        </SheetContent>
      </Sheet>
    </div>
  );
}
