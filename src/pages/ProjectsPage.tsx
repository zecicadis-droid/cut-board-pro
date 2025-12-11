import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Star, Folder, Search, MoreVertical, Trash2, Edit2, LayoutGrid, Settings, DollarSign } from 'lucide-react';
import { useProjects } from '@/hooks/useProjects';
import { useAppSettings } from '@/hooks/useAppSettings';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { NewProjectDialog } from '@/components/NewProjectDialog';
import { AdBanner } from '@/components/AdBanner';
import { BottomTabBar } from '@/components/BottomTabBar';
import { getAllMaterialsFlat } from '@/lib/materials';

export default function ProjectsPage() {
  const navigate = useNavigate();
  const { projects, toggleFavorite, deleteProject } = useProjects();
  const { settings: appSettings, updateSettings, setMaterialPrice } = useAppSettings();
  const [searchQuery, setSearchQuery] = useState('');
  const [showNewProject, setShowNewProject] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [projectToDelete, setProjectToDelete] = useState<string | null>(null);
  const [showSettings, setShowSettings] = useState(false);

  const allMaterials = getAllMaterialsFlat();

  const filteredProjects = projects.filter((p) =>
    p.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const sortedProjects = [...filteredProjects].sort((a, b) => {
    if (a.isFavorite && !b.isFavorite) return -1;
    if (!a.isFavorite && b.isFavorite) return 1;
    return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
  });

  const handleDeleteConfirm = () => {
    if (projectToDelete) {
      deleteProject(projectToDelete);
      setProjectToDelete(null);
    }
    setDeleteDialogOpen(false);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('hr-HR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
  };

  return (
    <div className="min-h-screen bg-workshop">
      {/* Header */}
      <header className="header-gradient sticky top-0 z-40 px-4 py-3 safe-top">
        <div className="max-w-4xl mx-auto">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <img src="/icon-512.png" alt="CutMaster" className="w-10 h-10 rounded-xl shadow-md" />
              <div>
                <h1 className="text-xl font-bold text-primary-foreground tracking-tight">CutMaster</h1>
                <p className="text-xs text-primary-foreground/70 font-medium">Lista Rezova</p>
              </div>
            </div>
            <Button 
              variant="ghost" 
              size="icon" 
              className="text-primary-foreground"
              onClick={() => setShowSettings(true)}
            >
              <Settings className="w-5 h-5" />
            </Button>
          </div>
        </div>
      </header>

      {/* Search */}
      <div className="px-4 py-3 max-w-4xl mx-auto">
        <div className="search-modern">
          <div className="relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-graphite/60" />
            <Input
              type="text"
              placeholder="Pretrazi projekte..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-12 h-12 text-base rounded-2xl border-0 bg-transparent focus-visible:ring-0 focus-visible:ring-offset-0"
            />
          </div>
        </div>
      </div>

      {/* Ad Banner */}
      <div className="px-4 pb-3 max-w-4xl mx-auto">
        <AdBanner />
      </div>

      {/* Content */}
      <main className="px-4 pb-32 max-w-4xl mx-auto">
        {sortedProjects.length === 0 ? (
          <div className="text-center py-12">
            <div className="w-16 h-16 bg-secondary rounded-2xl mx-auto mb-4 flex items-center justify-center shadow-sm">
              <Folder className="w-8 h-8 text-muted-foreground" />
            </div>
            <h2 className="text-lg font-semibold text-foreground mb-1">
              {searchQuery ? 'Nema rezultata' : 'Nema projekata'}
            </h2>
            <p className="text-sm text-muted-foreground mb-6">
              {searchQuery ? 'Pokusaj sa drugim pojmom' : 'Kreiraj svoj prvi projekt za pocetak'}
            </p>
            {!searchQuery && (
              <Button
                onClick={() => setShowNewProject(true)}
                className="bg-copper hover:bg-copper/90 text-primary-foreground rounded-xl h-12 px-6 font-semibold shadow-md"
              >
                <Plus className="w-5 h-5 mr-2" />
                Novi Projekt
              </Button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {sortedProjects.map((project) => (
              <div
                key={project.id}
                className="card-wood p-4 cursor-pointer active:scale-[0.99] transition-all duration-150 list-item-enter"
                onClick={() => navigate(`/project/${project.id}`)}
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-2">
                      <LayoutGrid className="w-4 h-4 text-copper flex-shrink-0" />
                      <h3 className="font-bold text-foreground text-lg truncate">{project.name}</h3>
                      {project.isFavorite && <Star className="w-4 h-4 text-copper fill-copper flex-shrink-0" />}
                    </div>
                    {project.description && (
                      <p className="text-sm text-muted-foreground truncate mb-3">{project.description}</p>
                    )}
                    <div className="flex items-center gap-3 text-xs text-muted-foreground font-medium">
                      <span className="bg-secondary/60 px-2 py-1 rounded-lg">{project.parts.length} dijelova</span>
                      <span className="text-muted-foreground/60">{formatDate(project.updatedAt)}</span>
                    </div>
                  </div>

                  <DropdownMenu>
                    <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                      <Button variant="ghost" size="icon" className="flex-shrink-0 h-8 w-8 rounded-lg hover:bg-secondary/60">
                        <MoreVertical className="w-4 h-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="rounded-xl">
                      <DropdownMenuItem onClick={(e) => { e.stopPropagation(); toggleFavorite(project.id); }} className="rounded-lg">
                        <Star className="w-4 h-4 mr-2" />
                        {project.isFavorite ? 'Ukloni iz favorita' : 'Dodaj u favorite'}
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={(e) => { e.stopPropagation(); navigate(`/project/${project.id}/settings`); }} className="rounded-lg">
                        <Edit2 className="w-4 h-4 mr-2" />
                        Uredi
                      </DropdownMenuItem>
                      <DropdownMenuItem className="text-destructive rounded-lg" onClick={(e) => { e.stopPropagation(); setProjectToDelete(project.id); setDeleteDialogOpen(true); }}>
                        <Trash2 className="w-4 h-4 mr-2" />
                        Obrisi
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      {/* FAB */}
      <button onClick={() => setShowNewProject(true)} className="fab" aria-label="Novi projekt">
        <Plus className="w-6 h-6" />
      </button>

      <BottomTabBar />
      <NewProjectDialog open={showNewProject} onOpenChange={setShowNewProject} />

      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent className="rounded-2xl">
          <AlertDialogHeader>
            <AlertDialogTitle>Obrisati projekt?</AlertDialogTitle>
            <AlertDialogDescription>Ova akcija se ne moze ponistiti.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="rounded-xl">Odustani</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteConfirm} className="bg-destructive text-destructive-foreground rounded-xl">Obrisi</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Settings Sheet */}
      <Sheet open={showSettings} onOpenChange={setShowSettings}>
        <SheetContent side="bottom" className="h-[85vh] overflow-y-auto">
          <SheetHeader className="mb-4">
            <SheetTitle className="flex items-center gap-2">
              <DollarSign className="w-5 h-5" />
              Postavke cijena
            </SheetTitle>
          </SheetHeader>

          <div className="space-y-6">
            {/* Tip cijene */}
            <div>
              <Label className="label-workshop mb-2 block">Nacin obracuna cijene</Label>
              <div className="grid grid-cols-2 gap-2">
                <Button
                  variant={appSettings.priceType === 'sheet' ? 'default' : 'outline'}
                  onClick={() => updateSettings({ priceType: 'sheet' })}
                  className="h-12"
                >
                  Po ploci
                </Button>
                <Button
                  variant={appSettings.priceType === 'sqm' ? 'default' : 'outline'}
                  onClick={() => updateSettings({ priceType: 'sqm' })}
                  className="h-12"
                >
                  Po m²
                </Button>
              </div>
            </div>

            {/* Kant traka */}
            <div>
              <Label className="label-workshop">Cijena kant trake (KM/m)</Label>
              <Input
                type="number"
                step="0.01"
                value={appSettings.edgeBandingPricePerMeter}
                onChange={(e) => updateSettings({ edgeBandingPricePerMeter: parseFloat(e.target.value) || 0 })}
                className="input-workshop mt-1"
                placeholder="0.50"
              />
            </div>

            {/* Cijene materijala */}
            <div>
              <Label className="label-workshop mb-2 block">Cijene materijala (KM/ploca)</Label>
              <div className="space-y-2 max-h-[300px] overflow-y-auto">
                {allMaterials.slice(0, 15).map((mat) => (
                  <div key={mat.id} className="flex items-center gap-2">
                    <span className="flex-1 text-sm truncate">{mat.name}</span>
                    <Input
                      type="number"
                      value={appSettings.materialPrices[mat.id] || ''}
                      onChange={(e) => setMaterialPrice(mat.id, parseFloat(e.target.value) || 0)}
                      className="w-24 text-right"
                      placeholder="50"
                    />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}
