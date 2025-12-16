import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useProjects } from '@/hooks/useProjects';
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
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');

  const handleCreate = () => {
    if (!name.trim()) {
      toast.error('Unesite naziv projekta');
      return;
    }

    try {
      const project = createProject(name.trim(), description.trim() || undefined);
      toast.success('Projekt je kreiran');
      onOpenChange(false);
      setName('');
      setDescription('');
      navigate(`/project/${project.id}`);
    } catch (err) {
      console.error('Greška pri kreiranju projekta:', err);
      toast.error('Greška pri kreiranju projekta');
    }
  };

  const handleClose = () => {
    onOpenChange(false);
    setName('');
    setDescription('');
  };

  const handleDialogOpenChange = (nextOpen: boolean) => {
    if (nextOpen) {
      onOpenChange(true);
      return;
    }
    handleClose();
  };

  return (
    <Dialog open={open} onOpenChange={handleDialogOpenChange}>
      <DialogContent className="sm:max-w-md bg-card border-border">
        <DialogHeader>
          <DialogTitle className="text-xl text-foreground">Novi Projekt</DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div>
            <Label htmlFor="project-name" className="label-workshop text-foreground">
              Naziv projekta *
            </Label>
            <Input
              id="project-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="input-workshop mt-1 bg-background text-foreground"
              placeholder="npr. Kuhinja Marić"
              autoFocus
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleCreate();
              }}
            />
          </div>

          <div>
            <Label htmlFor="project-desc" className="label-workshop text-foreground">
              Opis (opcionalno)
            </Label>
            <Textarea
              id="project-desc"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="mt-1 min-h-[80px] text-base rounded-xl bg-background text-foreground border-input"
              placeholder="Kratki opis projekta..."
            />
          </div>
        </div>

        <div className="flex gap-3">
          <Button
            variant="outline"
            className="flex-1 h-12 rounded-xl"
            onClick={handleClose}
          >
            Odustani
          </Button>
          <Button
            className="flex-1 h-12 rounded-xl bg-primary text-primary-foreground hover:bg-primary/90"
            onClick={handleCreate}
          >
            Kreiraj
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
