import React, { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAppSettings } from '@/hooks/useAppSettings';

interface LaborCostDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  laborHours: number;
  onLaborHoursChange: (hours: number) => void;
}

export function LaborCostDialog({
  open,
  onOpenChange,
  laborHours,
  onLaborHoursChange,
}: LaborCostDialogProps) {
  const { settings, setLaborCostPerHour } = useAppSettings();
  const [hours, setHours] = useState(laborHours);

  const handleSave = () => {
    onLaborHoursChange(hours);
    onOpenChange(false);
  };

  const totalLabor = settings.laborCostPerHour * hours;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Cijena vlastitog rada</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div>
            <Label htmlFor="costPerHour">Cijena po satu (KM/sat)</Label>
            <Input
              id="costPerHour"
              type="number"
              min={0}
              step={0.5}
              value={settings.laborCostPerHour}
              onChange={(e) => setLaborCostPerHour(parseFloat(e.target.value) || 0)}
              className="mt-1"
            />
            <p className="text-xs text-muted-foreground mt-1">
              Ova vrijednost se pamti za sve projekte
            </p>
          </div>

          <div>
            <Label htmlFor="hours">Broj sati rada za ovaj projekt</Label>
            <Input
              id="hours"
              type="number"
              min={0}
              step={0.5}
              value={hours}
              onChange={(e) => setHours(parseFloat(e.target.value) || 0)}
              className="mt-1"
            />
          </div>

          <div className="p-4 bg-muted rounded-lg">
            <div className="flex justify-between text-sm">
              <span>Cijena po satu:</span>
              <span>{settings.laborCostPerHour.toFixed(2)} KM</span>
            </div>
            <div className="flex justify-between text-sm">
              <span>Broj sati:</span>
              <span>{hours}</span>
            </div>
            <div className="flex justify-between font-bold mt-2 pt-2 border-t">
              <span>Ukupno rad:</span>
              <span>{totalLabor.toFixed(2)} KM</span>
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Odustani
          </Button>
          <Button onClick={handleSave}>Spremi</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
