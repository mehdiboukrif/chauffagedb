import { apiRequest } from "./queryClient";

export interface GoogleSheetsImportRequest {
  spreadsheetId: string;
  sheetName: string;
  startRow?: number;
  endRow?: number;
}

export interface ImportResult {
  success: boolean;
  message: string;
  imported: number;
  errors: string[];
}

export async function importFromGoogleSheets(request: GoogleSheetsImportRequest): Promise<ImportResult> {
  try {
    const response = await apiRequest('POST', '/api/import/google-sheets', request);
    return await response.json();
  } catch (error) {
    return {
      success: false,
      message: error instanceof Error ? error.message : 'Import failed',
      imported: 0,
      errors: [error instanceof Error ? error.message : 'Unknown error']
    };
  }
}

export async function validateGoogleSheetsConnection(spreadsheetId: string): Promise<boolean> {
  try {
    const response = await apiRequest('POST', '/api/import/validate-sheets', { spreadsheetId });
    const result = await response.json();
    return result.valid === true;
  } catch (error) {
    console.error('Failed to validate Google Sheets connection:', error);
    return false;
  }
}

export interface SheetColumn {
  header: string;
  index: number;
  mappedTo?: string;
}

export interface SheetPreview {
  columns: SheetColumn[];
  rows: string[][];
  totalRows: number;
}

export async function previewGoogleSheet(spreadsheetId: string, sheetName: string): Promise<SheetPreview | null> {
  try {
    const response = await apiRequest('POST', '/api/import/preview-sheets', {
      spreadsheetId,
      sheetName,
      maxRows: 10
    });
    return await response.json();
  } catch (error) {
    console.error('Failed to preview Google Sheet:', error);
    return null;
  }
}

export const EQUIPMENT_FIELD_MAPPINGS = {
  'Modèle': 'model',
  'Model': 'model',
  'Marque': 'brand',
  'Brand': 'brand',
  'Type': 'equipmentType',
  'Type d\'équipement': 'equipmentType',
  'Equipment Type': 'equipmentType',
  'ETAS': 'etasEfficiency',
  'Efficacité ETAS': 'etasEfficiency',
  'ETAS Efficiency': 'etasEfficiency',
  'Rendement': 'etasEfficiency',
  'Puissance Min': 'powerMin',
  'Power Min': 'powerMin',
  'Puissance Max': 'powerMax',
  'Power Max': 'powerMax',
  'Puissance': 'powerMin',
  'Power': 'powerMin',
  'Prix Min': 'priceMin',
  'Price Min': 'priceMin',
  'Prix Max': 'priceMax',
  'Price Max': 'priceMax',
  'Prix': 'priceMin',
  'Price': 'priceMin',
  'COP': 'cop',
  'SEER': 'seer',
  'SCOP': 'scop',
  'Installation': 'installationType',
  'Type d\'installation': 'installationType',
  'Installation Type': 'installationType',
  'Combustible': 'fuelType',
  'Fuel Type': 'fuelType',
  'Source': 'fuelType',
  'Température Min': 'temperatureMin',
  'Temperature Min': 'temperatureMin',
  'Température Max': 'temperatureMax',
  'Temperature Max': 'temperatureMax',
  'Poids': 'weight',
  'Weight': 'weight',
  'Niveau sonore': 'noiseLevel',
  'Noise Level': 'noiseLevel',
  'Description': 'description',
  'MaPrimeRénov': 'maprimeRenovEligible',
  'MaPrimeRenov': 'maprimeRenovEligible',
  'Étoiles Flamme Verte': 'flammeverteStars',
  'Flamme Verte Stars': 'flammeverteStars',
  'Certifications': 'certifications',
  'Fiche technique': 'technicalSheet',
  'Technical Sheet': 'technicalSheet',
  'Image': 'imageUrl',
  'Image URL': 'imageUrl'
} as const;
