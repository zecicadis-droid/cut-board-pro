import { useState, useMemo, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { toPng } from 'html-to-image';
import {
  ArrowLeft,
  Plus,
  FileText,
  Download,
  Settings,
  MoreVertical,
  Trash2,
  Copy,
  Edit2,
  Layers,
  Calculator,
  Wrench,
  Clock,
  Image,
  DollarSign,
} from 'lucide-react';
import { useProjects } from '@/hooks/useProjects';
import { useAppSettings } from '@/hooks/useAppSettings';
import { calculateNesting } from '@/lib/nesting';
import { calculateProjectPrice } from '@/lib/price-calculator';
import {
  generatePartsPDF,
  generateNestingPDF,
  exportToCSV,
} from '@/lib/pdf-generator';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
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
import { AddPartDialog } from '@/components/AddPartDialog';
import { NestingPreview } from '@/components/NestingPreview';
import { AdditionalCostsDialog } from '@/components/AdditionalCostsDialog';
import { LaborCostDialog } from '@/components/LaborCostDialog';
import { MaterialPricesDialog } from '@/components/MaterialPricesDialog';
import { AdditionalCost } from '@/types';
import { toast } from 'sonner';
import { estimateHardware, estimateManualHardware, mergeHardwareCosts } from '@/lib/hardware';
import { manualPlanToBoards } from '@/lib/manual-drawing';
import { HardwareEstimate } from '@/components/HardwareEstimate';
import { EdgeSummary } from '@/components/EdgeBandingControls';
import { kantText } from '@/lib/edge-banding';

export default function ProjectDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { getProject, updateProject, deletePart, duplicatePart } = useProjects();
  const { settings: appSettings, updateSettings } = useAppSettings();
  const [showAddPart, setShowAddPart] = useState(false);
  const [editingPartId, setEditingPartId] = useState<string | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [partToDelete, setPartToDelete] = useState<string | null>(null);
  const [showNesting, setShowNesting] = useState(false);
  const [selectedMaterialForNesting, setSelectedMaterialForNesting] = useState<string | null>(null);
  const [showPriceDetails, setShowPriceDetails] = useState(false);
  const [showAdditionalCosts, setShowAdditionalCosts] = useState(false);
  const [showLaborCost, setShowLaborCost] = useState(false);
  const [showMaterialPrices, setShowMaterialPrices] = useState(false);
  const invoiceRef = useRef<HTMLDivElement>(null);

  const project = id ? getProject(id) : undefined;
  
  // Lokalne state koje se spremaju u projekt
  const additionalCosts = project?.additionalCosts ?? [];
  const [laborHours, setLaborHours] = useState(project?.laborHours || 0);
  
  // Spremi troškove u projekt kad se promijene
  const handleAdditionalCostsChange = (costs: AdditionalCost[]) => {
    if (id) {
      updateProject(id, { additionalCosts: costs });
    }
  };
  
  const handleLaborHoursChange = (hours: number) => {
    setLaborHours(hours);
    if (id) {
      updateProject(id, { laborHours: hours });
    }
  };


  // Grupiraj dijelove po materijalu
  const materialGroups = useMemo(() => {
    if (!project) return {};
    const groups: Record<string, typeof project.parts> = {};
    project.parts.forEach((part) => {
      const key = part.material || 'nepoznato';
      if (!groups[key]) groups[key] = [];
      groups[key].push(part);
    });
    return groups;
  }, [project]);

  // Izracunaj cijene
  const priceCalculation = useMemo(() => {
    if (!project || project.parts.length === 0) return null;
    return calculateProjectPrice(
      project.parts, 
      { ...project.settings, edgePolicy: project.settings.edgePolicy ?? appSettings.edgePolicy },
      appSettings.materialPrices,
      appSettings.edgeBandingPricePerMeter,
      appSettings.priceType,
      appSettings.edgeBandingPrices
    );
  }, [project, appSettings]);

  if (!project) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-xl font-semibold mb-2">Projekt nije pronaden</h2>
          <Button onClick={() => navigate('/')}>Nazad na listu</Button>
        </div>
      </div>
    );
  }

  const totalParts = project.parts.reduce((sum, p) => sum + p.quantity, 0);

  const handleDeletePart = () => {
    if (partToDelete && id) {
      deletePart(id, partToDelete);
      setPartToDelete(null);
      toast.success('Dio je obrisan');
    }
    setDeleteDialogOpen(false);
  };

  const handleDuplicatePart = (partId: string) => {
    if (id) {
      duplicatePart(id, partId);
      toast.success('Dio je dupliciran');
    }
  };

  const handleExportPDF = () => {
    generatePartsPDF({ ...project, settings: { ...project.settings, edgePolicy: project.settings.edgePolicy ?? appSettings.edgePolicy } });
    toast.success('PDF lista dijelova je preuzeta');
  };

  const handleExportNesting = (materialId?: string) => {
    const partsToNest = materialId 
      ? project.parts.filter(p => p.material === materialId)
      : project.parts;
    
    if (partsToNest.length === 0) {
      toast.error('Nema dijelova za nesting');
      return;
    }

    const nestingResult = calculateNesting(partsToNest, project.settings);
    const materialName = materialId 
      ? partsToNest[0]?.materialName || materialId
      : 'Svi materijali';
    
    generateNestingPDF(project, nestingResult, materialName);
    toast.success(`PDF nesting plana za ${materialName} je preuzet`);
  };

  const handleExportCSV = () => {
    exportToCSV(project);
    toast.success('CSV je preuzet');
  };

  const uniqueMaterials = Object.keys(materialGroups);

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-card border-b border-border px-4 py-3 safe-top">
        <div className="max-w-2xl mx-auto">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => navigate('/')}
                className="rounded-xl"
              >
                <ArrowLeft className="w-5 h-5" />
              </Button>
              <div>
                <h1 className="font-semibold text-foreground truncate max-w-[200px]">
                  {project.name}
                </h1>
                <p className="text-xs text-muted-foreground">
                  {project.parts.length} vrsta • {totalParts} komada
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" size="icon" className="rounded-xl">
                    <Download className="w-5 h-5" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onClick={handleExportPDF}>
                    <FileText className="w-4 h-4 mr-2" />
                    PDF Lista dijelova
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  {uniqueMaterials.map((materialId) => (
                    <DropdownMenuItem 
                      key={materialId}
                      onClick={() => handleExportNesting(materialId)}
                    >
                      <Layers className="w-4 h-4 mr-2" />
                      Nesting: {materialGroups[materialId][0]?.materialName || materialId}
                    </DropdownMenuItem>
                  ))}
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={handleExportCSV}>
                    <Download className="w-4 h-4 mr-2" />
                    Export CSV
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>

              <Button
                variant="outline"
                size="icon"
                onClick={() => navigate(`/project/${id}/settings`)}
                className="rounded-xl"
              >
                <Settings className="w-5 h-5" />
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Content */}
      <main className="px-4 py-6 max-w-2xl mx-auto pb-32">
        {project.furniturePlan && <Button variant="outline" className="w-full h-12 mb-4" onClick={() => navigate(`/kitchen?project=${project.id}`)}><Edit2 className="w-4 h-4 mr-2" />Uredi raspored u 3D</Button>}
        {project.manualPlan && <Button variant="outline" className="w-full h-12 mb-4" onClick={() => navigate(`/drawing?project=${project.id}`)}><Edit2 className="w-4 h-4 mr-2" />Uredi ručni nacrt</Button>}
        {/* Info kartica */}
        <div className="card-elevated p-4 mb-6">
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <span className="text-muted-foreground">Dimenzije ploce:</span>
              <p className="font-medium">
                {project.settings.sheetLength} x {project.settings.sheetWidth} mm
              </p>
            </div>
            <div>
              <span className="text-muted-foreground">Materijala:</span>
              <p className="font-medium">{uniqueMaterials.length} vrsta</p>
            </div>
            <div>
              <span className="text-muted-foreground">Cijena ({appSettings.priceType === 'sqm' ? 'po m²' : 'po ploci'}):</span>
              <button
                onClick={() => setShowPriceDetails(true)}
                className="flex items-center gap-1 font-bold text-primary hover:underline"
              >
                {priceCalculation?.totalPrice.toFixed(2) || '0.00'} KM
                <Calculator className="w-3 h-3" />
              </button>
            </div>
          </div>

          <div className="flex flex-wrap gap-2 mt-4">
            {uniqueMaterials.map((materialId) => (
              <Button
                key={materialId}
                variant="secondary"
                size="sm"
                className="flex-1"
                onClick={() => {
                  setSelectedMaterialForNesting(materialId);
                  setShowNesting(true);
                }}
              >
                <Layers className="w-4 h-4 mr-1" />
                {materialGroups[materialId][0]?.materialName?.split(' ')[0] || materialId}
              </Button>
            ))}
          </div>
        </div>

        {project.furniturePlan && <HardwareEstimate costs={estimateHardware(project.furniturePlan.config,project.furniturePlan.runs,appSettings.hardwarePrices)} onApply={()=> { const plan=project.furniturePlan; if(!plan) return; handleAdditionalCostsChange(mergeHardwareCosts(additionalCosts,estimateHardware(plan.config,plan.runs,appSettings.hardwarePrices))); toast.success('Okovi su dodani predračunu.'); }} />}
        {project.manualPlan && <HardwareEstimate costs={estimateManualHardware(manualPlanToBoards(project.manualPlan),appSettings.hardwarePrices)} onApply={()=> { const plan=project.manualPlan; if(!plan) return; handleAdditionalCostsChange(mergeHardwareCosts(additionalCosts,estimateManualHardware(manualPlanToBoards(plan),appSettings.hardwarePrices))); toast.success('Okovi su dodani predračunu.'); }} />}
        {/* Lista dijelova - grupirano po materijalu */}
        {project.parts.length === 0 ? (
          <div className="text-center py-12">
            <div className="w-16 h-16 bg-muted rounded-2xl mx-auto mb-4 flex items-center justify-center">
              <Plus className="w-8 h-8 text-muted-foreground" />
            </div>
            <h2 className="text-lg font-semibold mb-2">Nema dijelova</h2>
            <p className="text-muted-foreground mb-4">
              Dodaj prvi dio za ovaj projekt
            </p>
            <Button
              onClick={() => setShowAddPart(true)}
              className="btn-workshop bg-primary text-primary-foreground"
            >
              <Plus className="w-5 h-5 mr-2" />
              Dodaj Komad
            </Button>
          </div>
        ) : (
          <div className="space-y-6">
            {Object.entries(materialGroups).map(([materialId, parts]) => (
              <div key={materialId}>
                <div className="flex items-center justify-between mb-3">
                  <h2 className="font-semibold text-base bg-primary/10 text-primary px-3 py-1 rounded-lg">
                    {parts[0]?.materialName || materialId}
                  </h2>
                  <span className="text-sm text-muted-foreground">
                    {parts.length} vrsta • {parts.reduce((s, p) => s + p.quantity, 0)} kom
                  </span>
                </div>

                <div className="space-y-3">
                  {parts.map((part, index) => (
                    <div
                      key={part.id}
                      className="card-elevated p-4 list-item-enter"
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-2">
                            <span className="w-6 h-6 bg-primary/10 text-primary rounded-md flex items-center justify-center text-xs font-semibold">
                              {index + 1}
                            </span>
                            <h3 className="font-semibold text-foreground truncate">
                              {part.length} x {part.width} mm
                            </h3>
                          </div>

                          <div className="grid grid-cols-2 gap-2 text-sm">
                            <div className="bg-muted rounded-lg p-2 text-center">
                              <span className="text-[10px] text-muted-foreground block leading-tight">U smijeru goda</span>
                              <span className="font-semibold text-sm">{part.length}</span>
                            </div>
                            <div className="bg-muted rounded-lg p-2 text-center">
                              <span className="text-[10px] text-muted-foreground block leading-tight">Kontra goda</span>
                              <span className="font-semibold text-sm">{part.width}</span>
                            </div>
                            <div className="bg-muted rounded-lg p-2 col-span-2">
                              <span className="text-[10px] text-muted-foreground block leading-tight">Kant</span>
                              <span className="text-xs whitespace-pre-line break-words">{kantText(part, project.settings.edgePolicy ?? appSettings.edgePolicy)}</span>
                            </div>
                          </div>

                          <div className="mt-2 flex items-center gap-2">
                            <span className="text-xs bg-secondary px-2 py-0.5 rounded">
                              {part.quantity} kom
                            </span>
                            {part.notes && (
                              <span className="text-xs text-muted-foreground truncate">
                                📝 {part.notes}
                              </span>
                            )}
                          </div>
                        </div>

                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" className="flex-shrink-0 ml-2">
                              <MoreVertical className="w-5 h-5" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem
                              onClick={() => setEditingPartId(part.id)}
                            >
                              <Edit2 className="w-4 h-4 mr-2" />
                              Uredi
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() => handleDuplicatePart(part.id)}
                            >
                              <Copy className="w-4 h-4 mr-2" />
                              Dupliciraj
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              className="text-destructive"
                              onClick={() => {
                                setPartToDelete(part.id);
                                setDeleteDialogOpen(true);
                              }}
                            >
                              <Trash2 className="w-4 h-4 mr-2" />
                              Obrisi
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
        <EdgeSummary parts={project.parts} policy={project.settings.edgePolicy ?? appSettings.edgePolicy} />
      </main>

      {/* FAB */}
      <button
        onClick={() => setShowAddPart(true)}
        className="fab"
        aria-label="Dodaj komad"
      >
        <Plus className="w-7 h-7" />
      </button>

      {/* Add/Edit Part Dialog */}
      <AddPartDialog
        projectId={project.id}
        open={showAddPart || !!editingPartId}
        onOpenChange={(open) => {
          if (!open) {
            setShowAddPart(false);
            setEditingPartId(null);
          }
        }}
        editPartId={editingPartId}
      />

      {/* Delete Confirmation */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Obrisati dio?</AlertDialogTitle>
            <AlertDialogDescription>
              Ovaj dio ce biti trajno obrisan iz projekta.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Odustani</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeletePart}
              className="bg-destructive text-destructive-foreground"
            >
              Obrisi
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Nesting Preview */}
      <NestingPreview
        project={project}
        open={showNesting}
        onOpenChange={setShowNesting}
        materialFilter={selectedMaterialForNesting}
      />

      {/* Price Details Sheet */}
      <Sheet open={showPriceDetails} onOpenChange={setShowPriceDetails}>
        <SheetContent side="bottom" className="h-[85vh] overflow-y-auto">
          <SheetHeader className="mb-4">
            <SheetTitle className="flex items-center gap-2">
              <Calculator className="w-5 h-5" />
              Detaljna kalkulacija cijena
            </SheetTitle>
          </SheetHeader>

          {priceCalculation && (
            <div ref={invoiceRef} className="space-y-6 bg-background p-4 rounded-lg">
              {/* Zaglavlje računa */}
              <div className="text-center pb-4 border-b">
                <h2 className="text-xl font-bold">{project?.name}</h2>
                <p className="text-sm text-muted-foreground">
                  Datum: {new Date().toLocaleDateString('hr-HR')}
                </p>
              </div>

              {/* Cijene materijala */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <h3 className="font-semibold">Materijali (ploče)</h3>
                  <Button variant="ghost" size="sm" onClick={() => setShowMaterialPrices(true)}>
                    <DollarSign className="w-4 h-4 mr-1" />
                    Cijene
                  </Button>
                </div>
                <div className="space-y-2">
                  {Object.entries(priceCalculation.materialPrices).map(([materialId, data]) => (
                    <div
                      key={materialId}
                      className="flex items-center justify-between p-3 bg-muted rounded-xl"
                    >
                      <div>
                        <p className="font-medium">{data.name}</p>
                        <p className="text-sm text-muted-foreground">
                          {data.sheets} ploča × {data.pricePerSheet.toFixed(2)} KM
                        </p>
                      </div>
                      <p className="font-bold text-lg">{data.total.toFixed(2)} KM</p>
                    </div>
                  ))}
                </div>
                <div className="flex justify-between items-center mt-3 pt-3 border-t border-border">
                  <span className="font-medium">Ukupno materijal:</span>
                  <span className="font-bold text-primary">
                    {priceCalculation.totalMaterialPrice.toFixed(2)} KM
                  </span>
                </div>
              </div>

              {/* Kant traka */}
              <div>
                <h3 className="font-semibold mb-3">Kant traka (ABS)</h3>
                <div className="p-3 bg-muted rounded-xl">
                  <div className="flex items-center justify-between mb-2">
                    <span>Ukupna dužina:</span>
                    <span className="font-medium">
                      {(priceCalculation.edgeBandingLength / 1000).toFixed(2)} m
                    </span>
                  </div>
                  <EdgeSummary parts={project.parts} policy={project.settings.edgePolicy ?? appSettings.edgePolicy} prices={appSettings.edgeBandingPrices ?? {}} fallback={appSettings.edgeBandingPricePerMeter} onPriceChange={(key, value) => { const prices = { ...appSettings.edgeBandingPrices }; if (value === undefined) delete prices[key]; else prices[key] = value; updateSettings({ edgeBandingPrices: prices }); }} />
                  <div className="flex items-center justify-between pt-2 border-t border-border">
                    <span className="font-medium">Ukupno kant:</span>
                    <span className="font-bold text-accent">
                      {priceCalculation.edgeBandingPrice.toFixed(2)} KM
                    </span>
                  </div>
                </div>
              </div>

              {/* Dodatni troškovi (okovi) */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <h3 className="font-semibold">Okovi i pribor</h3>
                  <Button variant="outline" size="sm" onClick={() => setShowAdditionalCosts(true)}>
                    <Wrench className="w-4 h-4 mr-1" />
                    Dodaj
                  </Button>
                </div>
                {additionalCosts.length > 0 ? (
                  <div className="space-y-2">
                    {additionalCosts.map((cost) => (
                      <div key={cost.id} className="flex items-center justify-between p-2 bg-muted rounded-lg">
                        <span className="text-sm">{cost.name} ({cost.quantity}x)</span>
                        <span className="font-medium">{cost.total.toFixed(2)} KM</span>
                      </div>
                    ))}
                    <div className="flex justify-between items-center pt-2 border-t">
                      <span className="font-medium">Ukupno okovi:</span>
                      <span className="font-bold">{additionalCosts.reduce((s, c) => s + c.total, 0).toFixed(2)} KM</span>
                    </div>
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground text-center py-3 bg-muted rounded-lg">
                    Nema dodatnih troškova. Klikni "Dodaj" za šarke, ručke, vodilice...
                  </p>
                )}
              </div>

              {/* Rad */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <h3 className="font-semibold">Cijena rada</h3>
                  <Button variant="outline" size="sm" onClick={() => setShowLaborCost(true)}>
                    <Clock className="w-4 h-4 mr-1" />
                    Postavi
                  </Button>
                </div>
                {laborHours > 0 ? (
                  <div className="p-3 bg-muted rounded-xl">
                    <div className="flex items-center justify-between mb-2">
                      <span>Sati rada:</span>
                      <span className="font-medium">{laborHours} h</span>
                    </div>
                    <div className="flex items-center justify-between mb-2">
                      <span>Cijena po satu:</span>
                      <span className="font-medium">{appSettings.laborCostPerHour.toFixed(2)} KM/h</span>
                    </div>
                    <div className="flex items-center justify-between pt-2 border-t">
                      <span className="font-medium">Ukupno rad:</span>
                      <span className="font-bold">{(laborHours * appSettings.laborCostPerHour).toFixed(2)} KM</span>
                    </div>
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground text-center py-3 bg-muted rounded-lg">
                    Klikni "Postavi" za dodavanje cijene rada
                  </p>
                )}
              </div>

              {/* Ukupno */}
              <div className="p-4 bg-primary/10 rounded-xl">
                <div className="flex items-center justify-between">
                  <span className="text-lg font-semibold">UKUPNA CIJENA:</span>
                  <span className="text-2xl font-bold text-primary">
                    {(
                      priceCalculation.totalPrice + 
                      additionalCosts.reduce((s, c) => s + c.total, 0) + 
                      (laborHours * appSettings.laborCostPerHour)
                    ).toFixed(2)} KM
                  </span>
                </div>
              </div>

              {/* Gumb za preuzimanje */}
              <div className="flex gap-2">
                <Button 
                  className="flex-1" 
                  onClick={async () => {
                    if (!invoiceRef.current) return;
                    try {
                      const dataUrl = await toPng(invoiceRef.current, {
                        quality: 0.95,
                        backgroundColor: '#ffffff',
                        pixelRatio: 2,
                      });
                      const link = document.createElement('a');
                      link.download = `racun_${project?.name.replace(/\s+/g, '_')}_${new Date().toISOString().split('T')[0]}.png`;
                      link.href = dataUrl;
                      link.click();
                      toast.success('Račun preuzet kao slika!');
                    } catch (error) {
                      toast.error('Greška prilikom preuzimanja');
                    }
                  }}
                >
                  <Image className="w-4 h-4 mr-2" />
                  Preuzmi račun kao JPG
                </Button>
              </div>

              {/* Napomena */}
              <p className="text-sm text-muted-foreground text-center">
                Cijene možeš promijeniti u postavkama materijala
              </p>
            </div>
          )}
        </SheetContent>
      </Sheet>

      {/* Additional Costs Dialog */}
      <AdditionalCostsDialog
        open={showAdditionalCosts}
        onOpenChange={setShowAdditionalCosts}
        costs={additionalCosts}
        onCostsChange={handleAdditionalCostsChange}
      />

      {/* Labor Cost Dialog */}
      <LaborCostDialog
        open={showLaborCost}
        onOpenChange={setShowLaborCost}
        laborHours={laborHours}
        onLaborHoursChange={handleLaborHoursChange}
      />

      {/* Material Prices Dialog */}
      <MaterialPricesDialog
        open={showMaterialPrices}
        onOpenChange={setShowMaterialPrices}
      />
    </div>
  );
}
