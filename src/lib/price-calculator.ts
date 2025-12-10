import { Part, ProjectSettings, PriceCalculation } from '@/types';
import { calculateNesting } from './nesting';

export function calculateEdgeBandingLength(parts: Part[]): number {
  let totalLength = 0;

  parts.forEach((part) => {
    const { length, width, quantity, edgeBanding } = part;
    
    // U smjeru goda - kant se stavlja na kraće strane (width dimenzija)
    if (edgeBanding?.uSmjeruGoda === 1) {
      totalLength += width * quantity; // jedna strana
    } else if (edgeBanding?.uSmjeruGoda === 2) {
      totalLength += width * 2 * quantity; // obje strane
    }
    
    // Kontra smjera goda - kant se stavlja na duže strane (length dimenzija)
    if (edgeBanding?.kontraSmjeraGoda === 1) {
      totalLength += length * quantity; // jedna strana
    } else if (edgeBanding?.kontraSmjeraGoda === 2) {
      totalLength += length * 2 * quantity; // obje strane
    }
  });

  return totalLength; // u mm
}

export function calculateProjectPrice(
  parts: Part[],
  settings: ProjectSettings
): PriceCalculation {
  // Grupiraj dijelove po materijalu
  const materialGroups: Record<string, Part[]> = {};
  parts.forEach((part) => {
    const key = part.material || 'nepoznato';
    if (!materialGroups[key]) materialGroups[key] = [];
    materialGroups[key].push(part);
  });

  // Izračunaj cijenu za svaki materijal
  const materialPrices: PriceCalculation['materialPrices'] = {};
  let totalMaterialPrice = 0;

  Object.entries(materialGroups).forEach(([materialId, materialParts]) => {
    const nestingResult = calculateNesting(materialParts, settings);
    const sheets = nestingResult.totalSheets;
    
    // Uzmi cijenu iz settings.materialPrices ili default
    const pricePerSheet = settings.materialPrices?.[materialId] 
      || settings.defaultPricePerSheet 
      || 50;
    
    const total = sheets * pricePerSheet;
    
    materialPrices[materialId] = {
      sheets,
      pricePerSheet,
      total,
      name: materialParts[0]?.materialName || materialId,
    };
    
    totalMaterialPrice += total;
  });

  // Izračunaj dužinu i cijenu kant trake
  const edgeBandingLength = calculateEdgeBandingLength(parts);
  const edgeBandingPricePerMeter = settings.edgeBandingPricePerMeter || 0.50;
  const edgeBandingPrice = (edgeBandingLength / 1000) * edgeBandingPricePerMeter;

  return {
    materialPrices,
    totalMaterialPrice,
    edgeBandingLength,
    edgeBandingPrice,
    totalPrice: totalMaterialPrice + edgeBandingPrice,
  };
}
