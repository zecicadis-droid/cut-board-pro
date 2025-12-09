import { useState, useEffect } from 'react';
import { useProjects } from '@/hooks/useProjects';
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
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { ChevronRight } from 'lucide-react';
import { toast } from 'sonner';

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
  const project = getProject(projectId);

  const [name, setName] = useState('');
  const [length, setLength] = useState('');
  const [width, setWidth] = useState('');
  const [thickness, setThickness] = useState('');
  const [quantity, setQuantity] = useState('1');
  const [notes, setNotes] = useState('');
  const [edgeBanding, setEdgeBanding] = useState<EdgeBanding>(DEFAULT_EDGE_BANDING);
  const [material, setMaterial] = useState('');
  const [materialName, setMaterialName] = useState('');
  const [showMaterialSelect, setShowMaterialSelect] = useState(false);

  // Popuni formu ako uređujemo postojeći dio
  useEffect(() => {
    if (editPartId && project) {
      const part = project.parts.find((p) => p.id === editPartId);
      if (part) {
        setName(part.name);
        setLength(part.length.toString());
        setWidth(part.width.toString());
        setThickness(part.thickness.toString());
        setQuantity(part.quantity.toString());
        setNotes(part.notes || '');
        setEdgeBanding(part.edgeBanding || DEFAULT_EDGE_BANDING);
        setMaterial(part.material);
        setMaterialName(part.materialName || '');
      }
    } else if (project) {
      // Reset forme za novi dio
      setName('');
      setLength('');
      setWidth('');
      setThickness(project.settings.sheetThickness.toString() || '18');
      setQuantity('1');
      setNotes('');
      setEdgeBanding(DEFAULT_EDGE_BANDING);
      setMaterial(project.settings.defaultMaterial);
      setMaterialName(project.settings.defaultMaterialName || '');
    }
  }, [editPartId, project, open]);

  const handleMaterialSelect = (mat: MaterialOption) => {
    setMaterial(mat.id);
    setMaterialName(mat.name);
    if (mat.thickness.length > 0) {
      setThickness(mat.thickness[0].toString());
    }
  };

  const handleSave = () => {
    if (!material) {
      toast.error('Odaberite materijal');
      return;
    }

    const lengthNum = parseFloat(length);
    const widthNum = parseFloat(width);
    const thicknessNum = parseFloat(thickness);
    const quantityNum = parseInt(quantity);

    if (isNaN(lengthNum) || lengthNum <= 0) {
      toast.error('Unesite ispravnu mjeru (U smjeru goda)');
      return;
    }

    if (isNaN(widthNum) || widthNum <= 0) {
      toast.error('Unesite ispravnu mjeru (Kontra smjera goda)');
      return;
    }

    if (isNaN(quantityNum) || quantityNum <= 0) {
      toast.error('Unesite ispravnu količinu');
      return;
    }

    const partData: Omit<Part, 'id'> = {
      name: name.trim() || materialName || material,
      length: lengthNum,
      width: widthNum,
      thickness: thicknessNum || project?.settings.sheetThickness || 18,
      quantity: quantityNum,
      notes: notes.trim() || undefined,
      edgeBanding: edgeBanding,
      material: material,
      materialName: materialName,
    };

    if (editPartId) {
      updatePart(projectId, editPartId, partData);
      toast.success('Dio je ažuriran');
    } else {
      addPart(projectId, partData);
      toast.success('Dio je dodan');
    }

    onOpenChange(false);
  };

  const handleClose = () => {
    onOpenChange(false);
  };

  const cycleEdgeBanding = (key: keyof EdgeBanding) => {
    setEdgeBanding((prev) => ({
      ...prev,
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

            {/* Naziv */}
            <div>
              <Label htmlFor="part-name" className="label-workshop">
                Naziv dijela (opcionalno)
              </Label>
              <Input
                id="part-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="input-workshop mt-1"
                placeholder="npr. Bočna stranica"
              />
            </div>

            {/* Dimenzije - Smjer goda */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="part-length" className="label-workshop">
                  U smjeru goda (mm) *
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
                  Kontra smjera goda (mm) *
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
                  <span className="text-xs block mb-1">U smjeru goda</span>
                  <span className="text-lg font-bold">{getEdgeBandingLabel(edgeBanding.uSmjeruGoda)}</span>
                </button>
                <button
                  type="button"
                  onClick={() => cycleEdgeBanding('kontraSmjeraGoda')}
                  className={`p-3 rounded-xl border-2 transition-all text-center ${getEdgeBandingClass(edgeBanding.kontraSmjeraGoda)}`}
                >
                  <span className="text-xs block mb-1">Kontra smjera goda</span>
                  <span className="text-lg font-bold">{getEdgeBandingLabel(edgeBanding.kontraSmjeraGoda)}</span>
                </button>
              </div>
              <p className="text-xs text-muted-foreground text-center">
                Klikni za promjenu: - → 1X → 2X
              </p>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="part-thickness" className="label-workshop">
                  Debljina (mm)
                </Label>
                <Input
                  id="part-thickness"
                  type="number"
                  value={thickness}
                  onChange={(e) => setThickness(e.target.value)}
                  className="input-workshop mt-1"
                  placeholder="18"
                  inputMode="decimal"
                />
              </div>

              <div>
                <Label htmlFor="part-quantity" className="label-workshop">
                  Količina (kom)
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
