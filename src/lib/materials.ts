// Lista materijala dostupnih u BiH (Iverica i Medijapan)
// Bazirano na ponudi iz Sarajeva, Banja Luke, Mostara, Tuzle

export interface MaterialOption {
  id: string;
  name: string;
  category: 'iverica' | 'medijapan' | 'mdf_lak' | 'oplemeljena';
  thickness: number[]; // dostupne debljine u mm
  description?: string;
}

// Iverica - melaminirana ploča (PAL/PDCH)
export const IVERICA_MATERIALS: MaterialOption[] = [
  // Jednobojna
  { id: 'bijela', name: 'Bijela (W980)', category: 'iverica', thickness: [10, 16, 18, 22, 25, 28], description: 'Klasična bijela' },
  { id: 'bijela-premium', name: 'Bijela Premium (W1000)', category: 'iverica', thickness: [18, 25], description: 'Snježno bijela' },
  { id: 'crna', name: 'Crna (U999)', category: 'iverica', thickness: [16, 18, 25], description: 'Mat crna' },
  { id: 'siva-svijetla', name: 'Siva Svijetla (U708)', category: 'iverica', thickness: [18, 25] },
  { id: 'siva-tamna', name: 'Siva Tamna (U960)', category: 'iverica', thickness: [18, 25] },
  { id: 'antracit', name: 'Antracit (U963)', category: 'iverica', thickness: [18, 25] },
  { id: 'bež', name: 'Bež / Krem (U222)', category: 'iverica', thickness: [16, 18, 25] },
  { id: 'cappuccino', name: 'Cappuccino (U204)', category: 'iverica', thickness: [18, 25] },
  
  // Drvo dezeni - Hrast
  { id: 'zlatni-hrast', name: 'Zlatni Hrast (H3303)', category: 'iverica', thickness: [16, 18, 25], description: 'Najpopularniji' },
  { id: 'bardolino-hrast', name: 'Bardolino Hrast (H1146)', category: 'iverica', thickness: [18, 25] },
  { id: 'halifax-hrast-prirodni', name: 'Halifax Hrast Prirodni (H1180)', category: 'iverica', thickness: [18, 25] },
  { id: 'halifax-hrast-tabak', name: 'Halifax Hrast Tabak (H1181)', category: 'iverica', thickness: [18, 25] },
  { id: 'sonoma-hrast', name: 'Sonoma Hrast (H1145)', category: 'iverica', thickness: [16, 18, 25], description: 'Veoma tražen' },
  { id: 'sonoma-hrast-tamni', name: 'Sonoma Hrast Tamni (H1151)', category: 'iverica', thickness: [18, 25] },
  { id: 'craft-hrast-zlatni', name: 'Craft Hrast Zlatni (K003)', category: 'iverica', thickness: [18, 25] },
  { id: 'craft-hrast-tabak', name: 'Craft Hrast Tabak (K004)', category: 'iverica', thickness: [18, 25] },
  { id: 'hrast-sanremo', name: 'Hrast San Remo (H1267)', category: 'iverica', thickness: [18, 25] },
  { id: 'hrast-arlington', name: 'Hrast Arlington (H3303)', category: 'iverica', thickness: [18, 25] },
  
  // Drvo dezeni - Ostalo
  { id: 'orah', name: 'Orah (H3734)', category: 'iverica', thickness: [16, 18, 25] },
  { id: 'orah-dijon', name: 'Orah Dijon (H3700)', category: 'iverica', thickness: [18, 25] },
  { id: 'bukva', name: 'Bukva (H1511)', category: 'iverica', thickness: [16, 18, 25] },
  { id: 'jasen', name: 'Jasen (H3840)', category: 'iverica', thickness: [18, 25] },
  { id: 'brijest', name: 'Brijest (H3058)', category: 'iverica', thickness: [18, 25] },
  { id: 'wenge', name: 'Wenge (H3058)', category: 'iverica', thickness: [18, 25] },
  { id: 'trešnja', name: 'Trešnja Havana (H1615)', category: 'iverica', thickness: [18, 25] },
  
  // Beton/Kamen
  { id: 'beton-svijetli', name: 'Beton Svijetli (F274)', category: 'iverica', thickness: [18, 25] },
  { id: 'beton-tamni', name: 'Beton Tamni (F275)', category: 'iverica', thickness: [18, 25] },
  { id: 'beton-chicago', name: 'Beton Chicago (F186)', category: 'iverica', thickness: [18, 25] },
];

