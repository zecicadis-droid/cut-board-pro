// Tipovi podataka za CutMaster aplikaciju

export interface EdgeBanding {
  uSmjeruGoda: boolean; // kant na dužoj strani (u smjeru goda)
  kontraSmjeraGoda: boolean; // kant na kraćoj strani (kontra smjera goda)
}

export interface Part {
  id: string;
  name: string;
  length: number; // mm - U smjeru goda
  width: number; // mm - Kontra smjera goda
  thickness: number; // mm
  quantity: number;
  material?: string;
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
  kerfWidth: number; // širina proreza pile u mm (default 3-4mm)
  sheetLength: number; // dužina standardne ploče
  sheetWidth: number; // širina standardne ploče
  sheetThickness: number; // debljina ploče
  material: string; // ID materijala
  materialName?: string; // Puni naziv materijala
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
}

// Default vrijednosti
export const DEFAULT_PROJECT_SETTINGS: ProjectSettings = {
  kerfWidth: 3,
  sheetLength: 2800,
  sheetWidth: 2070,
  sheetThickness: 18,
  material: 'bijela',
  materialName: 'Bijela (W980)',
};

export const DEFAULT_EDGE_BANDING: EdgeBanding = {
  uSmjeruGoda: false,
  kontraSmjeraGoda: false,
};
