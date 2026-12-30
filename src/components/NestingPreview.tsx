import { useMemo } from 'react';
import { Project, NestingResult } from '@/types';
import { calculateNesting, materialSheetSettings, canRotatePart } from '@/lib/nesting';
import { useAppSettings } from '@/hooks/useAppSettings';
import { Button } from '@/components/ui/button';
import { useProjects } from '@/hooks/useProjects';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';

interface NestingPreviewProps {
  project: Project;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  materialFilter?: string | null;
}

// Boje za dijelove
const COLORS = [
  '#3B82F6', // blue
  '#22C55E', // green
  '#F97316', // orange
  '#A855F7', // purple
  '#EC4899', // pink
  '#14B8A6', // teal
  '#EAB308', // yellow
  '#EF4444', // red
];

export function NestingPreview({ project, open, onOpenChange, materialFilter }: NestingPreviewProps) {
  const { updatePart } = useProjects();
  const { settings: appSettings } = useAppSettings();
  
  const partsToNest = materialFilter 
    ? project.parts.filter(p => p.material === materialFilter)
    : project.parts;
    
  const nestingResult = useMemo<NestingResult>(() => {
    if (partsToNest.length === 0) return { sheets: [], totalSheets: 0, efficiency: 0, totalWaste: 0 };
    const result = calculateNesting(partsToNest, project.settings);
    const materialId = partsToNest[0]?.material;
    const pricing = appSettings.materialPrices[materialId];
    const pricePerSheet = pricing?.pricePerSheet || 50;
    result.totalPrice = result.totalSheets * pricePerSheet;
    return result;
  }, [partsToNest, project.settings, appSettings.materialPrices]);

  const scale = 0.12; // Skaliranje za prikaz
  const dimensions = materialSheetSettings(partsToNest[0]?.material ?? '', project.settings);
  const sheetWidth = dimensions.sheetLength * scale;
  const sheetHeight = dimensions.sheetWidth * scale;

  if (partsToNest.length === 0) {
    return (
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent side="bottom" className="h-[60vh]">
          <SheetHeader>
            <SheetTitle>Nesting Preview</SheetTitle>
          </SheetHeader>
          <div className="flex items-center justify-center h-full">
            <p className="text-muted-foreground">Dodaj dijelove za prikaz nesting-a</p>
          </div>
        </SheetContent>
      </Sheet>
    );
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="bottom" className="h-[80vh] overflow-y-auto">
        <SheetHeader className="mb-4">
          <SheetTitle>Plan Rezanja (Nesting)</SheetTitle>
        </SheetHeader>

        {(nestingResult.unplaced?.length ?? 0) > 0 && <p role="alert" className="text-destructive mb-4">{nestingResult.unplaced?.length} komada nije stalo na ploče. Provjerite dimenzije i smijer goda; plan nije potpun.</p>}
        <div className="space-y-2 mb-5">{partsToNest.map(p=><div key={p.id} className="flex flex-wrap items-center justify-between gap-2 text-sm border-b border-border pb-2"><span>{p.length} × {p.width} mm · {p.quantity} kom</span><Button variant="outline" size="sm" onClick={()=>updatePart(project.id,p.id,{allowRotation:!canRotatePart(p)})} aria-pressed={canRotatePart(p)}>{canRotatePart(p)?'Rotacija slobodna':'Smijer goda zaključan'}</Button></div>)}</div>
        {/* Statistika */}
        <div className="grid grid-cols-3 gap-3 mb-6">
          <div className="bg-primary/10 rounded-xl p-3 text-center">
            <p className="text-2xl font-bold text-primary">{nestingResult.totalSheets}</p>
            <p className="text-xs text-muted-foreground">Ploca potrebno</p>
          </div>
          <div className="bg-success/10 rounded-xl p-3 text-center">
            <p className="text-2xl font-bold text-success">
              {nestingResult.efficiency.toFixed(1)}%
            </p>
            <p className="text-xs text-muted-foreground">Iskoristenje</p>
          </div>
          <div className="bg-warning/10 rounded-xl p-3 text-center">
            <p className="text-2xl font-bold text-warning">
              {(nestingResult.totalWaste / 1000000).toFixed(2)} m²
            </p>
            <p className="text-xs text-muted-foreground">Otpad</p>
          </div>
        </div>

        {/* Prikaz ploca */}
        <div className="space-y-6">
          {nestingResult.sheets.map((sheet, sheetIndex) => {
            const sheetWidth = (sheet.sheetLength ?? dimensions.sheetLength) * scale;
            const sheetHeight = (sheet.sheetWidth ?? dimensions.sheetWidth) * scale;
            return (
            <div key={sheet.id} className="space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold">Ploča {sheetIndex + 1} · {sheet.sheetLength} × {sheet.sheetWidth} mm · {project.settings.deductEdge === false ? 'gotove mjere' : 'rezne mjere (kant oduzet)'}</h3>
                <span className="text-sm text-muted-foreground">
                  Otpad: {sheet.wastePercentage.toFixed(1)}%
                </span>
              </div>

              {/* SVG prikaz ploce */}
              <div className="overflow-x-auto pb-2">
                <svg
                  width={sheetWidth + 20}
                  height={sheetHeight + 20}
                  className="border border-border rounded-lg bg-muted/30"
                >
                  {/* Pozadina ploce */}
                  <rect
                    x={10}
                    y={10}
                    width={sheetWidth}
                    height={sheetHeight}
                    fill="hsl(var(--muted))"
                    stroke="hsl(var(--border))"
                    strokeWidth={2}
                  />

                  {/* Dijelovi */}
                  {sheet.pieces.map((piece, pieceIndex) => {
                    const w = (piece.rotated ? piece.part.width : piece.part.length) * scale;
                    const h = (piece.rotated ? piece.part.length : piece.part.width) * scale;
                    const x = 10 + piece.x * scale;
                    const y = 10 + piece.y * scale;
                    const color = COLORS[pieceIndex % COLORS.length];

                    return (
                      <g key={`${piece.part.id}-${pieceIndex}`}>
                        <rect
                          x={x}
                          y={y}
                          width={w}
                          height={h}
                          fill={color}
                          stroke="#000"
                          strokeWidth={1}
                          rx={2}
                        />
                        {/* Dimenzije ako ima mjesta */}
                        {w > 30 && h > 15 && (
                          <text
                            x={x + w / 2}
                            y={y + h / 2}
                            textAnchor="middle"
                            dominantBaseline="middle"
                            fill="#fff"
                            fontSize={Math.min(w / 8, 10)}
                            fontWeight="500"
                          >
                            {piece.part.length}x{piece.part.width}
                          </text>
                        )}
                      </g>
                    );
                  })}
                </svg>
              </div>

              {!!sheet.offcuts?.length && <div className="text-xs text-muted-foreground">Upotrebljivi ostaci (mm): {sheet.offcuts.map((r,i)=><span key={i} className="inline-block mr-3">{r.width} × {r.height}</span>)}</div>}
              {/* Lista dijelova na ovoj ploci */}
              <div className="flex flex-wrap gap-2">
                {sheet.pieces.map((piece, pieceIndex) => (
                  <div
                    key={`${piece.part.id}-${pieceIndex}-label`}
                    className="flex items-center gap-1.5 text-xs bg-muted px-2 py-1 rounded"
                  >
                    <div
                      className="w-3 h-3 rounded"
                      style={{ backgroundColor: COLORS[pieceIndex % COLORS.length] }}
                    />
                    <span className="text-muted-foreground">
                      {piece.rotated ? piece.part.width : piece.part.length} x{' '}
                      {piece.rotated ? piece.part.length : piece.part.width}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ); })}
        </div>

        {/* Legenda */}
        <div className="mt-6 pt-4 border-t border-border">
          <h4 className="font-semibold mb-3">Svi dijelovi</h4>
          <div className="grid grid-cols-2 gap-2 text-sm">
            {project.parts.map((part, index) => (
              <div key={part.id} className="flex items-center gap-2">
                <div
                  className="w-4 h-4 rounded"
                  style={{ backgroundColor: COLORS[index % COLORS.length] }}
                />
                <span className="truncate">{part.materialName || part.material}</span>
                <span className="text-muted-foreground ml-auto">x{part.quantity}</span>
              </div>
            ))}
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
