import { Part, ProjectSettings, PriceCalculation } from '@/types';
import { calculateNesting } from './nesting';
import { MaterialPricing } from '@/hooks/useAppSettings';

export function calculateEdgeBandingLength(parts: Part[]): number {
  let totalLength = 0;

  parts.forEach((part) => {
    const { length, width, quantity, edgeBanding } = part;
    
    // U smijeru goda - kant se stavlja na DUŽU stranu (length dimenzija)
    // Primjer: 6 komada x 3000mm = 18000mm (18 metara)
    if (edgeBanding?.uSmjeruGoda === 1) {
      totalLength += length * quantity; // jedna strana
    } else if (edgeBanding?.uSmjeruGoda === 2) {
      totalLength += length * 2 * quantity; // obje strane
    }
    
    // Kontra smijera goda - kant se stavlja na KRAĆU stranu (width dimenzija)
    if (edgeBanding?.kontraSmjeraGoda === 1) {
      totalLength += width * quantity; // jedna strana
    } else if (edgeBanding?.kontraSmjeraGoda === 2) {
      totalLength += width * 2 * quantity; // obje strane
    }
  });

  return totalLength; // u mm
}

export function calculateProjectPrice(
  parts: Part[],
  settings: ProjectSettings,
  materialPrices: Record<string, MaterialPricing>,
  edgeBandingPricePerMeter: number,
  priceType: 'sheet' | 'sqm' = 'sheet'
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

  // Povrsina jedne ploce u m2
  const sheetAreaM2 = (settings.sheetLength * settings.sheetWidth) / 1000000;

  Object.entries(materialGroups).forEach(([materialId, materialParts]) => {
    const nestingResult = calculateNesting(materialParts, settings);
    const sheets = nestingResult.totalSheets;
    
    // Uzmi cijenu iz globalnih postavki
    const pricing = materialPrices[materialId] || { pricePerSheet: 50, pricePerSqm: 10 };
    const pricePerSheet = priceType === 'sqm' ? pricing.pricePerSqm : pricing.pricePerSheet;
    
    // Izracunaj stvarnu iskoristenu povrsinu u m2
    const usedArea = materialParts.reduce((sum, p) => sum + (p.length * p.width * p.quantity) / 1000000, 0);
    const totalSheetArea = sheets * sheetAreaM2;
    
    let total: number;
    if (priceType === 'sqm') {
      // Cijena po m2
      // Ako se koristi cijela ploca (ili vise), racunaj po ploci
      if (sheets >= 1 && usedArea >= sheetAreaM2 * 0.9) {
        total = sheets * pricePerSheet;
      } else {
        // Racunaj po m2
        const pricePerM2 = pricePerSheet / sheetAreaM2;
        total = usedArea * pricePerM2;
      }
    } else {
      // Cijena po ploci
      total = sheets * pricePerSheet;
    }
    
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
  const edgeBandingLength = calculateEdgeBandingLength(parts);
  const edgeBandingPrice = (edgeBandingLength / 1000) * edgeBandingPricePerMeter;

  return {
    materialPrices: calculatedMaterialPrices,
    totalMaterialPrice,
    edgeBandingLength,
    edgeBandingPrice,
    additionalCostsTotal: 0,
    laborCost: 0,
    totalPrice: totalMaterialPrice + edgeBandingPrice,
  };
}
