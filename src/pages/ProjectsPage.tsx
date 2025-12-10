import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Star, Folder, Search, MoreVertical, Trash2, Edit2, LayoutGrid } from 'lucide-react';
import { useProjects } from '@/hooks/useProjects';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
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
import { NewProjectDialog } from '@/components/NewProjectDialog';
import { AdBanner } from '@/components/AdBanner';
import { BottomTabBar } from '@/components/BottomTabBar';

export default function ProjectsPage() {
  const navigate = useNavigate();
  const { projects, toggleFavorite, deleteProject } = useProjects();
  const [searchQuery, setSearchQuery] = useState('');
  const [showNewProject, setShowNewProject] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [projectToDelete, setProjectToDelete] = useState<string | null>(null);

  // Filtriraj projekte po pretrazi
  const filteredProjects = projects.filter((p) =>
    p.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Sortiraj: favoriti prvo, pa po datumu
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
              <div className="w-10 h-10 bg-copper rounded-xl flex items-center justify-center shadow-md">
                <span className="text-primary-foreground font-bold text-sm">CM</span>
              </div>
              <div>
                <h1 className="text-xl font-bold text-primary-foreground tracking-tight">CutMaster</h1>
                <p className="text-xs text-primary-foreground/70 font-medium">Lista Rezova</p>
              </div>
            </div>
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
              placeholder="Pretraži projekte..."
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
              {searchQuery
                ? 'Pokušaj sa drugim pojmom'
                : 'Kreiraj svoj prvi projekt za početak'}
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
                      <h3 className="font-bold text-foreground text-lg truncate">
                        {project.name}
                      </h3>
                      {project.isFavorite && (
                        <Star className="w-4 h-4 text-copper fill-copper flex-shrink-0" />
                      )}
                    </div>
                    {project.description && (
                      <p className="text-sm text-muted-foreground truncate mb-3">
                        {project.description}
                      </p>
                    )}
                    <div className="flex items-center gap-3 text-xs text-muted-foreground font-medium">
                      <span className="bg-secondary/60 px-2 py-1 rounded-lg">
                        {project.parts.length} dijelova
                      </span>
                      <span className="text-muted-foreground/60">
                        {formatDate(project.updatedAt)}
                      </span>
                    </div>
                  </div>

                  <DropdownMenu>
                    <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                      <Button variant="ghost" size="icon" className="flex-shrink-0 h-8 w-8 rounded-lg hover:bg-secondary/60">
                        <MoreVertical className="w-4 h-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="rounded-xl">
                      <DropdownMenuItem
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleFavorite(project.id);
                        }}
                        className="rounded-lg"
                      >
                        <Star className="w-4 h-4 mr-2" />
                        {project.isFavorite ? 'Ukloni iz favorita' : 'Dodaj u favorite'}
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        onClick={(e) => {
                          e.stopPropagation();
                          navigate(`/project/${project.id}/settings`);
                        }}
                        className="rounded-lg"
                      >
                        <Edit2 className="w-4 h-4 mr-2" />
                        Uredi
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        className="text-destructive rounded-lg"
                        onClick={(e) => {
                          e.stopPropagation();
                          setProjectToDelete(project.id);
                          setDeleteDialogOpen(true);
                        }}
                      >
                        <Trash2 className="w-4 h-4 mr-2" />
                        Obriši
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
      <button
        onClick={() => setShowNewProject(true)}
        className="fab"
        aria-label="Novi projekt"
      >
        <Plus className="w-6 h-6" />
      </button>

      {/* Bottom Tab Bar */}
      <BottomTabBar />

      {/* New Project Dialog */}
      <NewProjectDialog
        open={showNewProject}
        onOpenChange={setShowNewProject}
      />

      {/* Delete Confirmation */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent className="rounded-2xl">
          <AlertDialogHeader>
            <AlertDialogTitle>Obrisati projekt?</AlertDialogTitle>
            <AlertDialogDescription>
              Ova akcija se ne može poništiti. Svi podaci o projektu i dijelovima će biti trajno obrisani.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="rounded-xl">Odustani</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteConfirm}
              className="bg-destructive text-destructive-foreground rounded-xl"
            >
              Obriši
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}