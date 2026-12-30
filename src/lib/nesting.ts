// Guillotine-style nesting algoritam za CutMaster
// Optimizirani algoritam za minimiziranje broja ploca

import { Part, Sheet, CutPiece, NestingResult, ProjectSettings } from '@/types';
import { v4 as uuidv4 } from 'uuid';
import { getMaterialById } from './materials';
import { cutSize } from './edge-banding';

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
  if (rotated && !canRotatePart(part)) return false;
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
  if (rightWidth > 0 && bottomHeight > 0) {
    // Dijeli horizontalno ili vertikalno ovisno sto je bolje
    if (rightWidth * rect.height >= pieceWidth * bottomHeight) {
      // Horizontalni rez je bolji
      if (rightWidth > 0) {
        newRects.push({
          x: rect.x + pieceWidth,
          y: rect.y,
          width: rightWidth,
          height: rect.height,
        });
      }
      if (bottomHeight > 0) {
        newRects.push({
          x: rect.x,
          y: rect.y + pieceHeight,
          width: pieceWidth,
          height: bottomHeight,
        });
      }
    } else {
      // Vertikalni rez je bolji
      if (bottomHeight > 0) {
        newRects.push({
          x: rect.x,
          y: rect.y + pieceHeight,
          width: rect.width,
          height: bottomHeight,
        });
      }
      if (rightWidth > 0) {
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
    if (rightWidth > 0) {
      newRects.push({
        x: rect.x + pieceWidth,
        y: rect.y,
        width: rightWidth,
        height: rect.height,
      });
    }
    if (bottomHeight > 0) {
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
  freeRects: FreeRectangle[],
  preferUnrotated = false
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
    if ((!preferUnrotated || !freeRects.some(r => canFit(part,r,false))) && canFit(part, rect, true)) {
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
  settings: ProjectSettings,
  preferUnrotated = false
): { placed: CutPiece[]; remaining: Part[]; offcuts: FreeRectangle[] } {
  const placed: CutPiece[] = [];
  const remaining: Part[] = [];
  
  // Svaki komad i korisna povrsina uvecaju se za kerf: tako rez postoji samo izmedju komada.
  const kerf = settings.kerf ?? 4, trim = settings.trim ?? 15;
  let freeRects: FreeRectangle[] = [
    { x: trim, y: trim, width: settings.sheetLength - 2 * trim + kerf, height: settings.sheetWidth - 2 * trim + kerf },
  ];
  
  for (const part of parts) {
    const padded = { ...part, length: part.length + kerf, width: part.width + kerf };
    const best = findBestRect(padded, freeRects, preferUnrotated);
    
    if (best) {
      const rect = freeRects[best.index];
      const partWidth = best.rotated ? padded.width : padded.length;
      const partHeight = best.rotated ? padded.length : padded.width;
      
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
  
  return { placed, remaining, offcuts: freeRects.map(r => ({ ...r, width: r.width - kerf, height: r.height - kerf })) };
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

// Directional decors keep their fabrication grain axis unless explicitly overridden.
export function canRotatePart(part: Part): boolean {
  if (part.allowRotation !== undefined) return part.allowRotation;
  const name = part.materialName ?? getMaterialById(part.material)?.name ?? '';
  return !(/^h\d/i.test(part.material) || /hrast|orah|bukva|bor |breza|javor|trešnja|hikorija|fleetwood/i.test(name));
}
export function materialSheetSettings(material: string, settings: ProjectSettings): ProjectSettings {
  const size = settings.materialSheetSizes?.[material];
  // Radna ploca se narucuje kao traka 4100 x 600, bez bocnog obreza.
  if (!size && material === 'kitchen-counter') return { ...settings, sheetLength: 4100, sheetWidth: 600, trim: 0 };
  if (size) return { ...settings, sheetLength: size.length, sheetWidth: size.width };
  return getMaterialById(material)?.category === 'mdf_lak' ? { ...settings, sheetLength: 2800, sheetWidth: 1220 } : settings;
}
function pack(parts: Part[], settings: ProjectSettings, maxSheets: number, preferUnrotated = false): NestingResult {
  let remainingParts = parts;
  const sheets: Sheet[] = [];
  while (remainingParts.length && sheets.length < maxSheets) {
    const { placed, remaining, offcuts } = nestOnSheet(remainingParts, settings, preferUnrotated);
    if (!placed.length) break;
    sheets.push({ id: uuidv4(), pieces: placed, wastePercentage: calculateWaste(placed, settings),
      material: parts[0]?.material, sheetLength: settings.sheetLength, sheetWidth: settings.sheetWidth,
      offcuts: offcuts.filter(r => Math.min(r.width, r.height) >= 100 && Math.max(r.width, r.height) >= 300) });
    remainingParts = remaining;
  }
  const totalSheetArea = sheets.length * settings.sheetLength * settings.sheetWidth;
  const used = sheets.reduce((sum, sheet) => sum + sheet.pieces.reduce((v, p) => v + p.part.length * p.part.width, 0), 0);
  return { sheets, totalSheets: sheets.length, efficiency: totalSheetArea ? used / totalSheetArea * 100 : 0, totalWaste: totalSheetArea - used, unplaced: remainingParts };
}
// Try multiple deterministic orderings; never mix materials or hide unplaced pieces.
export function calculateNesting(parts: Part[], settings: ProjectSettings, maxSheets = 50): NestingResult {
  const groups = new Map<string, Part[]>();
  for (const p of parts) {
    if (!Number.isFinite(p.length) || !Number.isFinite(p.width) || p.length <= 0 || p.width <= 0 || !Number.isInteger(p.quantity) || p.quantity <= 0) throw new Error('Neispravne dimenzije ili količina dijela.');
    groups.set(p.material, [...(groups.get(p.material) ?? []), p]);
  }
  const sheets: Sheet[] = [], unplaced: Part[] = [];
  for (const [material, group] of groups) {
    const dimensions = materialSheetSettings(material, settings);
    if (dimensions.sheetLength <= 0 || dimensions.sheetWidth <= 0) throw new Error('Neispravne dimenzije ploče.');
    // Na tabli se slazu rezne mjere; deductEdge: false ako kant oduzima rezni centar.
    const expanded = expandParts(settings.deductEdge === false ? group : group.map(p => ({ ...p, ...cutSize(p, settings.edgePolicy) })));
    const orders = [sortByArea(expanded), [...expanded].sort((a,b) => b.length-a.length || b.width-a.width), [...expanded].sort((a,b) => b.width-a.width || b.length-a.length), [...expanded].sort((a,b) => Math.max(b.length,b.width)-Math.max(a.length,a.width) || b.length*b.width-a.length*a.width)];
    const candidates = orders.flatMap(order => [false,true].map(prefer => pack(order, dimensions, Math.max(0, maxSheets - sheets.length),prefer)));
    candidates.sort((a,b) => (a.unplaced?.length ?? 0)-(b.unplaced?.length ?? 0) || a.totalSheets-b.totalSheets || a.totalWaste-b.totalWaste);
    const best = candidates[0];
    if (best) { sheets.push(...best.sheets); unplaced.push(...(best.unplaced ?? [])); }
  }
  const stock = sheets.reduce((sum,s) => sum + (s.sheetLength ?? settings.sheetLength)*(s.sheetWidth ?? settings.sheetWidth),0);
  const used = sheets.reduce((sum,s) => sum + s.pieces.reduce((v,p) => v + p.part.length*p.part.width,0),0);
  return { sheets, unplaced, totalSheets: sheets.length, efficiency: stock ? used/stock*100 : 0, totalWaste: stock-used };
}
