// Tipovi podataka za CutMaster aplikaciju

export interface EdgeBanding {
  uSmjeruGoda: 0 | 1 | 2; // 0 = bez kanta, 1 = jedna strana, 2 = obje strane
  kontraSmjeraGoda: 0 | 1 | 2; // 0 = bez kanta, 1 = jedna strana, 2 = obje strane
}

export interface Part {
  id: string;
  name: string;
  length: number; // mm - U smjeru goda
  width: number; // mm - Kontra smjera goda
  thickness: number; // mm
  quantity: number;
  material: string; // ID materijala - obavezno polje
  materialName?: string; // Puni naziv materijala
  edgeBanding: EdgeBanding;
  notes?: string;
  pricePerSheet?: number; // Cijena po ploči (KM)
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
  sheetLength: number; // dužina standardne ploče
  sheetWidth: number; // širina standardne ploče
  sheetThickness: number; // debljina ploče
  defaultMaterial: string; // Default ID materijala
  defaultMaterialName?: string; // Default puni naziv materijala
  defaultPricePerSheet?: number; // Default cijena po ploči
  edgeBandingPricePerMeter?: number; // Cijena kant trake po dužnom metru (KM)
  materialPrices?: Record<string, number>; // Cijena po ploči za svaki materijal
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
  totalPrice?: number; // Ukupna cijena ploča
}

export interface PriceCalculation {
  materialPrices: Record<string, { sheets: number; pricePerSheet: number; total: number; name: string }>;
  totalMaterialPrice: number;
  edgeBandingLength: number; // u mm
  edgeBandingPrice: number;
  totalPrice: number;
}

// Default vrijednosti
export const DEFAULT_PROJECT_SETTINGS: ProjectSettings = {
  sheetLength: 2800,
  sheetWidth: 2070,
  sheetThickness: 18,
  defaultMaterial: 'bijela',
  defaultMaterialName: 'Bijela (W980)',
  defaultPricePerSheet: 50,
  edgeBandingPricePerMeter: 0.50, // 0.50 KM po dužnom metru
  materialPrices: {},
};

export const DEFAULT_EDGE_BANDING: EdgeBanding = {
  uSmjeruGoda: 0,
  kontraSmjeraGoda: 0,
};
