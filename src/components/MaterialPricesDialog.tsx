import React, { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useAppSettings } from '@/hooks/useAppSettings';
import { IVERICA_MATERIALS, MDF_LAK_MATERIALS, YILDIZ_MATERIALS } from '@/lib/materials';
import { Plus, Trash2 } from 'lucide-react';

interface MaterialPricesDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function MaterialPricesDialog({ open, onOpenChange }: MaterialPricesDialogProps) {
  const { settings, setMaterialPrice, addCustomMaterial, removeCustomMaterial } = useAppSettings();
  const [newCustomName, setNewCustomName] = useState('');

  const handleAddCustom = () => {
    if (newCustomName.trim()) {
      addCustomMaterial(newCustomName.trim());
      setNewCustomName('');
    }
  };

  const MaterialRow = ({ id, name }: { id: string; name: string }) => {
    const pricing = settings.materialPrices[id] || { pricePerSheet: 50, pricePerSqm: 10 };
    return (
      <div className="flex items-center gap-2 py-2 border-b">
        <span className="flex-1 text-sm truncate" title={name}>{name}</span>
        <div className="flex items-center gap-1">
          <Input
            type="number"
            min={0}
            step={0.01}
            value={pricing.pricePerSheet}
            onChange={(e) => setMaterialPrice(id, parseFloat(e.target.value) || 0, pricing.pricePerSqm)}
            className="w-20 h-8 text-sm"
          />
          <span className="text-xs text-muted-foreground">KM/ploča</span>
        </div>
        <div className="flex items-center gap-1">
          <Input
            type="number"
            min={0}
            step={0.01}
            value={pricing.pricePerSqm}
            onChange={(e) => setMaterialPrice(id, pricing.pricePerSheet, parseFloat(e.target.value) || 0)}
            className="w-20 h-8 text-sm"
          />
          <span className="text-xs text-muted-foreground">KM/m²</span>
        </div>
      </div>
    );
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[85vh]">
        <DialogHeader>
          <DialogTitle>Cijene materijala</DialogTitle>
        </DialogHeader>

        <Tabs defaultValue="iverica" className="w-full">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="iverica">Iverica</TabsTrigger>
            <TabsTrigger value="mdf">MDF Lak</TabsTrigger>
            <TabsTrigger value="vlastiti">Vlastiti</TabsTrigger>
          </TabsList>

          <TabsContent value="iverica">
            <ScrollArea className="h-[400px] pr-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2 py-2 text-xs font-semibold text-muted-foreground sticky top-0 bg-background">
                  <span className="flex-1">Materijal</span>
                  <span className="w-24 text-center">Cijena/ploča</span>
                  <span className="w-24 text-center">Cijena/m²</span>
                </div>
                {[...IVERICA_MATERIALS, ...YILDIZ_MATERIALS].map((mat) => (
                  <MaterialRow key={mat.id} id={mat.id} name={mat.name} />
                ))}
              </div>
            </ScrollArea>
          </TabsContent>

          <TabsContent value="mdf">
            <ScrollArea className="h-[400px] pr-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2 py-2 text-xs font-semibold text-muted-foreground sticky top-0 bg-background">
                  <span className="flex-1">Materijal</span>
                  <span className="w-24 text-center">Cijena/ploča</span>
                  <span className="w-24 text-center">Cijena/m²</span>
                </div>
                {MDF_LAK_MATERIALS.map((mat) => (
                  <MaterialRow key={mat.id} id={mat.id} name={mat.name} />
                ))}
              </div>
            </ScrollArea>
          </TabsContent>

          <TabsContent value="vlastiti">
            <div className="space-y-4">
              <div className="flex gap-2">
                <Input
                  value={newCustomName}
                  onChange={(e) => setNewCustomName(e.target.value)}
                  placeholder="Naziv novog materijala"
                  onKeyDown={(e) => e.key === 'Enter' && handleAddCustom()}
                />
                <Button onClick={handleAddCustom} className="gap-1">
                  <Plus className="h-4 w-4" />
                  Dodaj
                </Button>
              </div>

              <ScrollArea className="h-[350px] pr-4">
                <div className="space-y-1">
                  {settings.customMaterials.length === 0 ? (
                    <p className="text-center text-muted-foreground py-8">
                      Nema vlastitih materijala. Dodajte novi materijal iznad.
                    </p>
                  ) : (
                    <>
                      <div className="flex items-center gap-2 py-2 text-xs font-semibold text-muted-foreground sticky top-0 bg-background">
                        <span className="flex-1">Materijal</span>
                        <span className="w-24 text-center">Cijena/ploča</span>
                        <span className="w-24 text-center">Cijena/m²</span>
                        <span className="w-10"></span>
                      </div>
                      {settings.customMaterials.map((mat) => {
                        const pricing = settings.materialPrices[mat.id] || { pricePerSheet: 50, pricePerSqm: 10 };
                        return (
                          <div key={mat.id} className="flex items-center gap-2 py-2 border-b">
                            <span className="flex-1 text-sm truncate" title={mat.name}>{mat.name}</span>
                            <div className="flex items-center gap-1">
                              <Input
                                type="number"
                                min={0}
                                step={0.01}
                                value={pricing.pricePerSheet}
                                onChange={(e) => setMaterialPrice(mat.id, parseFloat(e.target.value) || 0, pricing.pricePerSqm)}
                                className="w-20 h-8 text-sm"
                              />
                            </div>
                            <div className="flex items-center gap-1">
                              <Input
                                type="number"
                                min={0}
                                step={0.01}
                                value={pricing.pricePerSqm}
                                onChange={(e) => setMaterialPrice(mat.id, pricing.pricePerSheet, parseFloat(e.target.value) || 0)}
                                className="w-20 h-8 text-sm"
                              />
                            </div>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => removeCustomMaterial(mat.id)}
                              className="h-8 w-8"
                            >
                              <Trash2 className="h-4 w-4 text-destructive" />
                            </Button>
                          </div>
                        );
                      })}
                    </>
                  )}
                </div>
              </ScrollArea>
            </div>
          </TabsContent>
        </Tabs>

        <div className="flex justify-end pt-4 border-t">
          <Button onClick={() => onOpenChange(false)}>Zatvori</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
