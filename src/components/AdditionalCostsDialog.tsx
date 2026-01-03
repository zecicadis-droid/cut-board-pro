import React, { useState } from 'react';
import { v4 as uuidv4 } from 'uuid';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { AdditionalCost, AdditionalCostCategory, ADDITIONAL_COST_CATEGORIES } from '@/types';
import { Plus, Trash2 } from 'lucide-react';
import { ScrollArea } from '@/components/ui/scroll-area';

interface AdditionalCostsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  costs: AdditionalCost[];
  onCostsChange: (costs: AdditionalCost[]) => void;
}

// Preddefinirani okovi s prosječnim cijenama
const PREDEFINED_ITEMS: { name: string; category: AdditionalCostCategory; defaultPrice: number }[] = [
  // Šarke
  { name: 'Šarka obična', category: 'sarke', defaultPrice: 2 },
  { name: 'Šarka sa amortizerjem', category: 'sarke', defaultPrice: 4 },
  { name: 'Šarka za ugaone elemente', category: 'sarke', defaultPrice: 6 },
  { name: 'Šarka za staklena vrata', category: 'sarke', defaultPrice: 8 },
  
  // Ručke
  { name: 'Ručka obična', category: 'rucke', defaultPrice: 3 },
  { name: 'Ručka metalna', category: 'rucke', defaultPrice: 8 },
  { name: 'Ručka dugmad', category: 'rucke', defaultPrice: 2 },
  { name: 'Profil ručka (1m)', category: 'rucke', defaultPrice: 15 },
  
  // Klizni mehanizmi
  { name: 'Klizna vodilica (par)', category: 'klizni_mehanizmi', defaultPrice: 25 },
  { name: 'Klizna vrata sistem', category: 'klizni_mehanizmi', defaultPrice: 80 },
  { name: 'Teleskopska vodilica', category: 'klizni_mehanizmi', defaultPrice: 35 },
  
  // Vodilice za ladice
  { name: 'Vodilica ladice 30cm', category: 'ladice', defaultPrice: 8 },
  { name: 'Vodilica ladice 40cm', category: 'ladice', defaultPrice: 10 },
  { name: 'Vodilica ladice 50cm', category: 'ladice', defaultPrice: 12 },
  { name: 'Vodilica ladice 60cm', category: 'ladice', defaultPrice: 14 },
  { name: 'Tandembox ladica', category: 'ladice', defaultPrice: 45 },
  
  // Tipli i spojnice
  { name: 'Tipla drvena (100kom)', category: 'tipli', defaultPrice: 5 },
  { name: 'Konfirmat vijak (100kom)', category: 'tipli', defaultPrice: 8 },
  { name: 'Ekscentar (10kom)', category: 'tipli', defaultPrice: 6 },
  { name: 'Minifiks (10kom)', category: 'tipli', defaultPrice: 8 },
  
  // Vijci
  { name: 'Vijci 3.5x16 (100kom)', category: 'vijci', defaultPrice: 3 },
  { name: 'Vijci 4x30 (100kom)', category: 'vijci', defaultPrice: 4 },
  { name: 'Vijci 4x50 (100kom)', category: 'vijci', defaultPrice: 5 },
  
  // Nogice
  { name: 'Nogica plastična', category: 'nogice', defaultPrice: 1 },
  { name: 'Nogica metalna podesiva', category: 'nogice', defaultPrice: 3 },
  { name: 'Nogica hrom', category: 'nogice', defaultPrice: 8 },
  { name: 'Točkić sa kočnicom', category: 'nogice', defaultPrice: 5 },
  
  // Nosači polica
  { name: 'Nosač police plastični', category: 'police', defaultPrice: 0.2 },
  { name: 'Nosač police metalni', category: 'police', defaultPrice: 0.5 },
  { name: 'Konzola za police', category: 'police', defaultPrice: 3 },
  
  // Brave
  { name: 'Brava cilindrična', category: 'brave', defaultPrice: 8 },
  { name: 'Brava za ladicu', category: 'brave', defaultPrice: 6 },
  { name: 'Magnetna bravica', category: 'brave', defaultPrice: 1.5 },
  
  // Soft close
  { name: 'Soft close amortizer', category: 'softclose', defaultPrice: 3 },
  { name: 'Push to open mehanizam', category: 'softclose', defaultPrice: 4 },
  { name: 'Lift mehanizam', category: 'softclose', defaultPrice: 25 },
  { name: 'Aventos HK-S', category: 'softclose', defaultPrice: 80 },
  
  // LED
  { name: 'LED traka (1m)', category: 'led', defaultPrice: 8 },
  { name: 'LED spot', category: 'led', defaultPrice: 12 },
  { name: 'LED trafo', category: 'led', defaultPrice: 15 },
  { name: 'Senzor za LED', category: 'led', defaultPrice: 10 },
];

