import { useState, useEffect, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Save, ChevronRight, DollarSign } from 'lucide-react';
import { useProjects } from '@/hooks/useProjects';
import { ProjectSettings, DEFAULT_PROJECT_SETTINGS } from '@/types';
import { MaterialSelect } from '@/components/MaterialSelect';
import { getMaterialById, MaterialOption } from '@/lib/materials';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { toast } from 'sonner';

export default function ProjectSettingsPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { getProject, updateProject } = useProjects();

  const project = id ? getProject(id) : undefined;

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [settings, setSettings] = useState<ProjectSettings>(DEFAULT_PROJECT_SETTINGS);
  const [showMaterialSelect, setShowMaterialSelect] = useState(false);

  // Pronađi sve jedinstvene materijale u projektu
  const usedMaterials = useMemo(() => {
    if (!project) return [];
    const materialSet = new Map<string, string>();
    project.parts.forEach((part) => {
      if (!materialSet.has(part.material)) {
        materialSet.set(part.material, part.materialName || part.material);
      }
    });
    return Array.from(materialSet.entries()).map(([id, name]) => ({ id, name }));
  }, [project]);

  useEffect(() => {
    if (project) {
      setName(project.name);
      setDescription(project.description || '');
      setSettings(project.settings);
    }
  }, [project]);

  if (!project) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-xl font-semibold mb-2">Projekt nije pronađen</h2>
          <Button onClick={() => navigate('/')}>Nazad na listu</Button>
        </div>
      </div>
    );
  }

  const handleSave = () => {
    if (!name.trim()) {
      toast.error('Naziv projekta je obavezan');
      return;
    }

    updateProject(project.id, {
      name: name.trim(),
      description: description.trim() || undefined,
      settings,
    });

    toast.success('Postavke su spremljene');
    navigate(`/project/${project.id}`);
  };

  const handleMaterialSelect = (material: MaterialOption) => {
    setSettings((s) => ({
      ...s,
      defaultMaterial: material.id,
      defaultMaterialName: material.name,
      sheetThickness: material.thickness[0] || s.sheetThickness,
    }));
  };

  const handleMaterialPriceChange = (materialId: string, price: number) => {
    setSettings((s) => ({
      ...s,
      materialPrices: {
        ...s.materialPrices,
        [materialId]: price,
      },
    }));
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-card border-b border-border px-4 py-3 safe-top">
        <div className="max-w-2xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => navigate(-1)}
              className="rounded-xl"
            >
              <ArrowLeft className="w-5 h-5" />
            </Button>
            <h1 className="font-semibold text-foreground">Postavke projekta</h1>
          </div>

          <Button onClick={handleSave} className="rounded-xl">
            <Save className="w-4 h-4 mr-2" />
            Spremi
          </Button>
        </div>
      </header>

      {/* Content */}
      <main className="px-4 py-6 max-w-2xl mx-auto pb-8">
        {/* Osnovne informacije */}
        <section className="card-elevated p-4 mb-6">
          <h2 className="font-semibold mb-4">Osnovne informacije</h2>

          <div className="space-y-4">
            <div>
              <Label htmlFor="name" className="label-workshop">
                Naziv projekta *
              </Label>
              <Input
                id="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="input-workshop mt-1"
                placeholder="npr. Kuhinja Marić"
              />
            </div>

            <div>
              <Label htmlFor="description" className="label-workshop">
                Opis (opcionalno)
              </Label>
              <Textarea
                id="description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="mt-1 min-h-[80px] text-base rounded-xl"
                placeholder="Kratki opis projekta..."
              />
            </div>
          </div>
        </section>

        {/* Default materijal */}
        <section className="card-elevated p-4 mb-6">
          <h2 className="font-semibold mb-4">Default Materijal</h2>

          <button
            onClick={() => setShowMaterialSelect(true)}
            className="w-full flex items-center justify-between p-4 rounded-xl border border-border hover:border-primary/50 hover:bg-muted/50 transition-all"
          >
            <div className="text-left">
              <div className="font-semibold text-foreground">
                {settings.defaultMaterialName || getMaterialById(settings.defaultMaterial)?.name || settings.defaultMaterial}
              </div>
              <div className="text-sm text-muted-foreground mt-1">
                Klikni za promjenu default materijala
              </div>
            </div>
            <ChevronRight className="w-5 h-5 text-muted-foreground" />
          </button>

          <div className="mt-4">
            <Label htmlFor="defaultPrice" className="label-workshop">
              Default cijena po ploči (KM)
            </Label>
            <Input
              id="defaultPrice"
              type="number"
              value={settings.defaultPricePerSheet || ''}
              onChange={(e) =>
                setSettings((s) => ({
                  ...s,
                  defaultPricePerSheet: parseFloat(e.target.value) || 0,
                }))
              }
              className="input-workshop mt-1"
              placeholder="50"
            />
          </div>
        </section>

        {/* Cijene materijala */}
        {usedMaterials.length > 0 && (
          <section className="card-elevated p-4 mb-6">
            <div className="flex items-center gap-2 mb-4">
              <DollarSign className="w-5 h-5 text-primary" />
              <h2 className="font-semibold">Cijene materijala</h2>
            </div>
            <p className="text-sm text-muted-foreground mb-4">
              Postavi cijenu po ploči za svaki korišteni materijal
            </p>

            <div className="space-y-3">
              {usedMaterials.map((material) => (
                <div key={material.id} className="flex items-center gap-3">
                  <div className="flex-1 min-w-0">
                    <Label className="label-workshop truncate block">
                      {material.name}
                    </Label>
                  </div>
                  <div className="w-28">
                    <Input
                      type="number"
                      value={settings.materialPrices?.[material.id] || settings.defaultPricePerSheet || ''}
                      onChange={(e) =>
                        handleMaterialPriceChange(material.id, parseFloat(e.target.value) || 0)
                      }
                      className="input-workshop text-right"
                      placeholder="KM"
                    />
                  </div>
                  <span className="text-sm text-muted-foreground">KM</span>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Cijena kant trake */}
        <section className="card-elevated p-4 mb-6">
          <div className="flex items-center gap-2 mb-4">
            <DollarSign className="w-5 h-5 text-accent" />
            <h2 className="font-semibold">Cijena kant trake</h2>
          </div>

          <div>
            <Label htmlFor="edgeBandingPrice" className="label-workshop">
              Cijena po dužnom metru (KM)
            </Label>
            <Input
              id="edgeBandingPrice"
              type="number"
              step="0.01"
              value={settings.edgeBandingPricePerMeter || ''}
              onChange={(e) =>
                setSettings((s) => ({
                  ...s,
                  edgeBandingPricePerMeter: parseFloat(e.target.value) || 0,
                }))
              }
              className="input-workshop mt-1"
              placeholder="0.50"
            />
            <p className="text-xs text-muted-foreground mt-2">
              ABS traka - uobičajena cijena: 0.30 - 1.00 KM/m
            </p>
          </div>
        </section>

        {/* Postavke ploče */}
        <section className="card-elevated p-4 mb-6">
          <h2 className="font-semibold mb-4">Dimenzije ploče</h2>

          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="sheetLength" className="label-workshop">
                  Dužina ploče (mm)
                </Label>
                <Input
                  id="sheetLength"
                  type="number"
                  value={settings.sheetLength}
                  onChange={(e) =>
                    setSettings((s) => ({
                      ...s,
                      sheetLength: parseInt(e.target.value) || 0,
                    }))
                  }
                  className="input-workshop mt-1"
                />
              </div>

              <div>
                <Label htmlFor="sheetWidth" className="label-workshop">
                  Širina ploče (mm)
                </Label>
                <Input
                  id="sheetWidth"
                  type="number"
                  value={settings.sheetWidth}
                  onChange={(e) =>
                    setSettings((s) => ({
                      ...s,
                      sheetWidth: parseInt(e.target.value) || 0,
                    }))
                  }
                  className="input-workshop mt-1"
                />
              </div>
            </div>

            <div>
              <Label htmlFor="sheetThickness" className="label-workshop">
                Debljina (mm)
              </Label>
              <Input
                id="sheetThickness"
                type="number"
                value={settings.sheetThickness}
                onChange={(e) =>
                  setSettings((s) => ({
                    ...s,
                    sheetThickness: parseInt(e.target.value) || 0,
                  }))
                }
                className="input-workshop mt-1"
              />
            </div>
          </div>
        </section>

        {/* Brze postavke */}
        <section className="card-elevated p-4">
          <h2 className="font-semibold mb-4">Brze postavke dimenzija</h2>
          <p className="text-sm text-muted-foreground mb-4">
            Uobičajene dimenzije ploča u BiH
          </p>

          <div className="grid grid-cols-2 gap-2">
            {[
              { name: 'Standard 2800x2070', length: 2800, width: 2070 },
              { name: 'Standard 2750x1830', length: 2750, width: 1830 },
              { name: 'Kronošpan', length: 2800, width: 2070 },
              { name: 'EGGER', length: 2800, width: 2070 },
            ].map((preset) => (
              <Button
                key={preset.name}
                variant="outline"
                className="h-auto py-3 justify-start text-left"
                onClick={() =>
                  setSettings((s) => ({
                    ...s,
                    sheetLength: preset.length,
                    sheetWidth: preset.width,
                  }))
                }
              >
                <div>
                  <div className="font-medium">{preset.name}</div>
                  <div className="text-xs text-muted-foreground">
                    {preset.length} x {preset.width} mm
                  </div>
                </div>
              </Button>
            ))}
          </div>
        </section>
      </main>

      {/* Material Select Dialog */}
      <MaterialSelect
        open={showMaterialSelect}
        onOpenChange={setShowMaterialSelect}
        selectedMaterial={settings.defaultMaterial}
        onSelect={handleMaterialSelect}
      />
    </div>
  );
}
