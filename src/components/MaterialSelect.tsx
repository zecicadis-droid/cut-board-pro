import { useRef, useState } from 'react';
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
import { Check, Search, Plus, Trash2, Upload, RotateCcw } from 'lucide-react';
import {
  IVERICA_MATERIALS,
  MDF_LAK_MATERIALS,
  YILDIZ_MATERIALS,
  BUILTIN_DECORS,
  MaterialOption,
} from '@/lib/materials';
import { useAppSettings } from '@/hooks/useAppSettings';
import { DecorSwatch } from './DecorSwatch';
import { prepareTextureUpload } from '@/lib/decor-images';
import { storageKey } from '@/lib/workshop-storage';
import { toast } from 'sonner';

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
  const [newMaterialName, setNewMaterialName] = useState('');
  const { settings, addCustomMaterial, removeCustomMaterial, setDecorTexture } = useAppSettings();
  const [uploadTarget, setUploadTarget] = useState<MaterialOption | null>(null);
  const [uploading, setUploading] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const upload = async (file?: File) => {
    if (!file || !uploadTarget) return;
    const id = uploadTarget.id;
    setUploading(true);
    try {
      const image = await prepareTextureUpload(file);
      setDecorTexture(id, image);
      const saved = JSON.parse(localStorage.getItem(storageKey('cutmaster_app_settings')) ?? '{}');
      if (saved.decorTextures?.[id] !== image) throw new Error('Slika nije spremljena. Oslobodite prostor na uređaju.');
      toast.success('Tekstura je spremljena.');
    } catch (error) { toast.error(error instanceof Error ? error.message : 'Slika se ne može učitati.'); }
    finally { setUploading(false); }
  };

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

  const handleAddCustom = () => {
    if (newMaterialName.trim()) {
      const newMat = addCustomMaterial(newMaterialName.trim());
      setNewMaterialName('');
      handleSelect(newMat);
    }
  };

  const MaterialItem = ({ material }: { material: MaterialOption }) => (
    <div className="flex items-center gap-1"><Button variant="outline"
      onClick={() => handleSelect(material)}
      className={`flex-1 min-w-0 h-auto text-left p-3 rounded-lg border transition-all ${
        selectedMaterial === material.id
          ? 'border-primary bg-primary/10'
          : 'border-border hover:border-primary/50 hover:bg-muted/50'
      }`}
    >
      <div className="flex items-center gap-3 w-full">
        <DecorSwatch material={material} image={settings.decorTextures?.[material.id]} />
        <div className="flex-1 min-w-0 whitespace-normal">
          <div className="font-semibold text-foreground">{material.name}</div>
          {material.description && (
            <div className="text-sm text-muted-foreground mt-1">
              {material.description}
            </div>
          )}
        </div>
        {selectedMaterial === material.id && (
          <Check className="w-5 h-5 text-primary flex-shrink-0 ml-2" />
        )}
      </div>
    </Button><Button variant="ghost" size="icon" disabled={uploading} aria-label={`Tekstura za ${material.name}`} title="Postavi teksturu" onClick={() => setUploadTarget(material)}><Upload className="h-4 w-4" /></Button></div>
  );

  const CustomMaterialItem = ({ material }: { material: MaterialOption }) => (
    <div className="flex items-center gap-2">
      <Button variant="outline"
        onClick={() => handleSelect(material)}
        className={`flex-1 min-w-0 h-auto text-left p-3 rounded-lg border transition-all ${
          selectedMaterial === material.id
            ? 'border-primary bg-primary/10'
            : 'border-border hover:border-primary/50 hover:bg-muted/50'
        }`}
      >
        <div className="flex items-center gap-3 w-full">
          <DecorSwatch material={material} image={settings.decorTextures?.[material.id]} />
          <div className="font-semibold text-foreground whitespace-normal break-words">{material.name}</div>
          {selectedMaterial === material.id && (
            <Check className="w-5 h-5 text-primary flex-shrink-0 ml-2" />
          )}
        </div>
      </Button>
      <Button variant="ghost" size="icon" disabled={uploading} aria-label={`Tekstura za ${material.name}`} onClick={() => setUploadTarget(material)}><Upload className="h-4 w-4" /></Button>
      <Button
        variant="ghost"
        size="icon"
        className="text-destructive hover:bg-destructive/10"
        onClick={() => removeCustomMaterial(material.id)}
      >
        <Trash2 className="w-4 h-4" />
      </Button>
    </div>
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg max-h-[85vh] block space-y-4 overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-xl">Odaberi Materijal</DialogTitle>
        </DialogHeader>
        <p className="text-xs text-muted-foreground">Boje na ekranu su informativne. Dekor potvrdite na fizičkom uzorku.</p>
        {uploadTarget && <div className="space-y-2 border-y border-border py-3">
          <div className="flex items-center gap-2"><DecorSwatch material={uploadTarget} image={settings.decorTextures?.[uploadTarget.id]} /><span className="text-sm font-medium min-w-0 break-words">{uploadTarget.name}</span></div>
          <label className="text-xs text-muted-foreground" htmlFor="decor-upload">Vaša tekstura · PNG, JPG, WebP · do 10 MB · god uspravno</label>
          <Input ref={fileInput} id="decor-upload" type="file" accept="image/png,image/jpeg,image/webp" disabled={uploading} onChange={e => { void upload(e.target.files?.[0]); e.target.value = ''; }} className="hidden" />
          <Button variant="outline" className="w-full" disabled={uploading} onClick={() => fileInput.current?.click()}><Upload className="w-4 h-4 mr-2" />Odaberi sliku teksture</Button>
          {uploading && <p role="status" className="text-sm">Obrada slike…</p>}
          {settings.decorTextures?.[uploadTarget.id] && <Button variant="ghost" size="sm" disabled={uploading} onClick={() => setDecorTexture(uploadTarget.id)}><RotateCcw className="w-4 h-4 mr-2" />Vrati ilustrativni dekor</Button>}
        </div>}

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
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="iverica">Egger</TabsTrigger>
            <TabsTrigger value="yildiz">Yildiz</TabsTrigger>
            <TabsTrigger value="mdf_lak">MDF Fronte</TabsTrigger>
            <TabsTrigger value="custom">Vlastiti</TabsTrigger>
          </TabsList>

          <TabsContent value="iverica" className="flex-1 min-h-0">
            <ScrollArea className={uploadTarget ? 'h-[180px] pr-2' : 'h-[min(400px,40vh)] pr-2'}>
              <div className="space-y-2">
                {[...filterMaterials(IVERICA_MATERIALS)].sort((a, b) => Number(!!BUILTIN_DECORS[b.id]) - Number(!!BUILTIN_DECORS[a.id])).map((material) => (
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

          <TabsContent value="yildiz" className="flex-1 min-h-0">
            <ScrollArea className={uploadTarget ? 'h-[180px] pr-2' : 'h-[min(400px,40vh)] pr-2'}>
              <div className="space-y-2">{filterMaterials(YILDIZ_MATERIALS).map((material) => <MaterialItem key={material.id} material={material} />)}</div>
            </ScrollArea>
          </TabsContent>

          <TabsContent value="mdf_lak" className="flex-1 min-h-0">
            <ScrollArea className={uploadTarget ? 'h-[180px] pr-2' : 'h-[min(400px,40vh)] pr-2'}>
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

          <TabsContent value="custom" className="flex-1 min-h-0">
            {/* Dodaj novi materijal */}
            <div className="flex gap-2 mb-4">
              <Input
                placeholder="Naziv novog materijala..."
                value={newMaterialName}
                onChange={(e) => setNewMaterialName(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleAddCustom()}
                className="h-12 rounded-xl"
              />
              <Button onClick={handleAddCustom} disabled={!newMaterialName.trim()} className="h-12 px-4">
                <Plus className="w-5 h-5" />
              </Button>
            </div>

            <ScrollArea className={uploadTarget ? 'h-[130px] pr-2' : 'h-[min(340px,32vh)] pr-2'}>
              <div className="space-y-2">
                {settings.customMaterials.length === 0 ? (
                  <p className="text-center text-muted-foreground py-8">
                    Nema vlastitih materijala.<br />Dodajte novi iznad.
                  </p>
                ) : (
                  filterMaterials(settings.customMaterials).map((material) => (
                    <CustomMaterialItem key={material.id} material={material} />
                  ))
                )}
              </div>
            </ScrollArea>
          </TabsContent>
        </Tabs>

        <Button variant="outline" onClick={() => onOpenChange(false)} className="mt-4 w-full">
          Zatvori
        </Button>
      </DialogContent>
    </Dialog>
  );
}
