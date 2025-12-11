// Tipovi podataka za CutMaster aplikaciju

export interface EdgeBanding {
  uSmjeruGoda: 0 | 1 | 2; // 0 = bez kanta, 1 = jedna strana, 2 = obje strane
  kontraSmjeraGoda: 0 | 1 | 2; // 0 = bez kanta, 1 = jedna strana, 2 = obje strane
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
}

export interface ProjectSettings {
  sheetLength: number; // duzina standardne ploce
  sheetWidth: number; // sirina standardne ploce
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
}

export interface NestingResult {
  sheets: Sheet[];
  totalSheets: number;
  efficiency: number;
  totalWaste: number;
  totalPrice?: number; // Ukupna cijena ploca
}

export interface PriceCalculation {
  materialPrices: Record<string, { sheets: number; pricePerSheet: number; total: number; name: string; area: number }>;
  totalMaterialPrice: number;
  edgeBandingLength: number; // u mm
  edgeBandingPrice: number;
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
