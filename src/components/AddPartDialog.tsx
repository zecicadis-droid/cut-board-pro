import { useState, useEffect } from 'react';
import { useProjects } from '@/hooks/useProjects';
import { useAppSettings } from '@/hooks/useAppSettings';
import { Part, DEFAULT_EDGE_BANDING, EdgeBanding } from '@/types';
import { MaterialSelect } from '@/components/MaterialSelect';
import { getMaterialById, MaterialOption } from '@/lib/materials';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { canRotatePart } from '@/lib/nesting';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { ChevronRight } from 'lucide-react';
import { toast } from 'sonner';
import { EdgeSideControls } from '@/components/EdgeBandingControls';
import { panelRole as getPanelRole } from '@/lib/edge-banding';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

interface AddPartDialogProps {
  projectId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editPartId?: string | null;
}

export function AddPartDialog({
  projectId,
  open,
  onOpenChange,
  editPartId,
}: AddPartDialogProps) {
  const { getProject, addPart, updatePart } = useProjects();
  const { settings: appSettings, setDefaultMaterial } = useAppSettings();
  const project = getProject(projectId);

  const [length, setLength] = useState('');
  const [width, setWidth] = useState('');
  const [quantity, setQuantity] = useState('1');
  const [notes, setNotes] = useState('');
  const [edgeBanding, setEdgeBanding] = useState<EdgeBanding>(DEFAULT_EDGE_BANDING);
  const [panelRole, setPanelRole] = useState<Part['panelRole']>('body');
  const [material, setMaterial] = useState('');
  const [materialName, setMaterialName] = useState('');
  const [allowRotation,setAllowRotation] = useState(true);
  const [showMaterialSelect, setShowMaterialSelect] = useState(false);

  // Popuni formu ako uredujemo postojeci dio
  useEffect(() => {
    if (editPartId && project) {
      const part = project.parts.find((p) => p.id === editPartId);
      if (part) {
        setLength(part.length.toString());
        setWidth(part.width.toString());
        setQuantity(part.quantity.toString());
        setNotes(part.notes || '');
        setEdgeBanding(part.edgeBanding || DEFAULT_EDGE_BANDING);
        setPanelRole(getPanelRole(part));
        setMaterial(part.material);
        setMaterialName(part.materialName || '');
        setAllowRotation(canRotatePart(part));
      }
    } else {
      // Reset forme za novi dio - koristi globalni default materijal
      setLength('');
      setWidth('');
      setQuantity('1');
      setNotes('');
      setEdgeBanding(DEFAULT_EDGE_BANDING);
      setPanelRole('body');
      setMaterial(appSettings.defaultMaterial);
      setMaterialName(appSettings.defaultMaterialName);
      setAllowRotation(canRotatePart({material:appSettings.defaultMaterial,materialName:appSettings.defaultMaterialName} as Part));
    }
  }, [editPartId, project, open, appSettings.defaultMaterial, appSettings.defaultMaterialName]);

  const handleMaterialSelect = (mat: MaterialOption) => {
    setMaterial(mat.id);
    setMaterialName(mat.name);
    setAllowRotation(canRotatePart({material:mat.id,materialName:mat.name} as Part));
    // Memorisi kao default za buducnost
    setDefaultMaterial(mat.id, mat.name);
  };

  const handleSave = () => {
    if (!material) {
      toast.error('Odaberite materijal');
      return;
    }

    const lengthNum = parseFloat(length);
    const widthNum = parseFloat(width);
    const quantityNum = parseInt(quantity);

    if (isNaN(lengthNum) || lengthNum <= 0) {
      toast.error('Unesite ispravnu mjeru (U smijeru goda)');
      return;
    }

    if (isNaN(widthNum) || widthNum <= 0) {
      toast.error('Unesite ispravnu mjeru (Kontra smijera goda)');
      return;
    }

    if (isNaN(quantityNum) || quantityNum <= 0) {
      toast.error('Unesite ispravnu kolicinu');
      return;
    }

    const partData: Omit<Part, 'id'> = {
      length: lengthNum,
      width: widthNum,
      quantity: quantityNum,
      notes: notes.trim() || undefined,
      edgeBanding: edgeBanding,
      material: material,
      materialName: materialName,
      allowRotation,
      panelRole,
    };

    if (editPartId) {
      updatePart(projectId, editPartId, partData);
      toast.success('Dio je azuriran');
    } else {
      addPart(projectId, partData);
      toast.success('Dio je dodan');
    }

    onOpenChange(false);
  };

  const handleClose = () => {
    onOpenChange(false);
  };

  const cycleEdgeBanding = (key: 'uSmjeruGoda' | 'kontraSmjeraGoda') => {
    setEdgeBanding((prev) => ({
      ...prev,
      sides: undefined,
      [key]: ((prev[key] + 1) % 3) as 0 | 1 | 2,
    }));
  };

  const getEdgeBandingLabel = (value: 0 | 1 | 2) => {
    if (value === 0) return '-';
    if (value === 1) return '1X';
    return '2X';
  };

  const getEdgeBandingClass = (value: 0 | 1 | 2) => {
    if (value === 0) return 'bg-muted text-muted-foreground';
    if (value === 1) return 'bg-primary/20 text-primary border-primary';
    return 'bg-primary text-primary-foreground';
  };

  return (
    <>
      <Dialog open={open && !showMaterialSelect} onOpenChange={handleClose}>
        <DialogContent className="sm:max-w-md max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-xl">
              {editPartId ? 'Uredi Dio' : 'Dodaj Novi Dio'}
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4 py-4">
            {/* Izbor materijala - NA PRVOM MJESTU */}
            <div>
              <Label className="label-workshop">Materijal *</Label>
              <button
                onClick={() => setShowMaterialSelect(true)}
                className="w-full flex items-center justify-between p-3 mt-1 rounded-xl border border-border hover:border-primary/50 hover:bg-muted/50 transition-all"
              >
                <div className="text-left">
                  <div className="font-semibold text-foreground">
                    {materialName || getMaterialById(material)?.name || 'Odaberi materijal'}
                  </div>
                </div>
                <ChevronRight className="w-5 h-5 text-muted-foreground" />
              </button>
            </div>

            {/* Dimenzije - Smjer goda */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="part-length" className="label-workshop">
                  U smijeru goda (mm) *
                </Label>
                <Input
                  id="part-length"
                  type="number"
                  value={length}
                  onChange={(e) => setLength(e.target.value)}
                  className="input-workshop mt-1"
                  placeholder="npr. 800"
                  inputMode="decimal"
                />
              </div>

              <div>
                <Label htmlFor="part-width" className="label-workshop">
                  Kontra smijera goda (mm) *
                </Label>
                <Input
                  id="part-width"
                  type="number"
                  value={width}
                  onChange={(e) => setWidth(e.target.value)}
                  className="input-workshop mt-1"
                  placeholder="npr. 400"
                  inputMode="decimal"
                />
              </div>
            </div>

            <div className="flex items-center justify-between gap-3"><Label htmlFor="allow-rotation">Slobodna rotacija pri rezanju</Label><Switch id="allow-rotation" checked={allowRotation} onCheckedChange={setAllowRotation}/></div>
            <div className="space-y-2"><Label htmlFor="panel-role">Vrsta panela</Label><Select value={panelRole ?? 'body'} onValueChange={v => setPanelRole(v as Part['panelRole'])}><SelectTrigger id="panel-role"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="front">Fronta / vidljiva ivica</SelectItem><SelectItem value="body">Korpus / polica</SelectItem><SelectItem value="back">Leđa</SelectItem><SelectItem value="counter">Radna ploča</SelectItem></SelectContent></Select></div>
            {/* Kant - direktno ispod dimenzija */}
            <div className="space-y-3">
              <Label className="label-workshop text-base font-semibold">
                Kant (ABS traka)
              </Label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => cycleEdgeBanding('uSmjeruGoda')}
                  className={`p-3 rounded-xl border-2 transition-all text-center ${getEdgeBandingClass(edgeBanding.uSmjeruGoda)}`}
                >
                  <span className="text-xs block mb-1">U smijeru goda</span>
                  <span className="text-lg font-bold">{getEdgeBandingLabel(edgeBanding.uSmjeruGoda)}</span>
                </button>
                <button
                  type="button"
                  onClick={() => cycleEdgeBanding('kontraSmjeraGoda')}
                  className={`p-3 rounded-xl border-2 transition-all text-center ${getEdgeBandingClass(edgeBanding.kontraSmjeraGoda)}`}
                >
                  <span className="text-xs block mb-1">Kontra smijera goda</span>
                  <span className="text-lg font-bold">{getEdgeBandingLabel(edgeBanding.kontraSmjeraGoda)}</span>
                </button>
              </div>
              <EdgeSideControls part={{ id: editPartId ?? 'new', length: Number(length), width: Number(width), quantity: Number(quantity), material, materialName, panelRole, edgeBanding }} policy={project?.settings.edgePolicy ?? appSettings.edgePolicy} onChange={setEdgeBanding} />
            </div>

            <div>
              <Label htmlFor="part-quantity" className="label-workshop">
                Kolicina (kom)
              </Label>
              <Input
                id="part-quantity"
                type="number"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                className="input-workshop mt-1"
                min="1"
                inputMode="numeric"
              />
            </div>

            {/* Napomena */}
            <div>
              <Label htmlFor="part-notes" className="label-workshop">
                Napomena (opcionalno)
              </Label>
              <Textarea
                id="part-notes"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="mt-1 min-h-[60px] text-base rounded-xl"
                placeholder="npr. Specijalne upute"
              />
            </div>
          </div>

          {/* Akcije */}
          <div className="flex gap-3">
            <Button
              variant="outline"
              className="flex-1 h-12 rounded-xl"
              onClick={handleClose}
            >
              Odustani
            </Button>
            <Button
              className="flex-1 h-12 rounded-xl bg-primary text-primary-foreground"
              onClick={handleSave}
            >
              {editPartId ? 'Spremi' : 'Dodaj'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Material Select kao zasebni dijalog */}
      <MaterialSelect
        open={showMaterialSelect}
        onOpenChange={setShowMaterialSelect}
        selectedMaterial={material}
        onSelect={handleMaterialSelect}
      />
    </>
  );
}
