import { useState, useEffect, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Save, ChevronRight } from 'lucide-react';
import { useProjects } from '@/hooks/useProjects';
import { ProjectSettings, DEFAULT_PROJECT_SETTINGS } from '@/types';
import { MaterialSelect } from '@/components/MaterialSelect';
import { getMaterialById, MaterialOption } from '@/lib/materials';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { toast } from 'sonner';
import { useAppSettings } from '@/hooks/useAppSettings';
import { EdgePolicyControls } from '@/components/EdgeBandingControls';
import { DEFAULT_EDGE_POLICY } from '@/lib/edge-banding';

export default function ProjectSettingsPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { getProject, updateProject } = useProjects();
  const { settings: appSettings } = useAppSettings();

  const project = id ? getProject(id) : undefined;

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [settings, setSettings] = useState<ProjectSettings>(DEFAULT_PROJECT_SETTINGS);
  const [showMaterialSelect, setShowMaterialSelect] = useState(false);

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
          <h2 className="text-xl font-semibold mb-2">Projekt nije pronaden</h2>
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
      settings: { ...settings, edgePolicy: settings.edgePolicy ?? appSettings.edgePolicy ?? DEFAULT_EDGE_POLICY },
    });

    toast.success('Postavke su spremljene');
    navigate(`/project/${project.id}`);
  };

  const handleMaterialSelect = (material: MaterialOption) => {
    setSettings((s) => ({
      ...s,
      defaultMaterial: material.id,
      defaultMaterialName: material.name,
    }));
  };

  // Odredi kategoriju materijala za odabir dimenzija
  const isMDF = settings.defaultMaterial?.includes('mdf') || 
                settings.defaultMaterial?.includes('medijapan') ||
                settings.defaultMaterialName?.toLowerCase().includes('mdf');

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
                placeholder="npr. Kuhinja Maric"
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
        </section>

        {/* Postavke ploce */}
        <section className="card-elevated p-4 mb-6">
          <h2 className="font-semibold mb-4">Dimenzije ploce</h2>

          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="sheetLength" className="label-workshop">
                  Duzina ploce (mm)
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
                  Sirina ploce (mm)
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
          </div>
        </section>

        <section className="py-4 mb-6 border-y border-border"><EdgePolicyControls value={settings.edgePolicy ?? appSettings.edgePolicy} onChange={edgePolicy => setSettings(s => ({ ...s, edgePolicy }))} /></section>
        <section className="card-elevated p-4 mb-6">
          <h2 className="font-semibold mb-4">Rezanje</h2>
          <div className="grid grid-cols-2 gap-3">
            {([['kerf', 'Rez pile (mm)', 4, 10], ['trim', 'Obrez table (mm)', 15, 50]] as const).map(([key, text, fallback, max]) => (
              <div key={key}>
                <Label htmlFor={key} className="label-workshop">{text}</Label>
                <Input id={key} type="number" min={0} max={max} step="0.1" className="input-workshop mt-1"
                  value={settings[key] ?? fallback}
                  onChange={e => setSettings(s => ({ ...s, [key]: e.target.value === '' ? undefined : Math.min(max, Math.max(0, Number(e.target.value))) }))} />
              </div>
            ))}
          </div>
          <label className="flex items-start gap-3 mt-4 text-sm">
            <input type="checkbox" className="mt-1 h-4 w-4" checked={settings.deductEdge !== false}
              onChange={e => setSettings(s => ({ ...s, deductEdge: e.target.checked }))} />
            <span>Aplikacija oduzima kant od rezne mjere. Isključite ako to radi rezni centar.</span>
          </label>
        </section>

        {/* Brze postavke */}
        <section className="card-elevated p-4">
          <h2 className="font-semibold mb-4">Brze postavke dimenzija</h2>
          <p className="text-sm text-muted-foreground mb-4">
            Standardne dimenzije ploca u BiH
          </p>

          <div className="grid grid-cols-2 gap-2">
            <Button
              variant={!isMDF ? "default" : "outline"}
              className="h-auto py-3 justify-start text-left"
              onClick={() =>
                setSettings((s) => ({
                  ...s,
                  sheetLength: 2800,
                  sheetWidth: 2070,
                }))
              }
            >
              <div>
                <div className="font-medium">Iverica Standard</div>
                <div className="text-xs opacity-70">
                  2800 x 2070 mm
                </div>
              </div>
            </Button>
            <Button
              variant={isMDF ? "default" : "outline"}
              className="h-auto py-3 justify-start text-left"
              onClick={() =>
                setSettings((s) => ({
                  ...s,
                  sheetLength: 2800,
                  sheetWidth: 1220,
                }))
              }
            >
              <div>
                <div className="font-medium">MDF Standard</div>
                <div className="text-xs opacity-70">
                  2800 x 1220 mm
                </div>
              </div>
            </Button>
            <Button
              variant="outline"
              className="h-auto py-3 justify-start text-left"
              onClick={() =>
                setSettings((s) => ({
                  ...s,
                  sheetLength: 2750,
                  sheetWidth: 1830,
                }))
              }
            >
              <div>
                <div className="font-medium">Alternativa</div>
                <div className="text-xs opacity-70">
                  2750 x 1830 mm
                </div>
              </div>
            </Button>
            <Button
              variant="outline"
              className="h-auto py-3 justify-start text-left"
              onClick={() =>
                setSettings((s) => ({
                  ...s,
                  sheetLength: 2620,
                  sheetWidth: 2070,
                }))
              }
            >
              <div>
                <div className="font-medium">EGGER</div>
                <div className="text-xs opacity-70">
                  2620 x 2070 mm
                </div>
              </div>
            </Button>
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
