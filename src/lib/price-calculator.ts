import { Part, ProjectSettings, PriceCalculation } from '@/types';
import { calculateNesting, materialSheetSettings } from './nesting';
import { MaterialPricing } from '@/hooks/useAppSettings';
import { summarizeEdges } from './edge-banding';

export function calculateEdgeBandingLength(parts: Part[]): number {
  return summarizeEdges(parts).reduce((sum, group) => sum + group.meters * 1000, 0);
}

export function calculateProjectPrice(
  parts: Part[],
  settings: ProjectSettings,
  materialPrices: Record<string, MaterialPricing>,
  edgeBandingPricePerMeter: number,
  priceType: 'sheet' | 'sqm' = 'sheet',
  edgeBandingPrices: Record<string, number> = {}
): PriceCalculation {
  // Grupiraj dijelove po materijalu
  const materialGroups: Record<string, Part[]> = {};
  parts.forEach((part) => {
    const key = part.material || 'nepoznato';
    if (!materialGroups[key]) materialGroups[key] = [];
    materialGroups[key].push(part);
  });

  // Izracunaj cijenu za svaki materijal
  const calculatedMaterialPrices: PriceCalculation['materialPrices'] = {};
  let totalMaterialPrice = 0;

  Object.entries(materialGroups).forEach(([materialId, materialParts]) => {
    const nestingResult = calculateNesting(materialParts, settings);
    const sheets = nestingResult.totalSheets;
    const dimensions = materialSheetSettings(materialId, settings);
    const sheetAreaM2 = dimensions.sheetLength * dimensions.sheetWidth / 1000000;
    const pricing = materialPrices[materialId] || { pricePerSheet: 0, pricePerSqm: 0 };
    const pricePerSheet = pricing.pricePerSheet;
    const usedArea = materialParts.reduce((sum,p)=>sum+p.length*p.width*p.quantity/1000000,0);
    // Charge complete sheet-area units at sheet price, the remaining area at the independent m² price.
    const whole = Math.floor((usedArea + 1e-9) / sheetAreaM2);
    const remainder = Math.max(0,usedArea-whole*sheetAreaM2);
    const total = priceType === 'sheet' ? sheets * pricing.pricePerSheet : whole * pricing.pricePerSheet + remainder * pricing.pricePerSqm;
    calculatedMaterialPrices[materialId] = {
      sheets,
      pricePerSheet,
      total,
      name: materialParts[0]?.materialName || materialId,
      area: usedArea,
    };
    
    totalMaterialPrice += total;
  });

  // Izracunaj duzinu i cijenu kant trake
  const edgeBandingSummary = summarizeEdges(parts, settings.edgePolicy, edgeBandingPrices, edgeBandingPricePerMeter);
  const edgeBandingLength = edgeBandingSummary.reduce((sum, group) => sum + group.meters * 1000, 0);
  const edgeBandingPrice = edgeBandingSummary.reduce((sum, group) => sum + group.total, 0);

  return {
    materialPrices: calculatedMaterialPrices,
    totalMaterialPrice,
    edgeBandingLength,
    edgeBandingPrice,
    edgeBandingSummary,
    additionalCostsTotal: 0,
    laborCost: 0,
    totalPrice: totalMaterialPrice + edgeBandingPrice,
  };
}
