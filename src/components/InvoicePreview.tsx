import React, { useRef } from 'react';
import { toPng } from 'html-to-image';
import jsPDF from 'jspdf';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { Download, FileText, Image } from 'lucide-react';
import { PriceCalculation, AdditionalCost } from '@/types';
import { useAppSettings } from '@/hooks/useAppSettings';

interface InvoicePreviewProps {
  projectName: string;
  calculation: PriceCalculation;
  additionalCosts: AdditionalCost[];
  laborHours: number;
  clientName?: string;
  clientPhone?: string;
  clientAddress?: string;
}

export function InvoicePreview({
  projectName,
  calculation,
  additionalCosts,
  laborHours,
  clientName,
  clientPhone,
  clientAddress,
}: InvoicePreviewProps) {
  const invoiceRef = useRef<HTMLDivElement>(null);
  const { settings } = useAppSettings();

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

  const handleDownloadPdf = async () => {
    if (!invoiceRef.current) return;

    try {
      const dataUrl = await toPng(invoiceRef.current, {
        quality: 0.95,
        backgroundColor: '#ffffff',
        pixelRatio: 2,
      });

      const pdf = new jsPDF('p', 'mm', 'a4');
      const imgProps = pdf.getImageProperties(dataUrl);
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = (imgProps.height * pdfWidth) / imgProps.width;

      pdf.addImage(dataUrl, 'PNG', 0, 0, pdfWidth, pdfHeight);
      pdf.save(`ponuda_${projectName.replace(/\s+/g, '_')}_${new Date().toISOString().split('T')[0]}.pdf`);

      toast.success('PDF ponuda uspješno preuzeta!');
    } catch (error) {
      console.error('Greška prilikom preuzimanja PDF-a:', error);
      toast.error('Greška prilikom preuzimanja PDF-a');
    }
  };

  const additionalCostsTotal = additionalCosts.reduce((sum, cost) => sum + cost.total, 0);
  const laborTotal = settings.laborCostPerHour * laborHours;
  const grandTotal = calculation.totalMaterialPrice + calculation.edgeBandingPrice + additionalCostsTotal + laborTotal;

  return (
    <div className="space-y-4">
      <div className="flex gap-2">
        <Button onClick={handleDownloadJpg} variant="outline" className="flex-1 gap-2">
          <Image className="h-4 w-4" />
          JPG
        </Button>
        <Button onClick={handleDownloadPdf} variant="default" className="flex-1 gap-2">
          <Download className="h-4 w-4" />
          PDF Ponuda
        </Button>
      </div>

      <div
        ref={invoiceRef}
        className="bg-white text-black p-6 rounded-lg border"
        style={{ minWidth: '400px' }}
      >
        {/* Zaglavlje s podacima firme */}
        <div className="flex items-start justify-between mb-6">
          <div className="flex items-center gap-3">
            <FileText className="h-10 w-10 text-amber-700" />
            <div>
              <h2 className="text-xl font-bold text-gray-900">
                {settings.companyName || 'CutMaster'}
              </h2>
              {settings.companyPhone && (
                <p className="text-sm text-gray-600">Tel: {settings.companyPhone}</p>
              )}
            </div>
          </div>
          <div className="text-right">
            <p className="text-sm text-gray-500">Ponuda br.</p>
            <p className="font-bold text-gray-900">{projectName}</p>
            <p className="text-sm text-gray-500 mt-1">
              {new Date().toLocaleDateString('hr-HR')}
            </p>
          </div>
        </div>

        <Separator className="my-4 bg-gray-200" />

        {/* Podaci o klijentu */}
        {(clientName || clientPhone || clientAddress) && (
          <div className="mb-4 p-3 bg-gray-50 rounded-lg">
            <p className="text-xs text-gray-500 mb-1">Klijent:</p>
            {clientName && <p className="font-medium text-gray-900">{clientName}</p>}
            {clientPhone && <p className="text-sm text-gray-600">{clientPhone}</p>}
            {clientAddress && <p className="text-sm text-gray-600">{clientAddress}</p>}
          </div>
        )}

        {/* Materijali */}
        <div className="mb-4">
          <h3 className="font-semibold text-gray-900 mb-2">Materijali</h3>
          <div className="space-y-1 text-sm">
            {Object.entries(calculation.materialPrices).map(([id, data]) => (
              <div key={id} className="flex justify-between">
                <span className="text-gray-700">
                  {data.name} ({data.sheets} ploča)
                </span>
                <span className="font-medium text-gray-900">{data.total.toFixed(2)} KM</span>
              </div>
            ))}
          </div>
          <div className="flex justify-between font-medium mt-2 pt-2 border-t border-gray-200">
            <span className="text-gray-700">Ukupno materijali:</span>
            <span className="text-gray-900">{calculation.totalMaterialPrice.toFixed(2)} KM</span>
          </div>
        </div>

        {/* Kantovanje */}
        <div className="mb-4">
          <h3 className="font-semibold text-gray-900 mb-2">Kantovanje</h3>
          <div className="flex justify-between text-sm">
            <span className="text-gray-700">
              Kant traka ({(calculation.edgeBandingLength / 1000).toFixed(2)} m)
            </span>
            <span className="font-medium text-gray-900">{calculation.edgeBandingPrice.toFixed(2)} KM</span>
          </div>
        </div>

        {/* Dodatni troškovi */}
        {additionalCosts.length > 0 && (
          <div className="mb-4">
            <h3 className="font-semibold text-gray-900 mb-2">Okovi i pribor</h3>
            <div className="space-y-1 text-sm">
              {additionalCosts.map((cost) => (
                <div key={cost.id} className="flex justify-between">
                  <span className="text-gray-700">
                    {cost.name} ({cost.quantity} x {cost.pricePerUnit.toFixed(2)} KM)
                  </span>
                  <span className="font-medium text-gray-900">{cost.total.toFixed(2)} KM</span>
                </div>
              ))}
            </div>
            <div className="flex justify-between font-medium mt-2 pt-2 border-t border-gray-200">
              <span className="text-gray-700">Ukupno okovi:</span>
              <span className="text-gray-900">{additionalCostsTotal.toFixed(2)} KM</span>
            </div>
          </div>
        )}

        {/* Rad */}
        {laborHours > 0 && (
          <div className="mb-4">
            <h3 className="font-semibold text-gray-900 mb-2">Rad</h3>
            <div className="flex justify-between text-sm">
              <span className="text-gray-700">
                {laborHours} sati x {settings.laborCostPerHour.toFixed(2)} KM/sat
              </span>
              <span className="font-medium text-gray-900">{laborTotal.toFixed(2)} KM</span>
            </div>
          </div>
        )}

        <Separator className="my-4 bg-gray-200" />

        {/* Ukupno */}
        <div className="flex justify-between text-lg font-bold">
          <span className="text-gray-900">UKUPNO:</span>
          <span className="text-amber-700">{grandTotal.toFixed(2)} KM</span>
        </div>

        {/* Footer */}
        <div className="mt-6 pt-4 border-t border-gray-200 text-center">
          <p className="text-xs text-gray-400">
            Ponuda generirana putem CutMaster aplikacije
          </p>
        </div>
      </div>
    </div>
  );
}