// MDF Lakirana ploča (visoki sjaj / mat)
export const MDF_LAK_MATERIALS: MaterialOption[] = [
  { id: 'bijela-sjaj', name: 'Bijela Visoki Sjaj', category: 'mdf_lak', thickness: [16, 18, 19, 22], description: 'High Gloss' },
  { id: 'bijela-mat', name: 'Bijela Mat', category: 'mdf_lak', thickness: [16, 18, 19] },
  { id: 'crna-sjaj', name: 'Crna Visoki Sjaj', category: 'mdf_lak', thickness: [18, 19] },
  { id: 'crna-mat', name: 'Crna Mat / Soft Touch', category: 'mdf_lak', thickness: [18, 19] },
  { id: 'crvena-sjaj', name: 'Crvena Visoki Sjaj', category: 'mdf_lak', thickness: [18, 19] },
  { id: 'siva-sjaj', name: 'Siva Visoki Sjaj', category: 'mdf_lak', thickness: [18, 19] },
  { id: 'cappuccino-sjaj', name: 'Cappuccino Visoki Sjaj', category: 'mdf_lak', thickness: [18, 19] },
  { id: 'antracit-sjaj', name: 'Antracit Visoki Sjaj', category: 'mdf_lak', thickness: [18, 19] },
  { id: 'bež-sjaj', name: 'Bež Visoki Sjaj', category: 'mdf_lak', thickness: [18, 19] },
  { id: 'vanila-sjaj', name: 'Vanila Visoki Sjaj', category: 'mdf_lak', thickness: [18, 19] },
];

// MDF - sirovi i obloženi
export const MEDIJAPAN_MATERIALS: MaterialOption[] = [
  { id: 'mdf-sirovi', name: 'MDF Sirovi', category: 'medijapan', thickness: [3, 4, 6, 8, 10, 12, 16, 18, 22, 25, 30] },
  { id: 'mdf-vodonepropusni', name: 'MDF Vodootporni (zeleni)', category: 'medijapan', thickness: [12, 16, 18, 22] },
  { id: 'mdf-vatrootporni', name: 'MDF Vatrootporni (crveni)', category: 'medijapan', thickness: [16, 18] },
  { id: 'hdf', name: 'HDF Ploča', category: 'medijapan', thickness: [3, 4, 5, 6] },
];

// Sve materijale grupirane
export const ALL_MATERIALS = {
  iverica: IVERICA_MATERIALS,
  mdf_lak: MDF_LAK_MATERIALS,
  medijapan: MEDIJAPAN_MATERIALS,
};

export const MATERIAL_CATEGORIES = [
  { id: 'iverica', name: 'Iverica (PAL/PDCH)' },
  { id: 'mdf_lak', name: 'MDF Lakirana' },
  { id: 'medijapan', name: 'MDF / Medijapan' },
];

// Helper za dobijanje svih materijala kao flat lista
export function getAllMaterialsFlat(): MaterialOption[] {
  return [
    ...IVERICA_MATERIALS,
    ...MDF_LAK_MATERIALS,
    ...MEDIJAPAN_MATERIALS,
  ];
}

// Helper za pronalaženje materijala po ID-u
export function getMaterialById(id: string): MaterialOption | undefined {
  return getAllMaterialsFlat().find(m => m.id === id);
}

// Helper za dobijanje naziva materijala
export function getMaterialName(id: string): string {
  const material = getMaterialById(id);
  return material?.name || id;
}
