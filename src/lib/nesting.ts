// Guillotine-style nesting algoritam za CutMaster
// Jednostavan ali efikasan algoritam za rezanje ploča

import { Part, Sheet, CutPiece, NestingResult, ProjectSettings } from '@/types';
import { v4 as uuidv4 } from 'uuid';

interface FreeRectangle {
  x: number;
  y: number;
  width: number;
  height: number;
}

// Razvij sve dijelove u pojedinačne komade (prema quantity)
function expandParts(parts: Part[]): Part[] {
  const expanded: Part[] = [];
  parts.forEach((part) => {
    for (let i = 0; i < part.quantity; i++) {
      expanded.push({ ...part, quantity: 1 });
    }
  });
  return expanded;
}

// Sortiraj dijelove po površini (veći prvo - poboljšava efikasnost)
function sortByArea(parts: Part[]): Part[] {
  return [...parts].sort((a, b) => b.length * b.width - a.length * a.width);
}

// Provjeri može li dio stati u pravokutnik
function canFit(
  part: Part,
  rect: FreeRectangle,
  kerf: number,
  rotated: boolean
): boolean {
  const partWidth = rotated ? part.width : part.length;
  const partHeight = rotated ? part.length : part.width;
  return partWidth + kerf <= rect.width && partHeight + kerf <= rect.height;
}

// Guillotine rezanje - podijeli slobodni prostor nakon postavljanja komada
function guillotineSplit(
  rect: FreeRectangle,
  pieceWidth: number,
  pieceHeight: number,
  kerf: number
): FreeRectangle[] {
  const newRects: FreeRectangle[] = [];
  
  // Desni ostatak
  const rightWidth = rect.width - pieceWidth - kerf;
  if (rightWidth > 50) { // minimalna korisna širina
    newRects.push({
      x: rect.x + pieceWidth + kerf,
      y: rect.y,
      width: rightWidth,
      height: rect.height,
    });
  }
  
  // Donji ostatak (ispod komada, ne cijela širina)
  const bottomHeight = rect.height - pieceHeight - kerf;
  if (bottomHeight > 50) { // minimalna korisna visina
    newRects.push({
      x: rect.x,
      y: rect.y + pieceHeight + kerf,
      width: pieceWidth,
      height: bottomHeight,
    });
  }
  
  return newRects;
}

// Nesting za jednu ploču
function nestOnSheet(
  parts: Part[],
  settings: ProjectSettings
): { placed: CutPiece[]; remaining: Part[] } {
  const placed: CutPiece[] = [];
  const remaining: Part[] = [];
  
  // Slobodni pravokutnici na ploči
  let freeRects: FreeRectangle[] = [
    { x: 0, y: 0, width: settings.sheetLength, height: settings.sheetWidth },
  ];
  
  for (const part of parts) {
    let wasPlaced = false;
    
    // Probaj smjestiti u svaki slobodni pravokutnik
    for (let i = 0; i < freeRects.length; i++) {
      const rect = freeRects[i];
      
      // Probaj normalno
      if (canFit(part, rect, settings.kerfWidth, false)) {
        placed.push({
          part,
          x: rect.x,
          y: rect.y,
          rotated: false,
        });
        
        // Podijeli slobodni prostor
        const newRects = guillotineSplit(
          rect,
          part.length,
          part.width,
          settings.kerfWidth
        );
        freeRects.splice(i, 1, ...newRects);
        wasPlaced = true;
        break;
      }
      
      // Probaj rotirano (90°)
      if (canFit(part, rect, settings.kerfWidth, true)) {
        placed.push({
          part,
          x: rect.x,
          y: rect.y,
          rotated: true,
        });
        
        const newRects = guillotineSplit(
          rect,
          part.width,
          part.length,
          settings.kerfWidth
        );
        freeRects.splice(i, 1, ...newRects);
        wasPlaced = true;
        break;
      }
    }
    
    if (!wasPlaced) {
      remaining.push(part);
    }
  }
  
  return { placed, remaining };
}

// Izračunaj postotak otpada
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

// Glavna funkcija za nesting
export function calculateNesting(
  parts: Part[],
  settings: ProjectSettings,
  maxSheets: number = 10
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
      console.warn('Neki dijelovi su preveliki za ploču:', remaining);
      break;
    }
    
    sheets.push({
      id: uuidv4(),
      pieces: placed,
      wastePercentage: calculateWaste(placed, settings),
    });
    
    remainingParts = remaining;
  }
  
  // Izračunaj ukupnu efikasnost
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

// Generiraj listu rezova
export function generateCutList(
  parts: Part[],
  kerf: number
): { part: Part; cutLength: number; cutWidth: number }[] {
  return parts.map((part) => ({
    part,
    cutLength: part.length + kerf, // dodaj kompenzaciju za pilu
    cutWidth: part.width + kerf,
  }));
}
