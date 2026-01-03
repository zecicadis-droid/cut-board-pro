// Guillotine-style nesting algoritam za CutMaster
// Optimizirani algoritam za minimiziranje broja ploca

import { Part, Sheet, CutPiece, NestingResult, ProjectSettings } from '@/types';
import { v4 as uuidv4 } from 'uuid';

interface FreeRectangle {
  x: number;
  y: number;
  width: number;
  height: number;
}

// Razvij sve dijelove u pojedinacne komade (prema quantity)
function expandParts(parts: Part[]): Part[] {
  const expanded: Part[] = [];
  parts.forEach((part) => {
    for (let i = 0; i < part.quantity; i++) {
      expanded.push({ ...part, quantity: 1 });
    }
  });
  return expanded;
}

// Sortiraj dijelove po povrsini (veci prvo - poboljsava efikasnost)
// Zatim po duzoj dimenziji i omjeru za bolje pakiranje
function sortByArea(parts: Part[]): Part[] {
  return [...parts].sort((a, b) => {
    const areaA = a.length * a.width;
    const areaB = b.length * b.width;
    if (areaB !== areaA) return areaB - areaA;
    
    // Ako su iste povrsine, sortiraj po duzoj dimenziji
    const maxA = Math.max(a.length, a.width);
    const maxB = Math.max(b.length, b.width);
    if (maxB !== maxA) return maxB - maxA;
    
    // Na kraju po omjeru (kvadratniji dijelovi prvo - lakse se pakuju)
    const ratioA = Math.min(a.length, a.width) / Math.max(a.length, a.width);
    const ratioB = Math.min(b.length, b.width) / Math.max(b.length, b.width);
    return ratioB - ratioA;
  });
}

// Provjeri moze li dio stati u pravokutnik
function canFit(
  part: Part,
  rect: FreeRectangle,
  rotated: boolean
): boolean {
  const partWidth = rotated ? part.width : part.length;
  const partHeight = rotated ? part.length : part.width;
  return partWidth <= rect.width && partHeight <= rect.height;
}

// Poboljsano Guillotine rezanje - podijeli slobodni prostor nakon postavljanja komada
// Koristi "Best Short Side Fit" heuristiku
function guillotineSplit(
  rect: FreeRectangle,
  pieceWidth: number,
  pieceHeight: number
): FreeRectangle[] {
  const newRects: FreeRectangle[] = [];
  
  const rightWidth = rect.width - pieceWidth;
  const bottomHeight = rect.height - pieceHeight;
  
  // "Best Short Side Fit" - dijeli tako da manji ostatak ostane koristan
  if (rightWidth > 20 && bottomHeight > 20) {
    // Dijeli horizontalno ili vertikalno ovisno sto je bolje
    if (rightWidth * rect.height >= pieceWidth * bottomHeight) {
      // Horizontalni rez je bolji
      if (rightWidth > 20) {
        newRects.push({
          x: rect.x + pieceWidth,
          y: rect.y,
          width: rightWidth,
          height: rect.height,
        });
      }
      if (bottomHeight > 20) {
        newRects.push({
          x: rect.x,
          y: rect.y + pieceHeight,
          width: pieceWidth,
          height: bottomHeight,
        });
      }
    } else {
      // Vertikalni rez je bolji
      if (bottomHeight > 20) {
        newRects.push({
          x: rect.x,
          y: rect.y + pieceHeight,
          width: rect.width,
          height: bottomHeight,
        });
      }
      if (rightWidth > 20) {
        newRects.push({
          x: rect.x + pieceWidth,
          y: rect.y,
          width: rightWidth,
          height: pieceHeight,
        });
      }
    }
  } else {
    // Samo jedan pravokutnik je dovoljno velik
    if (rightWidth > 20) {
      newRects.push({
        x: rect.x + pieceWidth,
        y: rect.y,
        width: rightWidth,
        height: rect.height,
      });
    }
    if (bottomHeight > 20) {
      newRects.push({
        x: rect.x,
        y: rect.y + pieceHeight,
        width: pieceWidth,
        height: bottomHeight,
      });
    }
  }
  
  return newRects;
}

