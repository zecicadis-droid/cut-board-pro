import { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Check, Search } from 'lucide-react';
import {
  IVERICA_MATERIALS,
  MDF_LAK_MATERIALS,
  MEDIJAPAN_MATERIALS,
  MaterialOption,
} from '@/lib/materials';

interface MaterialSelectProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  selectedMaterial?: string;
  onSelect: (material: MaterialOption) => void;
}

export function MaterialSelect({
  open,
  onOpenChange,
  selectedMaterial,
  onSelect,
}: MaterialSelectProps) {
  const [search, setSearch] = useState('');

  const filterMaterials = (materials: MaterialOption[]) => {
    if (!search.trim()) return materials;
    const searchLower = search.toLowerCase();
    return materials.filter(
      (m) =>
        m.name.toLowerCase().includes(searchLower) ||
        m.description?.toLowerCase().includes(searchLower)
    );
  };

  const handleSelect = (material: MaterialOption) => {
    onSelect(material);
    onOpenChange(false);
  };

  const MaterialItem = ({ material }: { material: MaterialOption }) => (
    <button
      onClick={() => handleSelect(material)}
      className={`w-full text-left p-4 rounded-xl border transition-all ${
        selectedMaterial === material.id
          ? 'border-primary bg-primary/10'
          : 'border-border hover:border-primary/50 hover:bg-muted/50'
      }`}
    >
      <div className="flex items-center justify-between">
        <div className="flex-1">
          <div className="font-semibold text-foreground">{material.name}</div>
          {material.description && (
            <div className="text-sm text-muted-foreground mt-1">
              {material.description}
            </div>
          )}
          <div className="text-xs text-muted-foreground mt-1">
            Debljine: {material.thickness.join(', ')} mm
          </div>
        </div>
        {selectedMaterial === material.id && (
          <Check className="w-5 h-5 text-primary flex-shrink-0 ml-2" />
        )}
      </div>
    </button>
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg max-h-[85vh] flex flex-col">
        <DialogHeader>
          <DialogTitle className="text-xl">Odaberi Materijal</DialogTitle>
        </DialogHeader>

        {/* Pretraga */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
          <Input
            placeholder="Pretraži materijale..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10 h-12 rounded-xl"
          />
        </div>

        <Tabs defaultValue="iverica" className="flex-1 flex flex-col min-h-0">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="iverica">Iverica</TabsTrigger>
            <TabsTrigger value="mdf_lak">MDF Lak</TabsTrigger>
            <TabsTrigger value="medijapan">MDF</TabsTrigger>
          </TabsList>

          <TabsContent value="iverica" className="flex-1 min-h-0">
            <ScrollArea className="h-[400px] pr-4">
              <div className="space-y-2">
                {filterMaterials(IVERICA_MATERIALS).map((material) => (
                  <MaterialItem key={material.id} material={material} />
                ))}
                {filterMaterials(IVERICA_MATERIALS).length === 0 && (
                  <p className="text-center text-muted-foreground py-8">
                    Nema rezultata pretrage
                  </p>
                )}
              </div>
            </ScrollArea>
          </TabsContent>

          <TabsContent value="mdf_lak" className="flex-1 min-h-0">
            <ScrollArea className="h-[400px] pr-4">
              <div className="space-y-2">
                {filterMaterials(MDF_LAK_MATERIALS).map((material) => (
                  <MaterialItem key={material.id} material={material} />
                ))}
                {filterMaterials(MDF_LAK_MATERIALS).length === 0 && (
                  <p className="text-center text-muted-foreground py-8">
                    Nema rezultata pretrage
                  </p>
                )}
              </div>
            </ScrollArea>
          </TabsContent>

          <TabsContent value="medijapan" className="flex-1 min-h-0">
            <ScrollArea className="h-[400px] pr-4">
              <div className="space-y-2">
                {filterMaterials(MEDIJAPAN_MATERIALS).map((material) => (
                  <MaterialItem key={material.id} material={material} />
                ))}
                {filterMaterials(MEDIJAPAN_MATERIALS).length === 0 && (
                  <p className="text-center text-muted-foreground py-8">
                    Nema rezultata pretrage
                  </p>
                )}
              </div>
            </ScrollArea>
          </TabsContent>
        </Tabs>

        <Button variant="outline" onClick={() => onOpenChange(false)} className="mt-4">
          Zatvori
        </Button>
      </DialogContent>
    </Dialog>
  );
}
