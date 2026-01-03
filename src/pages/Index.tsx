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
  TrendingUp
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { useProjects } from '@/hooks/useProjects';
import { useAppSettings } from '@/hooks/useAppSettings';
import { BottomTabBar } from '@/components/BottomTabBar';

const Index = () => {
  const navigate = useNavigate();
  const { projects } = useProjects();
  const { settings } = useAppSettings();

  // Statistika
  const totalProjects = projects.length;
  const totalParts = projects.reduce((sum, p) => sum + p.parts.reduce((s, part) => s + part.quantity, 0), 0);
  const recentProjects = projects
    .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
    .slice(0, 3);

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
      action: () => navigate('/projects'),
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
              <p className="text-2xl font-bold text-foreground">{Object.keys(settings.materialPrices).length}</p>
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
