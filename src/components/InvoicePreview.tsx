import React, { useRef } from 'react';
import { toPng } from 'html-to-image';
import { toast } from 'sonner';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { Download, FileText } from 'lucide-react';
import { PriceCalculation, AdditionalCost } from '@/types';

interface InvoicePreviewProps {
  projectName: string;
  calculation: PriceCalculation;
  additionalCosts: AdditionalCost[];
  laborCost: number;
  laborHours: number;
}

export function InvoicePreview({
  projectName,
  calculation,
  additionalCosts,
  laborCost,
  laborHours,
}: InvoicePreviewProps) {
  const invoiceRef = useRef<HTMLDivElement>(null);

  const handleDownloadJpg = async () => {
    if (!invoiceRef.current) return;

    try {
      const dataUrl = await toPng(invoiceRef.current, {
        quality: 0.95,
        backgroundColor: '#ffffff',
        pixelRatio: 2,
      });

      const link = document.createElement('a');
      link.download = `racun_${projectName.replace(/\s+/g, '_')}_${new Date().toISOString().split('T')[0]}.png`;
      link.href = dataUrl;
      link.click();

      toast.success('Račun uspješno preuzet kao slika!');
    } catch (error) {
      console.error('Greška prilikom preuzimanja:', error);
      toast.error('Greška prilikom preuzimanja računa');
    }
  };

  const additionalCostsTotal = additionalCosts.reduce((sum, cost) => sum + cost.total, 0);
  const laborTotal = laborCost * laborHours;
  const grandTotal = calculation.totalMaterialPrice + calculation.edgeBandingPrice + additionalCostsTotal + laborTotal;

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button onClick={handleDownloadJpg} variant="outline" className="gap-2">
          <Download className="h-4 w-4" />
          Preuzmi kao JPG
        </Button>
      </div>

      <div
        ref={invoiceRef}
        className="bg-background p-6 rounded-lg border"
        style={{ minWidth: '400px' }}
      >
        <div className="flex items-center gap-3 mb-6">
          <FileText className="h-8 w-8 text-primary" />
          <div>
            <h2 className="text-xl font-bold">Račun / Predračun</h2>
            <p className="text-sm text-muted-foreground">Projekt: {projectName}</p>
            <p className="text-sm text-muted-foreground">
              Datum: {new Date().toLocaleDateString('hr-HR')}
            </p>
          </div>
        </div>

        <Separator className="my-4" />

        {/* Materijali */}
        <div className="mb-4">
          <h3 className="font-semibold mb-2">Materijali</h3>
          <div className="space-y-1 text-sm">
            {Object.entries(calculation.materialPrices).map(([id, data]) => (
              <div key={id} className="flex justify-between">
                <span>
                  {data.name} ({data.sheets} ploča)
                </span>
                <span className="font-medium">{data.total.toFixed(2)} KM</span>
              </div>
            ))}
          </div>
          <div className="flex justify-between font-medium mt-2 pt-2 border-t">
            <span>Ukupno materijali:</span>
            <span>{calculation.totalMaterialPrice.toFixed(2)} KM</span>
          </div>
        </div>

        {/* Kantovanje */}
        <div className="mb-4">
          <h3 className="font-semibold mb-2">Kantovanje</h3>
          <div className="flex justify-between text-sm">
            <span>
              Kant traka ({(calculation.edgeBandingLength / 1000).toFixed(2)} m)
            </span>
            <span className="font-medium">{calculation.edgeBandingPrice.toFixed(2)} KM</span>
          </div>
        </div>

        {/* Dodatni troškovi */}
        {additionalCosts.length > 0 && (
          <div className="mb-4">
            <h3 className="font-semibold mb-2">Dodatni troškovi (okovi i pribor)</h3>
            <div className="space-y-1 text-sm">
              {additionalCosts.map((cost) => (
                <div key={cost.id} className="flex justify-between">
                  <span>
                    {cost.name} ({cost.quantity} x {cost.pricePerUnit.toFixed(2)} KM)
                  </span>
                  <span className="font-medium">{cost.total.toFixed(2)} KM</span>
                </div>
              ))}
            </div>
            <div className="flex justify-between font-medium mt-2 pt-2 border-t">
              <span>Ukupno okovi:</span>
              <span>{additionalCostsTotal.toFixed(2)} KM</span>
            </div>
          </div>
        )}

        {/* Rad */}
        {laborHours > 0 && (
          <div className="mb-4">
            <h3 className="font-semibold mb-2">Rad</h3>
            <div className="flex justify-between text-sm">
              <span>
                {laborHours} sati x {laborCost.toFixed(2)} KM/sat
              </span>
              <span className="font-medium">{laborTotal.toFixed(2)} KM</span>
            </div>
          </div>
        )}

        <Separator className="my-4" />

        {/* Ukupno */}
        <div className="flex justify-between text-lg font-bold">
          <span>UKUPNO:</span>
          <span className="text-primary">{grandTotal.toFixed(2)} KM</span>
        </div>
      </div>
    </div>
  );
}