// Pronadi najbolji pravokutnik za dio (Best Short Side Fit - BSSF)
// BSSF daje bolje rezultate od Best Area Fit za većinu slučajeva
function findBestRect(
  part: Part,
  freeRects: FreeRectangle[]
): { index: number; rotated: boolean } | null {
  let bestIndex = -1;
  let bestRotated = false;
  let bestShortSide = Infinity;
  let bestLongSide = Infinity;
  
  for (let i = 0; i < freeRects.length; i++) {
    const rect = freeRects[i];
    
    // Probaj normalno
    if (canFit(part, rect, false)) {
      const leftoverX = rect.width - part.length;
      const leftoverY = rect.height - part.width;
      const shortSide = Math.min(leftoverX, leftoverY);
      const longSide = Math.max(leftoverX, leftoverY);
      
      if (shortSide < bestShortSide || (shortSide === bestShortSide && longSide < bestLongSide)) {
        bestShortSide = shortSide;
        bestLongSide = longSide;
        bestIndex = i;
        bestRotated = false;
      }
    }
    
    // Probaj rotirano
    if (canFit(part, rect, true)) {
      const leftoverX = rect.width - part.width;
      const leftoverY = rect.height - part.length;
      const shortSide = Math.min(leftoverX, leftoverY);
      const longSide = Math.max(leftoverX, leftoverY);
      
      if (shortSide < bestShortSide || (shortSide === bestShortSide && longSide < bestLongSide)) {
        bestShortSide = shortSide;
        bestLongSide = longSide;
        bestIndex = i;
        bestRotated = true;
      }
    }
  }
  
  return bestIndex >= 0 ? { index: bestIndex, rotated: bestRotated } : null;
}

// Nesting za jednu plocu - optimizirano
function nestOnSheet(
  parts: Part[],
  settings: ProjectSettings
): { placed: CutPiece[]; remaining: Part[] } {
  const placed: CutPiece[] = [];
  const remaining: Part[] = [];
  
  // Slobodni pravokutnici na ploci
  let freeRects: FreeRectangle[] = [
    { x: 0, y: 0, width: settings.sheetLength, height: settings.sheetWidth },
  ];
  
  for (const part of parts) {
    const best = findBestRect(part, freeRects);
    
    if (best) {
      const rect = freeRects[best.index];
      const partWidth = best.rotated ? part.width : part.length;
      const partHeight = best.rotated ? part.length : part.width;
      
      placed.push({
        part,
        x: rect.x,
        y: rect.y,
        rotated: best.rotated,
      });
      
      // Podijeli slobodni prostor
      const newRects = guillotineSplit(rect, partWidth, partHeight);
      freeRects.splice(best.index, 1, ...newRects);
      
      // Sortiraj slobodne pravokutnike po povrsini (manji prvo za bolji fit)
      freeRects.sort((a, b) => a.width * a.height - b.width * b.height);
    } else {
      remaining.push(part);
    }
  }
  
  return { placed, remaining };
}

// Izracunaj postotak otpada
function calculateWaste(
  pieces: CutPiece[],
  settings: ProjectSettings
): number {
  const sheetArea = settings.sheetLength * settings.sheetWidth;
  const usedArea = pieces.reduce((sum, piece) => {
    return sum + piece.part.length * piece.part.width;
  }, 0);
  
  return ((sheetArea - usedArea) / sheetArea) * 100;
}

// Glavna funkcija za nesting - optimizirana za minimalnu potrosnju ploca
export function calculateNesting(
  parts: Part[],
  settings: ProjectSettings,
  maxSheets: number = 50
): NestingResult {
  if (parts.length === 0) {
    return {
      sheets: [],
      totalSheets: 0,
      efficiency: 0,
      totalWaste: 0,
    };
  }
  
  // Razvij i sortiraj dijelove
  let remainingParts = sortByArea(expandParts(parts));
  const sheets: Sheet[] = [];
  
  while (remainingParts.length > 0 && sheets.length < maxSheets) {
    const { placed, remaining } = nestOnSheet(remainingParts, settings);
    
    if (placed.length === 0) {
      // Nijedan dio nije mogao stati - preveliki dijelovi
      console.warn('Neki dijelovi su preveliki za plocu:', remaining);
      break;
    }
    
    sheets.push({
      id: uuidv4(),
      pieces: placed,
      wastePercentage: calculateWaste(placed, settings),
    });
    
    remainingParts = remaining;
  }
  
  // Izracunaj ukupnu efikasnost
  const totalSheetArea = sheets.length * settings.sheetLength * settings.sheetWidth;
  const totalUsedArea = sheets.reduce(
    (sum, sheet) =>
      sum +
      sheet.pieces.reduce(
        (pieceSum, piece) => pieceSum + piece.part.length * piece.part.width,
        0
      ),
    0
  );
  
  return {
    sheets,
    totalSheets: sheets.length,
    efficiency: totalSheetArea > 0 ? (totalUsedArea / totalSheetArea) * 100 : 0,
    totalWaste: totalSheetArea - totalUsedArea,
  };
}
