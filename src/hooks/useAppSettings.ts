import { useLocalStorage } from './useLocalStorage';

export interface AppSettings {
  // Cijene materijala (globalne, memoriše se)
  materialPrices: Record<string, number>;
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
}

export const DEFAULT_APP_SETTINGS: AppSettings = {
  materialPrices: {},
  edgeBandingPricePerMeter: 0.50,
  defaultMaterial: 'bijela',
  defaultMaterialName: 'Bijela (W980)',
  priceType: 'sheet',
  ivericaSheetLength: 2800,
  ivericaSheetWidth: 2070,
  mdfSheetLength: 2800,
  mdfSheetWidth: 1220,
};

export function useAppSettings() {
  const [settings, setSettings] = useLocalStorage<AppSettings>('cutmaster_app_settings', DEFAULT_APP_SETTINGS);

  const updateSettings = (updates: Partial<AppSettings>) => {
    setSettings((prev) => ({ ...prev, ...updates }));
  };

  const setMaterialPrice = (materialId: string, price: number) => {
    setSettings((prev) => ({
      ...prev,
      materialPrices: {
        ...prev.materialPrices,
        [materialId]: price,
      },
    }));
  };

  const getMaterialPrice = (materialId: string): number => {
    return settings.materialPrices[materialId] || 0;
  };

  const setDefaultMaterial = (materialId: string, materialName: string) => {
    setSettings((prev) => ({
      ...prev,
      defaultMaterial: materialId,
      defaultMaterialName: materialName,
    }));
  };

  return {
    settings,
    updateSettings,
    setMaterialPrice,
    getMaterialPrice,
    setDefaultMaterial,
  };
}
