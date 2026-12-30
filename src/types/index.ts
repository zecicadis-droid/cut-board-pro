// Tipovi podataka za CutMaster aplikaciju

export type EdgeThickness = 0.4 | 1 | 2;
export type EdgeSide = 'D1' | 'D2' | 'Š1' | 'Š2';
export interface EdgePolicy {
  frontThickness: EdgeThickness;
  bodyThickness: EdgeThickness;
}
export interface EdgeBanding {
  uSmjeruGoda: 0 | 1 | 2; // 0 = bez kanta, 1 = jedna strana, 2 = obje strane
  kontraSmjeraGoda: 0 | 1 | 2; // 0 = bez kanta, 1 = jedna strana, 2 = obje strane
  sides?: Partial<Record<EdgeSide, { thickness: EdgeThickness; decor?: string } | null>>;
}

export interface Part {
  id: string;
  length: number; // mm - U smijeru goda
  width: number; // mm - Kontra smijera goda
  quantity: number;
  material: string; // ID materijala - obavezno polje
  materialName?: string; // Puni naziv materijala
  edgeBanding: EdgeBanding;
  notes?: string;
  allowRotation?: boolean;
  panelRole?: 'front' | 'body' | 'back' | 'counter';
  /** Stvarne dužine ivica kada kosi rez odstupa od pravougaonog obruba. */
  edgeLengths?: Partial<Record<EdgeSide, number>>;
}

export interface Project {
  id: string;
  name: string;
  description?: string;
  createdAt: string;
  updatedAt: string;
  parts: Part[];
  isFavorite: boolean;
  folderId?: string;
  settings: ProjectSettings;
  additionalCosts?: AdditionalCost[];
  laborHours?: number;
  clientName?: string;
  clientPhone?: string;
  clientAddress?: string;
  furniturePlan?: { config: import('@/lib/kitchen').KitchenConfig; runs: import('@/lib/kitchen').FurnitureRun[] };
  manualPlan?: import('@/lib/manual-drawing').ManualPlan;
}

export interface ProjectSettings {
  edgePolicy?: EdgePolicy;
  materialSheetSizes?: Record<string, { length: number; width: number }>;
  sheetLength: number; // duzina standardne ploce
  sheetWidth: number; // sirina standardne ploce
  kerf?: number; // rez pile, mm (standard 4)
  trim?: number; // obrez svake ivice table, mm (standard 15)
  deductEdge?: boolean; // false = kant oduzima rezni centar
  defaultMaterial: string; // Default ID materijala
  defaultMaterialName?: string; // Default puni naziv materijala
}

export interface Folder {
  id: string;
  name: string;
  color?: string;
}

export interface CutPiece {
  part: Part;
  x: number;
  y: number;
  rotated: boolean;
}

export interface Sheet {
  id: string;
  pieces: CutPiece[];
  wastePercentage: number;
  material?: string;
  sheetLength?: number;
  sheetWidth?: number;
  offcuts?: { x: number; y: number; width: number; height: number }[];
}

export interface NestingResult {
  sheets: Sheet[];
  totalSheets: number;
  efficiency: number;
  totalWaste: number;
  unplaced?: Part[];
  totalPrice?: number; // Ukupna cijena ploca
}

// Dodatni troškovi za pločasti namještaj
export interface AdditionalCost {
  id: string;
  name: string;
  category: AdditionalCostCategory;
  quantity: number;
  pricePerUnit: number;
  total: number;
}

export type AdditionalCostCategory = 
  | 'sarke' // Šarke
  | 'rucke' // Ručke
  | 'klizni_mehanizmi' // Klizni mehanizmi
  | 'ladice' // Vodilice za ladice
  | 'tipli' // Tipli i spojnice
  | 'vijci' // Vijci i šarafi
  | 'nogice' // Nogice
  | 'police' // Nosači polica
  | 'brave' // Brave
  | 'softclose' // Soft close mehanizmi
  | 'led' // LED rasvjeta
  | 'ostalo'; // Ostalo

export const ADDITIONAL_COST_CATEGORIES: { id: AdditionalCostCategory; name: string }[] = [
  { id: 'sarke', name: 'Šarke' },
  { id: 'rucke', name: 'Ručke' },
  { id: 'klizni_mehanizmi', name: 'Klizni mehanizmi' },
  { id: 'ladice', name: 'Vodilice za ladice' },
  { id: 'tipli', name: 'Tipli i spojnice' },
  { id: 'vijci', name: 'Vijci i šarafi' },
  { id: 'nogice', name: 'Nogice' },
  { id: 'police', name: 'Nosači polica' },
  { id: 'brave', name: 'Brave' },
  { id: 'softclose', name: 'Soft close mehanizmi' },
  { id: 'led', name: 'LED rasvjeta' },
  { id: 'ostalo', name: 'Ostalo' },
];

export interface PriceCalculation {
  materialPrices: Record<string, { sheets: number; pricePerSheet: number; total: number; name: string; area: number }>;
  totalMaterialPrice: number;
  edgeBandingLength: number; // u mm
  edgeBandingPrice: number;
  edgeBandingSummary?: { decor: string; thickness: EdgeThickness; meters: number; pricePerMeter: number; total: number }[];
  additionalCostsTotal: number;
  laborCost: number;
  totalPrice: number;
}

// Default vrijednosti - Iverica 2800x2070, MDF 2800x1220
export const DEFAULT_PROJECT_SETTINGS: ProjectSettings = {
  sheetLength: 2800,
  sheetWidth: 2070,
  defaultMaterial: 'bijela',
  defaultMaterialName: 'Bijela (W980)',
};

export const DEFAULT_EDGE_BANDING: EdgeBanding = {
  uSmjeruGoda: 0,
  kontraSmjeraGoda: 0,
};
