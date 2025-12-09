import { useState, useEffect } from 'react';
import { useProjects } from '@/hooks/useProjects';
import { Part, DEFAULT_EDGE_BANDING, EdgeBanding } from '@/types';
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
import { Checkbox } from '@/components/ui/checkbox';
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
      }
    } else {
      // Reset forme za novi dio
      setName('');
      setLength('');
      setWidth('');
      setThickness(project?.settings.sheetThickness.toString() || '18');
      setQuantity('1');
      setNotes('');
      setEdgeBanding(DEFAULT_EDGE_BANDING);
    }
  }, [editPartId, project, open]);

  const handleSave = () => {
    if (!name.trim()) {
      toast.error('Unesite naziv dijela');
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
      name: name.trim(),
      length: lengthNum,
      width: widthNum,
      thickness: thicknessNum || project?.settings.sheetThickness || 18,
      quantity: quantityNum,
      notes: notes.trim() || undefined,
      edgeBanding: edgeBanding,
      material: project?.settings.material,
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

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-md max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-xl">
            {editPartId ? 'Uredi Dio' : 'Dodaj Novi Dio'}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {/* Naziv */}
          <div>
            <Label htmlFor="part-name" className="label-workshop">
              Naziv dijela *
            </Label>
            <Input
              id="part-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="input-workshop mt-1"
              placeholder="npr. Bočna stranica"
              autoFocus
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

          {/* Kant */}
          <div className="space-y-3">
            <Label className="label-workshop text-base font-semibold">
              Kant (ABS traka)
            </Label>
            <div className="grid grid-cols-1 gap-3 bg-muted/50 p-4 rounded-xl">
              <div className="flex items-center space-x-3">
                <Checkbox
                  id="kant-usmjeru"
                  checked={edgeBanding.uSmjeruGoda}
                  onCheckedChange={(checked) =>
                    setEdgeBanding((prev) => ({
                      ...prev,
                      uSmjeruGoda: checked === true,
                    }))
                  }
                  className="h-6 w-6"
                />
                <Label htmlFor="kant-usmjeru" className="text-base cursor-pointer flex-1">
                  U smjeru goda (dužina: {length || '0'} mm)
                </Label>
              </div>
              <div className="flex items-center space-x-3">
                <Checkbox
                  id="kant-kontra"
                  checked={edgeBanding.kontraSmjeraGoda}
                  onCheckedChange={(checked) =>
                    setEdgeBanding((prev) => ({
                      ...prev,
                      kontraSmjeraGoda: checked === true,
                    }))
                  }
                  className="h-6 w-6"
                />
                <Label htmlFor="kant-kontra" className="text-base cursor-pointer flex-1">
                  Kontra smjera goda (širina: {width || '0'} mm)
                </Label>
              </div>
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
  );
}
