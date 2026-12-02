import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useProjects } from '@/hooks/useProjects';
import { useAppSettings } from '@/hooks/useAppSettings';
import { DEFAULT_PROJECT_SETTINGS } from '@/types';
import { DEFAULT_EDGE_POLICY } from '@/lib/edge-banding';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { toast } from 'sonner';

interface NewProjectDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function NewProjectDialog({ open, onOpenChange }: NewProjectDialogProps) {
  const navigate = useNavigate();
  const { createProject } = useProjects();
  const { settings } = useAppSettings();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [isCreating, setIsCreating] = useState(false);

  const resetForm = () => {
    setName('');
    setDescription('');
    setIsCreating(false);
  };

  const handleCreate = async () => {
    const trimmedName = name.trim();
    if (!trimmedName) {
      toast.error('Unesite naziv projekta');
      return;
    }

    setIsCreating(true);

    try {
      const project = createProject(trimmedName, description.trim() || undefined, undefined, { parts: [], settings: { ...DEFAULT_PROJECT_SETTINGS, edgePolicy: settings.edgePolicy ?? DEFAULT_EDGE_POLICY } });
      
      if (!project || !project.id) {
        throw new Error('Projekt nije kreiran ispravno');
      }

      toast.success('Projekt je kreiran');
      resetForm();
      onOpenChange(false);
      
      // Mala pauza prije navigacije
      setTimeout(() => {
        navigate(`/project/${project.id}`);
      }, 100);
    } catch (err) {
      console.error('Greška pri kreiranju projekta:', err);
      toast.error('Greška pri kreiranju projekta. Pokušajte ponovo.');
      setIsCreating(false);
    }
  };

  const handleClose = () => {
    if (isCreating) return;
    resetForm();
    onOpenChange(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey && name.trim()) {
      e.preventDefault();
      handleCreate();
    }
  };

  return (
    <Dialog open={open} onOpenChange={(nextOpen) => {
      if (!nextOpen) {
        handleClose();
      }
    }}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-xl">Novi Projekt</DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div>
            <Label htmlFor="project-name" className="text-sm font-medium text-muted-foreground">
              Naziv projekta *
            </Label>
            <Input
              id="project-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              onKeyDown={handleKeyDown}
              className="mt-1.5 h-12 text-base rounded-xl"
              placeholder="npr. Kuhinja Marić"
              autoFocus
              disabled={isCreating}
            />
          </div>

          <div>
            <Label htmlFor="project-desc" className="text-sm font-medium text-muted-foreground">
              Opis (opcionalno)
            </Label>
            <Textarea
              id="project-desc"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="mt-1.5 min-h-[80px] text-base rounded-xl resize-none"
              placeholder="Kratki opis projekta..."
              disabled={isCreating}
            />
          </div>
        </div>

        <div className="flex gap-3">
          <Button
            type="button"
            variant="outline"
            className="flex-1 h-12 rounded-xl"
            onClick={handleClose}
            disabled={isCreating}
          >
            Odustani
          </Button>
          <Button
            type="button"
            className="flex-1 h-12 rounded-xl"
            onClick={handleCreate}
            disabled={isCreating || !name.trim()}
          >
            {isCreating ? 'Kreiranje...' : 'Kreiraj'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}