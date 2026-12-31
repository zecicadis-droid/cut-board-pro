// Lista materijala dostupnih u BiH (Iverica i MDF)
// Ažurirano prema EGGER ponudi

export interface MaterialOption {
  id: string;
  name: string;
  category: 'iverica' | 'mdf_lak' | 'custom';
  thickness: number[]; // dostupne debljine u mm
  description?: string;
  isCustom?: boolean;
}

// Iverica - melaminirana ploča (PAL/PDCH)
export const IVERICA_MATERIALS: MaterialOption[] = [
  // Bijele
  { id: 'w960', name: 'W960 – Klasična bijela', category: 'iverica', thickness: [16, 18, 25] },
  { id: 'w1000', name: 'W1000 – Premium bijela', category: 'iverica', thickness: [16, 18, 25] },
  { id: 'w980', name: 'W980 – Platinasta bijela', category: 'iverica', thickness: [16, 18, 25] },
  { id: 'w1100', name: 'W1100 – Alpin bijela', category: 'iverica', thickness: [16, 18, 25] },
  { id: 'w1200', name: 'W1200 – Porculanska bijela', category: 'iverica', thickness: [18, 25] },
  
  // Crna i sive
  { id: 'u999', name: 'U999 – Crna', category: 'iverica', thickness: [16, 18, 25] },
  { id: 'u708', name: 'U708 – Svijetlo siva', category: 'iverica', thickness: [18, 25] },
  { id: 'u702', name: 'U702 – Kašmir siva', category: 'iverica', thickness: [18, 25] },
  { id: 'u732', name: 'U732 – Prašnjavo siva / antracit', category: 'iverica', thickness: [18, 25] },
  { id: 'u763', name: 'U763 – Biserno siva', category: 'iverica', thickness: [18, 25] },
  { id: 'u961', name: 'U961 – Grafitno siva', category: 'iverica', thickness: [18, 25] },
  { id: 'u968', name: 'U968 – Karbonsko siva', category: 'iverica', thickness: [18, 25] },
  
  // Bež i krem
  { id: 'u222', name: 'U222 – Krem bež', category: 'iverica', thickness: [16, 18, 25] },
  { id: 'u156', name: 'U156 – Pješčano bež', category: 'iverica', thickness: [18, 25] },
  { id: 'u113', name: 'U113 – Pamučno bež', category: 'iverica', thickness: [18, 25] },
  { id: 'u200', name: 'U200 – Bež', category: 'iverica', thickness: [18, 25] },
  { id: 'u201', name: 'U201 – Šljunkasto siva', category: 'iverica', thickness: [18, 25] },
  
  // Boje
  { id: 'u504', name: 'U504 – Plava', category: 'iverica', thickness: [18, 25] },
  { id: 'u599', name: 'U599 – Indigo plava', category: 'iverica', thickness: [18, 25] },
  { id: 'u311', name: 'U311 – Bordo crvena', category: 'iverica', thickness: [18, 25] },
  
  // Drvni dekori sa slikom
  { id: 'h1318', name: 'H1318 – Divlji hrast natur', category: 'iverica', thickness: [18] },
  { id: 'h1401', name: 'H1401 – Cascina pinija', category: 'iverica', thickness: [18] },
  { id: 'h3131', name: 'H3131 – Davos hrast natur', category: 'iverica', thickness: [18] },

  // Hrast dezeni
  { id: 'h1145', name: 'H1145 – Hrast Sonoma', category: 'iverica', thickness: [16, 18, 25], description: 'Najpopularniji' },
  { id: 'h1362', name: 'H1362 – Zlatni hrast', category: 'iverica', thickness: [16, 18, 25] },
  { id: 'h3326', name: 'H3326 – Hrast Bardolino prirodni', category: 'iverica', thickness: [18, 25] },
  { id: 'h3303', name: 'H3303 – Hrast Hamilton', category: 'iverica', thickness: [18, 25] },
  { id: 'h3331', name: 'H3331 – Hrast Nebraska prirodni', category: 'iverica', thickness: [18, 25] },
  { id: 'h1180', name: 'H1180 – Hrast Halifax prirodni', category: 'iverica', thickness: [18, 25] },
  { id: 'h1176', name: 'H1176 – Hrast Halifax bijeljeni', category: 'iverica', thickness: [18, 25] },
  { id: 'h1181', name: 'H1181 – Hrast Halifax tabak', category: 'iverica', thickness: [18, 25] },
  { id: 'h3170', name: 'H3170 – Hrast Kendal prirodni', category: 'iverica', thickness: [18, 25] },
  { id: 'h3395', name: 'H3395 – Hrast Kendal sivi', category: 'iverica', thickness: [18, 25] },
  { id: 'h1277', name: 'H1277 – Hrast Lakeland svijetli', category: 'iverica', thickness: [18, 25] },
  { id: 'h1313', name: 'H1313 – Hrast Whiteriver', category: 'iverica', thickness: [18, 25] },
  { id: 'h2033', name: 'H2033 – Hrast Hunton svijetli', category: 'iverica', thickness: [18, 25] },
  { id: 'h2032', name: 'H2032 – Hrast Hunton tamni', category: 'iverica', thickness: [18, 25] },
  { id: 'h3157', name: 'H3157 – Hrast Vicenza', category: 'iverica', thickness: [18, 25] },
  { id: 'h3325', name: 'H3325 – Hrast Gladstone tabak', category: 'iverica', thickness: [18, 25] },
  
  // Ostala drva
  { id: 'h3730', name: 'H3730 – Hikorija prirodna', category: 'iverica', thickness: [18, 25] },
  { id: 'h3702', name: 'H3702 – Orah Aida duhan', category: 'iverica', thickness: [18, 25] },
  { id: 'h3734', name: 'H3734 – Orah Dijon prirodni', category: 'iverica', thickness: [18, 25] },
  { id: 'h3700', name: 'H3700 – Orah Pacifik', category: 'iverica', thickness: [18, 25] },
  { id: 'h3840', name: 'H3840 – Orah prirodni', category: 'iverica', thickness: [18, 25] },
  { id: 'h3841', name: 'H3841 – Orah tamni', category: 'iverica', thickness: [18, 25] },
  { id: 'h1511', name: 'H1511 – Bukva Bavaria', category: 'iverica', thickness: [16, 18, 25] },
  { id: 'h1599', name: 'H1599 – Bukva Tirol', category: 'iverica', thickness: [18, 25] },
  { id: 'h1401', name: 'H1401 – Bor Cascina', category: 'iverica', thickness: [18, 25] },
  { id: 'h1487', name: 'H1487 – Bor Bramberg', category: 'iverica', thickness: [18, 25] },
  { id: 'h1714', name: 'H1714 – Breza Mainau', category: 'iverica', thickness: [18, 25] },
  { id: 'h1910', name: 'H1910 – Javor prirodni', category: 'iverica', thickness: [18, 25] },
  { id: 'h1636', name: 'H1636 – Trešnja Romana', category: 'iverica', thickness: [18, 25] },
  
  // Beton i kamen
  { id: 'f186', name: 'F186 – Beton svijetli', category: 'iverica', thickness: [18, 25] },
  { id: 'f187', name: 'F187 – Beton tamni', category: 'iverica', thickness: [18, 25] },
  { id: 'f206', name: 'F206 – Crni kamen Pietra Grigia', category: 'iverica', thickness: [18, 25] },
  { id: 'f121', name: 'F121 – Metalno kameno siva', category: 'iverica', thickness: [18, 25] },
  { id: 'f242', name: 'F242 – Terrazzo siva', category: 'iverica', thickness: [18, 25] },
  { id: 'f243', name: 'F243 – Terrazzo tamni', category: 'iverica', thickness: [18, 25] },
];

