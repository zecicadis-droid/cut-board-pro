import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Plus, 
  FolderOpen, 
  Calculator, 
  DollarSign, 
  Ruler,
  Settings,
  Clock,
  FileText,
  Package,
  Layers,
  BarChart3,
  Wrench,
  BookOpen,
  TrendingUp,
  Trash2
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from '@/components/ui/dialog';
import { useProjects } from '@/hooks/useProjects';
import { useAppSettings } from '@/hooks/useAppSettings';
import { IVERICA_MATERIALS, MDF_LAK_MATERIALS } from '@/lib/materials';
import { BottomTabBar } from '@/components/BottomTabBar';
import { toast } from 'sonner';

const Index = () => {
  const navigate = useNavigate();
  const { projects } = useProjects();
  const { settings, getMaterialPrice, setMaterialPrice, addCustomMaterial, removeCustomMaterial } = useAppSettings();
  const [newMaterialName, setNewMaterialName] = useState('');
  const [isAddMaterialOpen, setIsAddMaterialOpen] = useState(false);

  // Statistika
  const totalProjects = projects.length;
  const totalParts = projects.reduce((sum, p) => sum + p.parts.reduce((s, part) => s + part.quantity, 0), 0);
  const recentProjects = projects
    .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
    .slice(0, 3);

  const handleAddCustomMaterial = () => {
    if (newMaterialName.trim()) {
      addCustomMaterial(newMaterialName.trim());
      setNewMaterialName('');
      setIsAddMaterialOpen(false);
      toast.success(`Materijal "${newMaterialName}" je dodan`);
    }
  };

  const handleRemoveCustomMaterial = (id: string, name: string) => {
    removeCustomMaterial(id);
    toast.success(`Materijal "${name}" je uklonjen`);
  };

  const handlePriceChange = (materialId: string, field: 'sheet' | 'sqm', value: string) => {
    const numValue = parseFloat(value) || 0;
    const currentPrice = getMaterialPrice(materialId);
    if (field === 'sheet') {
      setMaterialPrice(materialId, numValue, currentPrice.pricePerSqm);
    } else {
      setMaterialPrice(materialId, currentPrice.pricePerSheet, numValue);
    }
  };

  const MaterialRow = ({ id, name }: { id: string; name: string }) => {
    const price = getMaterialPrice(id);
    return (
      <div className="flex items-center justify-between py-2 border-b border-border/50 last:border-0 gap-2">
        <span className="text-sm font-medium text-foreground truncate flex-1 min-w-0">{name}</span>
        <div className="flex gap-1 flex-shrink-0">
          <div className="flex items-center gap-1">
            <Input
              type="number"
              value={price.pricePerSheet || ''}
              onChange={(e) => handlePriceChange(id, 'sheet', e.target.value)}
              className="w-16 h-7 text-xs px-1"
              placeholder="Ploča"
            />
          </div>
          <div className="flex items-center gap-1">
            <Input
              type="number"
              value={price.pricePerSqm || ''}
              onChange={(e) => handlePriceChange(id, 'sqm', e.target.value)}
              className="w-16 h-7 text-xs px-1"
              placeholder="m²"
            />
          </div>
        </div>
      </div>
    );
  };

  // Grupiranje materijala po kategorijama
  const groupBySubCategory = (materials: typeof IVERICA_MATERIALS) => {
    const groups: Record<string, typeof materials> = {};
    materials.forEach((m) => {
      // Grupiranje po tipu
      let group = 'Ostalo';
      if (m.id.startsWith('w') || m.id.startsWith('u')) {
        if (m.name.toLowerCase().includes('bijela')) group = 'Bijele';
        else if (m.name.toLowerCase().includes('crna') || m.name.toLowerCase().includes('siva') || m.name.toLowerCase().includes('antracit') || m.name.toLowerCase().includes('grafit') || m.name.toLowerCase().includes('karbon')) group = 'Crne i sive';
        else if (m.name.toLowerCase().includes('bež') || m.name.toLowerCase().includes('krem')) group = 'Bež i krem';
        else if (m.name.toLowerCase().includes('plava') || m.name.toLowerCase().includes('crvena') || m.name.toLowerCase().includes('bordo') || m.name.toLowerCase().includes('indigo')) group = 'Boje';
      } else if (m.id.startsWith('h')) {
        if (m.name.toLowerCase().includes('hrast')) group = 'Hrast';
        else group = 'Ostala drva';
      } else if (m.id.startsWith('f')) {
        group = 'Beton i kamen';
      }
      if (!groups[group]) groups[group] = [];
      groups[group].push(m);
    });
    return groups;
  };

  const groupMdfMaterials = (materials: typeof MDF_LAK_MATERIALS) => {
    const groups: Record<string, typeof materials> = {};
    materials.forEach((m) => {
      let group = 'Ostalo';
      if (m.id.includes('-hg')) group = 'Visoki sjaj';
      else if (m.id.includes('-matt')) group = 'Mat';
      else if (m.id.includes('-mdf')) group = 'Drvo dezeni';
      else group = 'Ostale boje';
      if (!groups[group]) groups[group] = [];
      groups[group].push(m);
    });
    return groups;
  };

  const ivericaGroups = groupBySubCategory(IVERICA_MATERIALS);
  const mdfGroups = groupMdfMaterials(MDF_LAK_MATERIALS);

  const quickActions = [
    {
      icon: Plus,
      label: 'Novi projekt',
      description: 'Kreiraj novu listu rezova',
      color: 'bg-primary text-primary-foreground',
      action: () => navigate('/projects'),
    },
    {
      icon: Calculator,
      label: 'Kalkulator',
      description: 'Izračunaj površinu i cijenu',
      color: 'bg-copper text-white',
      action: () => navigate('/projects'),
    },
    {
      icon: DollarSign,
      label: 'Cijene materijala',
      description: 'Postavi cijene ploča',
      color: 'bg-emerald-600 text-white',
      action: () => {
        const el = document.getElementById('material-prices-section');
        el?.scrollIntoView({ behavior: 'smooth' });
      },
    },
    {
      icon: Layers,
      label: 'Nesting',
      description: 'Optimalno krojenje ploča',
      color: 'bg-blue-600 text-white',
      action: () => navigate('/projects'),
    },
  ];

  const tools = [
    { icon: Wrench, label: 'Okovi i pribor', description: 'Šarke, ručke, vodilice' },
    { icon: Ruler, label: 'Dimenzije ploča', description: 'Standardne veličine' },
    { icon: Clock, label: 'Cijena rada', description: `${settings.laborCostPerHour} KM/sat` },
    { icon: FileText, label: 'PDF/JPG Export', description: 'Računi i ponude' },
  ];

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="header-gradient sticky top-0 z-40 px-4 py-4 safe-top">
        <div className="max-w-4xl mx-auto">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <img src="/icon-512.png" alt="CutMaster" className="w-12 h-12 rounded-xl shadow-lg" />
              <div>
                <h1 className="text-2xl font-bold text-primary-foreground tracking-tight">CutMaster</h1>
                <p className="text-sm text-primary-foreground/70 font-medium">Profesionalna lista rezova</p>
              </div>
            </div>
            <Button 
              variant="ghost" 
              size="icon" 
              className="text-primary-foreground hover:bg-white/10 rounded-xl"
              onClick={() => navigate('/projects')}
            >
              <Settings className="w-5 h-5" />
            </Button>
          </div>
        </div>
      </header>

      <main className="px-4 py-6 max-w-4xl mx-auto pb-32 space-y-6">
        {/* Statistika */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <Card className="card-wood">
            <CardContent className="p-4 text-center">
              <FolderOpen className="w-8 h-8 text-copper mx-auto mb-2" />
              <p className="text-2xl font-bold text-foreground">{totalProjects}</p>
              <p className="text-xs text-muted-foreground">Projekata</p>
            </CardContent>
          </Card>
          <Card className="card-wood">
            <CardContent className="p-4 text-center">
              <Package className="w-8 h-8 text-primary mx-auto mb-2" />
              <p className="text-2xl font-bold text-foreground">{totalParts}</p>
              <p className="text-xs text-muted-foreground">Dijelova</p>
            </CardContent>
          </Card>
          <Card className="card-wood">
            <CardContent className="p-4 text-center">
              <BarChart3 className="w-8 h-8 text-emerald-600 mx-auto mb-2" />
              <p className="text-2xl font-bold text-foreground">{IVERICA_MATERIALS.length + MDF_LAK_MATERIALS.length}</p>
              <p className="text-xs text-muted-foreground">Materijala</p>
            </CardContent>
          </Card>
          <Card className="card-wood">
            <CardContent className="p-4 text-center">
              <TrendingUp className="w-8 h-8 text-blue-600 mx-auto mb-2" />
              <p className="text-2xl font-bold text-foreground">{settings.laborCostPerHour}</p>
              <p className="text-xs text-muted-foreground">KM/sat</p>
            </CardContent>
          </Card>
        </div>

        {/* Brze akcije */}
        <div>
          <h2 className="text-lg font-semibold text-foreground mb-3">Brze akcije</h2>
          <div className="grid grid-cols-2 gap-3">
            {quickActions.map((action, i) => (
              <button
                key={i}
                onClick={action.action}
                className={`${action.color} p-4 rounded-2xl text-left transition-all hover:scale-[1.02] active:scale-[0.98] shadow-md`}
              >
                <action.icon className="w-8 h-8 mb-2" />
                <p className="font-semibold">{action.label}</p>
                <p className="text-xs opacity-80">{action.description}</p>
              </button>
            ))}
          </div>
        </div>

        {/* Cijene materijala */}
        <div id="material-prices-section">
          <Card className="card-wood">
            <CardContent className="p-4">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-semibold text-foreground flex items-center gap-2">
                  <DollarSign className="w-5 h-5 text-emerald-600" />
                  Cijene materijala
                </h2>
                <Dialog open={isAddMaterialOpen} onOpenChange={setIsAddMaterialOpen}>
                  <DialogTrigger asChild>
                    <Button variant="outline" size="sm" className="h-8">
                      <Plus className="w-4 h-4 mr-1" />
                      Dodaj
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Dodaj novi materijal</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-4 py-4">
                      <div className="space-y-2">
                        <Label htmlFor="materialName">Naziv materijala</Label>
                        <Input
                          id="materialName"
                          value={newMaterialName}
                          onChange={(e) => setNewMaterialName(e.target.value)}
                          placeholder="Unesite naziv materijala"
                        />
                      </div>
                    </div>
                    <DialogFooter>
                      <Button variant="outline" onClick={() => setIsAddMaterialOpen(false)}>
                        Odustani
                      </Button>
                      <Button onClick={handleAddCustomMaterial}>Dodaj materijal</Button>
                    </DialogFooter>
                  </DialogContent>
                </Dialog>
              </div>

              <div className="text-xs text-muted-foreground mb-3 flex justify-end gap-4">
                <span>Cijena/ploča</span>
                <span>Cijena/m²</span>
              </div>

              <Tabs defaultValue="iverica" className="w-full">
                <TabsList className="w-full grid grid-cols-3 mb-4">
                  <TabsTrigger value="iverica">Iverica ({IVERICA_MATERIALS.length})</TabsTrigger>
                  <TabsTrigger value="mdf">MDF ({MDF_LAK_MATERIALS.length})</TabsTrigger>
                  <TabsTrigger value="custom">Vlastiti ({settings.customMaterials?.length || 0})</TabsTrigger>
                </TabsList>

                <TabsContent value="iverica">
                  <ScrollArea className="h-[350px] pr-2">
                    {Object.entries(ivericaGroups).map(([group, materials]) => (
                      <div key={group} className="mb-4">
                        <h4 className="text-xs font-semibold text-primary mb-2 uppercase tracking-wide sticky top-0 bg-card py-1">
                          {group} ({materials.length})
                        </h4>
                        {materials.map((m) => (
                          <MaterialRow key={m.id} id={m.id} name={m.name} />
                        ))}
                      </div>
                    ))}
                  </ScrollArea>
                </TabsContent>

                <TabsContent value="mdf">
                  <ScrollArea className="h-[350px] pr-2">
                    {Object.entries(mdfGroups).map(([group, materials]) => (
                      <div key={group} className="mb-4">
                        <h4 className="text-xs font-semibold text-primary mb-2 uppercase tracking-wide sticky top-0 bg-card py-1">
                          {group} ({materials.length})
                        </h4>
                        {materials.map((m) => (
                          <MaterialRow key={m.id} id={m.id} name={m.name} />
                        ))}
                      </div>
                    ))}
                  </ScrollArea>
                </TabsContent>

                <TabsContent value="custom">
                  <ScrollArea className="h-[350px] pr-2">
                    {settings.customMaterials && settings.customMaterials.length > 0 ? (
                      settings.customMaterials.map((m) => (
                        <div key={m.id} className="flex items-center justify-between py-2 border-b border-border/50 last:border-0 gap-2">
                          <span className="text-sm font-medium text-foreground truncate flex-1 min-w-0">{m.name}</span>
                          <div className="flex gap-1 flex-shrink-0 items-center">
                            <Input
                              type="number"
                              value={getMaterialPrice(m.id).pricePerSheet || ''}
                              onChange={(e) => handlePriceChange(m.id, 'sheet', e.target.value)}
                              className="w-16 h-7 text-xs px-1"
                              placeholder="Ploča"
                            />
                            <Input
                              type="number"
                              value={getMaterialPrice(m.id).pricePerSqm || ''}
                              onChange={(e) => handlePriceChange(m.id, 'sqm', e.target.value)}
                              className="w-16 h-7 text-xs px-1"
                              placeholder="m²"
                            />
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-7 w-7 text-destructive hover:text-destructive"
                              onClick={() => handleRemoveCustomMaterial(m.id, m.name)}
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="text-center py-8 text-muted-foreground">
                        <Package className="w-12 h-12 mx-auto mb-3 opacity-50" />
                        <p className="text-sm">Nema vlastitih materijala</p>
                        <p className="text-xs mt-1">Kliknite "Dodaj" za dodavanje novog materijala</p>
                      </div>
                    )}
                  </ScrollArea>
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>
        </div>

        {/* Nedavni projekti */}
        {recentProjects.length > 0 && (
          <div>
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-lg font-semibold text-foreground">Nedavni projekti</h2>
              <Button variant="ghost" size="sm" onClick={() => navigate('/projects')}>
                Vidi sve
              </Button>
            </div>
            <div className="space-y-2">
              {recentProjects.map((project) => (
                <Card 
                  key={project.id} 
                  className="card-wood cursor-pointer hover:bg-muted/50 transition-colors"
                  onClick={() => navigate(`/project/${project.id}`)}
                >
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-semibold text-foreground">{project.name}</p>
                        <p className="text-sm text-muted-foreground">
                          {project.parts.length} dijelova • {new Date(project.updatedAt).toLocaleDateString('hr-HR')}
                        </p>
                      </div>
                      <Layers className="w-5 h-5 text-copper" />
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        )}

        {/* Alati */}
        <div>
          <h2 className="text-lg font-semibold text-foreground mb-3">Alati i postavke</h2>
          <div className="grid grid-cols-2 gap-3">
            {tools.map((tool, i) => (
              <Card key={i} className="card-wood cursor-pointer hover:bg-muted/50 transition-colors" onClick={() => navigate('/projects')}>
                <CardContent className="p-4">
                  <tool.icon className="w-6 h-6 text-copper mb-2" />
                  <p className="font-medium text-foreground text-sm">{tool.label}</p>
                  <p className="text-xs text-muted-foreground">{tool.description}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>

        {/* Info kartice */}
        <div className="grid gap-3">
          <Card className="bg-gradient-to-r from-copper/20 to-primary/10 border-copper/30">
            <CardContent className="p-4">
              <div className="flex items-start gap-3">
                <BookOpen className="w-8 h-8 text-copper flex-shrink-0" />
                <div>
                  <p className="font-semibold text-foreground mb-1">Savjeti za efikasno krojenje</p>
                  <p className="text-sm text-muted-foreground">
                    Grupiši dijelove po materijalu, koristi nesting za optimalno iskorištenje ploča i uštedi do 15% materijala.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-r from-emerald-600/20 to-primary/10 border-emerald-600/30">
            <CardContent className="p-4">
              <div className="flex items-start gap-3">
                <FileText className="w-8 h-8 text-emerald-600 flex-shrink-0" />
                <div>
                  <p className="font-semibold text-foreground mb-1">PDF i JPG izvoz</p>
                  <p className="text-sm text-muted-foreground">
                    Eksportuj liste rezova, nesting planove i račune s tvojim logom i podacima firme.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>

      <BottomTabBar />
    </div>
  );
};

export default Index;
