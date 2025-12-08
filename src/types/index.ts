// Tipovi podataka za CutMaster aplikaciju

export interface Part {
  id: string;
  name: string;
  length: number; // mm
  width: number; // mm
  thickness: number; // mm
  quantity: number;
  material?: string;
  edgeBanding?: {
    top: boolean;
    bottom: boolean;
    left: boolean;
    right: boolean;
  };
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
  material: string;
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
  material: 'Iverica 18mm',
};

export const DEFAULT_EDGE_BANDING = {
  top: false,
  bottom: false,
  left: false,
  right: false,
};