// MDF Lakirana ploča (fronte - visoki sjaj / mat)
export const MDF_LAK_MATERIALS: MaterialOption[] = [
  // Visoki sjaj
  { id: 'w1000-hg', name: 'W1000 HG – Bijela visoki sjaj', category: 'mdf_lak', thickness: [16, 18, 19] },
  { id: 'u999-hg', name: 'U999 HG – Crna visoki sjaj', category: 'mdf_lak', thickness: [18, 19] },
  { id: 'u708-hg', name: 'U708 HG – Siva visoki sjaj', category: 'mdf_lak', thickness: [18, 19] },
  { id: 'u222-hg', name: 'U222 HG – Krem visoki sjaj', category: 'mdf_lak', thickness: [18, 19] },
  { id: 'w1100-hg', name: 'W1100 HG – Alpin bijela visoki sjaj', category: 'mdf_lak', thickness: [18, 19] },
  
  // Mat
  { id: 'w1000-matt', name: 'W1000 Matt – Bijela mat', category: 'mdf_lak', thickness: [18, 19] },
  { id: 'w980-matt', name: 'W980 Matt – Platinasta bijela mat', category: 'mdf_lak', thickness: [18, 19] },
  { id: 'u999-matt', name: 'U999 Matt – Crna mat', category: 'mdf_lak', thickness: [18, 19] },
  { id: 'u702-matt', name: 'U702 Matt – Kašmir siva mat', category: 'mdf_lak', thickness: [18, 19] },
  { id: 'u732-matt', name: 'U732 Matt – Antracit mat', category: 'mdf_lak', thickness: [18, 19] },
  { id: 'u961-matt', name: 'U961 Matt – Grafitno siva mat', category: 'mdf_lak', thickness: [18, 19] },
  { id: 'u968-matt', name: 'U968 Matt – Karbonsko siva mat', category: 'mdf_lak', thickness: [18, 19] },
  
  // Ostale sive
  { id: 'u705', name: 'U705 – Srednje siva', category: 'mdf_lak', thickness: [18, 19] },
  { id: 'u707', name: 'U707 – Tamno siva', category: 'mdf_lak', thickness: [18, 19] },
  { id: 'u748', name: 'U748 – Taupe siva', category: 'mdf_lak', thickness: [18, 19] },
  { id: 'u750', name: 'U750 – Pebble siva', category: 'mdf_lak', thickness: [18, 19] },
  { id: 'u705-matt', name: 'U705 Matt – Srednje siva mat', category: 'mdf_lak', thickness: [18, 19] },
  { id: 'u707-matt', name: 'U707 Matt – Tamno siva mat', category: 'mdf_lak', thickness: [18, 19] },
  
  // MDF sa drvenim dezenima
  { id: 'h1145-mdf', name: 'H1145 MDF – Hrast Sonoma', category: 'mdf_lak', thickness: [18, 19] },
  { id: 'h1362-mdf', name: 'H1362 MDF – Zlatni hrast', category: 'mdf_lak', thickness: [18, 19] },
  { id: 'h3303-mdf', name: 'H3303 MDF – Hrast Hamilton', category: 'mdf_lak', thickness: [18, 19] },
  { id: 'h1180-mdf', name: 'H1180 MDF – Hrast Halifax prirodni', category: 'mdf_lak', thickness: [18, 19] },
  { id: 'h1334-mdf', name: 'H1334 MDF – Hrast Sherman svijetli', category: 'mdf_lak', thickness: [18, 19] },
  { id: 'h1335-mdf', name: 'H1335 MDF – Hrast Sherman tamni', category: 'mdf_lak', thickness: [18, 19] },
  { id: 'h3450-mdf', name: 'H3450 MDF – Fleetwood bijeli', category: 'mdf_lak', thickness: [18, 19] },
  { id: 'h3453-mdf', name: 'H3453 MDF – Fleetwood lava', category: 'mdf_lak', thickness: [18, 19] },
];