export function AdditionalCostsDialog({
  open,
  onOpenChange,
  costs,
  onCostsChange,
}: AdditionalCostsDialogProps) {
  const [newCost, setNewCost] = useState<Partial<AdditionalCost>>({
    name: '',
    category: 'ostalo',
    quantity: 1,
    pricePerUnit: 0,
  });
  const [selectedPredefined, setSelectedPredefined] = useState<string>('');

  const handleAddCost = () => {
    if (!newCost.name || !newCost.pricePerUnit) return;

    const cost: AdditionalCost = {
      id: uuidv4(),
      name: newCost.name,
      category: newCost.category as AdditionalCostCategory,
      quantity: newCost.quantity || 1,
      pricePerUnit: newCost.pricePerUnit,
      total: (newCost.quantity || 1) * newCost.pricePerUnit,
    };

    onCostsChange([...costs, cost]);
    setNewCost({
      name: '',
      category: 'ostalo',
      quantity: 1,
      pricePerUnit: 0,
    });
    setSelectedPredefined('');
  };

  const handleSelectPredefined = (value: string) => {
    setSelectedPredefined(value);
    const item = PREDEFINED_ITEMS.find((i) => i.name === value);
    if (item) {
      setNewCost({
        name: item.name,
        category: item.category,
        quantity: 1,
        pricePerUnit: item.defaultPrice,
      });
    }
  };

  const handleRemoveCost = (id: string) => {
    onCostsChange(costs.filter((c) => c.id !== id));
  };

  const handleUpdateCost = (id: string, updates: Partial<AdditionalCost>) => {
    onCostsChange(
      costs.map((c) => {
        if (c.id === id) {
          const updated = { ...c, ...updates };
          updated.total = updated.quantity * updated.pricePerUnit;
          return updated;
        }
        return c;
      })
    );
  };

  const totalCosts = costs.reduce((sum, c) => sum + c.total, 0);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh]">
        <DialogHeader>
          <DialogTitle>Dodatni troškovi (okovi i pribor)</DialogTitle>
        </DialogHeader>

        <ScrollArea className="max-h-[60vh] pr-4">
          <div className="space-y-4">
            {/* Dodavanje novog troška */}
            <div className="p-4 border rounded-lg space-y-3 bg-muted/30">
              <h4 className="font-medium">Dodaj novi trošak</h4>

              <div className="grid grid-cols-2 gap-3">
                <div className="col-span-2">
                  <Label>Odaberi iz liste ili unesi ručno</Label>
                  <Select value={selectedPredefined} onValueChange={handleSelectPredefined}>
                    <SelectTrigger>
                      <SelectValue placeholder="Odaberi artikl..." />
                    </SelectTrigger>
                    <SelectContent>
                      {ADDITIONAL_COST_CATEGORIES.map((cat) => (
                        <React.Fragment key={cat.id}>
                          <div className="px-2 py-1 text-xs font-semibold text-muted-foreground bg-muted">
                            {cat.name}
                          </div>
                          {PREDEFINED_ITEMS.filter((i) => i.category === cat.id).map((item) => (
                            <SelectItem key={item.name} value={item.name}>
                              {item.name} - {item.defaultPrice.toFixed(2)} KM
                            </SelectItem>
                          ))}
                        </React.Fragment>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label>Naziv</Label>
                  <Input
                    value={newCost.name || ''}
                    onChange={(e) => setNewCost({ ...newCost, name: e.target.value })}
                    placeholder="Npr. Šarka Blum"
                  />
                </div>

                <div>
                  <Label>Kategorija</Label>
                  <Select
                    value={newCost.category}
                    onValueChange={(v) => setNewCost({ ...newCost, category: v as AdditionalCostCategory })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {ADDITIONAL_COST_CATEGORIES.map((cat) => (
                        <SelectItem key={cat.id} value={cat.id}>
                          {cat.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label>Količina</Label>
                  <Input
                    type="number"
                    min={1}
                    value={newCost.quantity || ''}
                    onChange={(e) => setNewCost({ ...newCost, quantity: parseInt(e.target.value) || 1 })}
                  />
                </div>

                <div>
                  <Label>Cijena (KM)</Label>
                  <Input
                    type="number"
                    min={0}
                    step={0.01}
                    value={newCost.pricePerUnit || ''}
                    onChange={(e) => setNewCost({ ...newCost, pricePerUnit: parseFloat(e.target.value) || 0 })}
                  />
                </div>
              </div>

              <Button onClick={handleAddCost} className="w-full gap-2">
                <Plus className="h-4 w-4" />
                Dodaj trošak
              </Button>
            </div>

            {/* Lista troškova */}
            {costs.length > 0 && (
              <div className="space-y-2">
                <h4 className="font-medium">Dodani troškovi</h4>
                {costs.map((cost) => (
                  <div
                    key={cost.id}
                    className="flex items-center gap-2 p-3 border rounded-lg"
                  >
                    <div className="flex-1 grid grid-cols-4 gap-2 items-center">
                      <span className="font-medium truncate" title={cost.name}>
                        {cost.name}
                      </span>
                      <Input
                        type="number"
                        min={1}
                        value={cost.quantity}
                        onChange={(e) =>
                          handleUpdateCost(cost.id, { quantity: parseInt(e.target.value) || 1 })
                        }
                        className="h-8"
                      />
                      <Input
                        type="number"
                        min={0}
                        step={0.01}
                        value={cost.pricePerUnit}
                        onChange={(e) =>
                          handleUpdateCost(cost.id, { pricePerUnit: parseFloat(e.target.value) || 0 })
                        }
                        className="h-8"
                      />
                      <span className="text-right font-medium">
                        {cost.total.toFixed(2)} KM
                      </span>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => handleRemoveCost(cost.id)}
                    >
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </ScrollArea>

        <DialogFooter className="flex justify-between items-center">
          <div className="text-lg font-bold">
            Ukupno: {totalCosts.toFixed(2)} KM
          </div>
          <Button onClick={() => onOpenChange(false)}>Zatvori</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
