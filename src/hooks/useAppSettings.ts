import { BUILTIN_DECORS } from '@/lib/materials';
import { useLocalStorage } from './useLocalStorage';
import { MaterialOption } from '@/lib/materials';
import type { EdgePolicy } from '@/types';
import { DEFAULT_EDGE_POLICY } from '@/lib/edge-banding';

export interface MaterialPricing {
  pricePerSheet: number;
  pricePerSqm: number;
}

export interface AppSettings {
  decorTextures?: Record<string, string>;
  edgePolicy?: EdgePolicy;
  edgeBandingPrices?: Record<string, number>;
  // Cijene materijala (globalne, memoriše se) - nova struktura
  hardwarePrices?: Partial<Record<import('@/lib/hardware').HardwareKey, number>>;
  materialPrices: Record<string, MaterialPricing>;
  // Cijena kant trake po dužnom metru
  edgeBandingPricePerMeter: number;
  // Default materijal
  defaultMaterial: string;
  defaultMaterialName: string;
  // Tip cijene: 'sheet' (po ploči) ili 'sqm' (po m²)
  priceType: 'sheet' | 'sqm';
  // Zadnja korištena dimenzija za Ivericu
  ivericaSheetLength: number;
  ivericaSheetWidth: number;
  // Zadnja korištena dimenzija za MDF
  mdfSheetLength: number;
  mdfSheetWidth: number;
  // Vlastiti materijali
  customMaterials: MaterialOption[];
  // Dodatne postavke
  defaultQuantity: number;
  showPriceInList: boolean;
  autoSaveProjects: boolean;
  defaultEdgeBandingWidth: number; // širina kant trake u mm (0.4, 0.8, 1, 2 mm)
  sawBladeWidth: number; // širina lista pile u mm (3-5mm) - za buduće korištenje
  companyName: string;
  companyPhone: string;
  // Cijena rada po satu
  laborCostPerHour: number;
}

export const DEFAULT_APP_SETTINGS: AppSettings = {
  edgePolicy: DEFAULT_EDGE_POLICY,
  edgeBandingPrices: {},
  materialPrices: {},
  edgeBandingPricePerMeter: 0,
  defaultMaterial: 'w980',
  defaultMaterialName: 'W980 – Platinasta bijela',
  priceType: 'sheet',
  ivericaSheetLength: 2800,
  ivericaSheetWidth: 2070,
  mdfSheetLength: 2800,
  mdfSheetWidth: 1220,
  customMaterials: [],
  defaultQuantity: 1,
  showPriceInList: true,
  autoSaveProjects: true,
  defaultEdgeBandingWidth: 2,
  sawBladeWidth: 4,
  companyName: '',
  companyPhone: '',
  laborCostPerHour: 20,
};

export function useAppSettings() {
  const [settings, setSettings] = useLocalStorage<AppSettings>('cutmaster_app_settings', DEFAULT_APP_SETTINGS);

  const updateSettings = (updates: Partial<AppSettings>) => {
    setSettings((prev) => ({ ...prev, ...updates }));
  };

  const setMaterialPrice = (materialId: string, pricePerSheet: number, pricePerSqm: number) => {
    setSettings((prev) => ({
      ...prev,
      materialPrices: {
        ...prev.materialPrices,
        [materialId]: { pricePerSheet, pricePerSqm },
      },
    }));
  };

  const getMaterialPrice = (materialId: string): MaterialPricing => {
    return settings.materialPrices[materialId] || { pricePerSheet: 0, pricePerSqm: 0 };
  };

  const setDefaultMaterial = (materialId: string, materialName: string) => {
    setSettings((prev) => ({
      ...prev,
      defaultMaterial: materialId,
      defaultMaterialName: materialName,
    }));
  };

  const addCustomMaterial = (name: string) => {
    const id = `custom-${Date.now()}`;
    const newMaterial: MaterialOption = {
      id,
      name,
      category: 'custom',
      thickness: [18],
      isCustom: true,
    };
    setSettings((prev) => ({
      ...prev,
      customMaterials: [...prev.customMaterials, newMaterial],
    }));
    return newMaterial;
  };

  const removeCustomMaterial = (id: string) => {
    setSettings((prev) => ({
      ...prev,
      customMaterials: prev.customMaterials.filter((m) => m.id !== id),
    }));
  };

  const setLaborCostPerHour = (cost: number) => {
    setSettings((prev) => ({ ...prev, laborCostPerHour: cost }));
  };

  const setEdgeBandingPrice = (pricePerMeter: number) => {
    setSettings((prev) => ({ ...prev, edgeBandingPricePerMeter: pricePerMeter }));
  };

  const setDecorTexture = (id: string, image?: string) => {
    setSettings(prev => {
      const decorTextures = { ...prev.decorTextures };
      if (image) decorTextures[id] = image; else delete decorTextures[id];
      return { ...prev, decorTextures };
    });
  };

  return {
    settings: { ...settings, decorTextures: { ...BUILTIN_DECORS, ...settings.decorTextures } },
    updateSettings,
    setMaterialPrice,
    getMaterialPrice,
    setDefaultMaterial,
    addCustomMaterial,
    removeCustomMaterial,
    setLaborCostPerHour,
    setEdgeBandingPrice,
    setDecorTexture,
  };
}