// Sve materijale grupirane
export const ALL_MATERIALS = {
  iverica: IVERICA_MATERIALS,
  mdf_lak: MDF_LAK_MATERIALS,
};

export const MATERIAL_CATEGORIES = [
  { id: 'iverica', name: 'Iverica (PAL)' },
  { id: 'mdf_lak', name: 'MDF Fronte' },
  { id: 'custom', name: 'Vlastiti materijali' },
];

// Helper za dobijanje svih materijala kao flat lista
export function getAllMaterialsFlat(): MaterialOption[] {
  return [
    ...IVERICA_MATERIALS,
    ...MDF_LAK_MATERIALS,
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

export const YILDIZ_MATERIALS: MaterialOption[] = ([
  ['vt408', 'VT 408 – Hrast Sonoma'], ['vt538', 'VT 538 – Sahara'], ['vt539', 'VT 539 – Hrast'], ['vt565', 'VT 565 – Tamni hrast'],
  ['vt568', 'VT 568'], ['vt681', 'VT 681 – Detroit hrast'], ['yt49a', 'YT 49A – Autentični hrast'], ['yt60a', 'YT 60A – Hrast Hamilton'],
] as const).map(([id, name]) => ({ id, name, category: 'iverica', thickness: [18], description: 'Yildiz' }));

// Slike dekora (public/decors). Vlastita slika korisnika ima prednost.
export const BUILTIN_DECORS: Record<string, string> = Object.fromEntries(
  ['h1318', 'h1401', 'h3131', 'u222', 'u702', 'w1000', ...YILDIZ_MATERIALS.map(m => m.id)].map(id => [id, `/decors/${id}.jpg`]));
