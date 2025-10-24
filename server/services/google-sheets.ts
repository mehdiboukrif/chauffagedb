import { google } from 'googleapis';
import { type Equipment, type InsertEquipment, type Brand, type EquipmentType } from '@shared/schema';
import { storage } from '../storage';

const getGoogleSheetsApiKey = () => {
  return process.env.GOOGLE_SHEETS_API_KEY || process.env.VITE_GOOGLE_SHEETS_API_KEY || '';
};

const GOOGLE_SHEETS_API_KEY = getGoogleSheetsApiKey();

if (!GOOGLE_SHEETS_API_KEY) {
  console.warn('Google Sheets API key not found. Google Sheets import functionality will be disabled.');
} else {
  console.log('Google Sheets API key found, import functionality enabled.');
}

export interface ImportResult {
  success: boolean;
  message: string;
  imported: number;
  errors: string[];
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

export class GoogleSheetsService {
  private sheets: any;

  constructor() {
    this.initializeSheets();
  }

  private initializeSheets() {
    const apiKey = getGoogleSheetsApiKey();
    if (apiKey) {
      this.sheets = google.sheets({
        version: 'v4',
        auth: apiKey
      });
    }
  }

  private ensureSheetsInitialized() {
    if (!this.sheets) {
      this.initializeSheets();
    }
  }

  async validateConnection(spreadsheetId: string): Promise<boolean> {
    this.ensureSheetsInitialized();
    if (!this.sheets) {
      return false;
    }

    try {
      await this.sheets.spreadsheets.get({
        spreadsheetId,
        fields: 'properties.title'
      });
      return true;
    } catch (error) {
      console.error('Failed to validate Google Sheets connection:', error);
      return false;
    }
  }

  async previewSheet(spreadsheetId: string, sheetName: string, maxRows: number = 10): Promise<SheetPreview | null> {
    this.ensureSheetsInitialized();
    if (!this.sheets) {
      throw new Error('Google Sheets API not configured');
    }

    try {
      const response = await this.sheets.spreadsheets.values.get({
        spreadsheetId,
        range: `${sheetName}!1:${maxRows + 1}`,
        valueRenderOption: 'UNFORMATTED_VALUE',
        dateTimeRenderOption: 'FORMATTED_STRING'
      });

      const values = response.data.values || [];
      if (values.length === 0) {
        return { columns: [], rows: [], totalRows: 0 };
      }

      const headers = values[0] || [];
      const columns: SheetColumn[] = headers.map((header: string, index: number) => ({
        header: header?.toString() || `Column ${index + 1}`,
        index,
        mappedTo: this.suggestFieldMapping(header?.toString() || '')
      }));

      const rows = values.slice(1);

      // Get total row count
      const totalResponse = await this.sheets.spreadsheets.values.get({
        spreadsheetId,
        range: `${sheetName}!A:A`,
        valueRenderOption: 'UNFORMATTED_VALUE'
      });
      const totalRows = (totalResponse.data.values || []).length - 1; // Subtract header row

      return {
        columns,
        rows,
        totalRows: Math.max(0, totalRows)
      };
    } catch (error) {
      console.error('Failed to preview Google Sheet:', error);
      return null;
    }
  }

  /**
   * Import equipment from raw data (headers + rows)
   * This method can be used for CSV/Excel imports or any other data source
   */
  async importFromData(
    headers: string[],
    dataRows: any[][],
    replaceAll: boolean = false
  ): Promise<ImportResult> {
    try {
      if (!headers || headers.length === 0) {
        return {
          success: false,
          message: 'No headers found in the data',
          imported: 0,
          errors: ['Missing headers']
        };
      }

      if (!dataRows || dataRows.length === 0) {
        return {
          success: false,
          message: 'No data rows found',
          imported: 0,
          errors: ['No data']
        };
      }

      // If replaceAll is true, delete all existing equipment
      if (replaceAll) {
        await storage.clearAllData();
      }

      let imported = 0;
      const errors: string[] = [];

      // Get existing brands and equipment types
      const existingBrands = await storage.getBrands();
      const existingEquipmentTypes = await storage.getEquipmentTypes();

      for (let i = 0; i < dataRows.length; i++) {
        const row = dataRows[i];
        const rowNumber = i + 2; // +2 because row 1 is headers

        try {
          const equipmentData = this.parseRowToEquipment(headers, row, existingBrands, existingEquipmentTypes);
          
          if (equipmentData) {
            // Ensure brand exists
            let brand = existingBrands.find(b => b.name.toLowerCase() === equipmentData.brandName.toLowerCase());
            if (!brand) {
              brand = await storage.createBrand({ name: equipmentData.brandName });
              existingBrands.push(brand);
            }

            // Ensure equipment type exists
            let equipmentType = existingEquipmentTypes.find(et => et.name.toLowerCase() === equipmentData.equipmentTypeName.toLowerCase());
            if (!equipmentType) {
              equipmentType = await storage.createEquipmentType({
                name: equipmentData.equipmentTypeName,
                category: this.categorizeEquipmentType(equipmentData.equipmentTypeName)
              });
              existingEquipmentTypes.push(equipmentType);
            }

            // Create equipment
            const insertData: InsertEquipment = {
              ...equipmentData.equipment,
              brandId: brand.id,
              equipmentTypeId: equipmentType.id
            };

            await storage.createEquipment(insertData);
            imported++;
          }
        } catch (error) {
          const errorMessage = error instanceof Error ? error.message : 'Unknown error';
          errors.push(`Row ${rowNumber}: ${errorMessage}`);
        }
      }

      return {
        success: true,
        message: `Successfully imported ${imported} equipment records`,
        imported,
        errors
      };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
      return {
        success: false,
        message: `Import failed: ${errorMessage}`,
        imported: 0,
        errors: [errorMessage]
      };
    }
  }

  async importEquipment(
    spreadsheetId: string, 
    sheetName: string, 
    startRow: number = 2,
    endRow?: number
  ): Promise<ImportResult> {
    this.ensureSheetsInitialized();
    if (!this.sheets) {
      return {
        success: false,
        message: 'Google Sheets API not configured. Please provide a valid API key.',
        imported: 0,
        errors: ['API key missing']
      };
    }

    try {
      // Get the data
      const range = endRow 
        ? `${sheetName}!A1:Z${endRow}`
        : `${sheetName}!A1:Z`;

      const response = await this.sheets.spreadsheets.values.get({
        spreadsheetId,
        range,
        valueRenderOption: 'UNFORMATTED_VALUE',
        dateTimeRenderOption: 'FORMATTED_STRING'
      });

      const values = response.data.values || [];
      if (values.length < 2) {
        return {
          success: false,
          message: 'Sheet must contain at least a header row and one data row',
          imported: 0,
          errors: ['Insufficient data']
        };
      }

      const headers = values[0];
      const dataRows = values.slice(startRow - 1);

      let imported = 0;
      const errors: string[] = [];

      // Get existing brands and equipment types
      const existingBrands = await storage.getBrands();
      const existingEquipmentTypes = await storage.getEquipmentTypes();

      for (let i = 0; i < dataRows.length; i++) {
        const row = dataRows[i];
        const rowNumber = startRow + i;

        try {
          const equipmentData = this.parseRowToEquipment(headers, row, existingBrands, existingEquipmentTypes);
          
          if (equipmentData) {
            // Ensure brand exists
            let brand = existingBrands.find(b => b.name.toLowerCase() === equipmentData.brandName.toLowerCase());
            if (!brand) {
              brand = await storage.createBrand({ name: equipmentData.brandName });
              existingBrands.push(brand);
            }

            // Ensure equipment type exists
            let equipmentType = existingEquipmentTypes.find(et => et.name.toLowerCase() === equipmentData.equipmentTypeName.toLowerCase());
            if (!equipmentType) {
              equipmentType = await storage.createEquipmentType({
                name: equipmentData.equipmentTypeName,
                category: this.categorizeEquipmentType(equipmentData.equipmentTypeName)
              });
              existingEquipmentTypes.push(equipmentType);
            }

            // Create equipment
            const insertData: InsertEquipment = {
              ...equipmentData.equipment,
              brandId: brand.id,
              equipmentTypeId: equipmentType.id
            };

            await storage.createEquipment(insertData);
            imported++;
          }
        } catch (error) {
          const errorMessage = error instanceof Error ? error.message : 'Unknown error';
          errors.push(`Row ${rowNumber}: ${errorMessage}`);
        }
      }

      return {
        success: true,
        message: `Successfully imported ${imported} equipment records`,
        imported,
        errors
      };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
      return {
        success: false,
        message: `Import failed: ${errorMessage}`,
        imported: 0,
        errors: [errorMessage]
      };
    }
  }

  private parseRowToEquipment(
    headers: string[], 
    row: any[], 
    existingBrands: Brand[], 
    existingEquipmentTypes: EquipmentType[]
  ): { equipment: Omit<InsertEquipment, 'brandId' | 'equipmentTypeId'>, brandName: string, equipmentTypeName: string } | null {
    const getValue = (fieldName: string): string => {
      const index = headers.findIndex(h => this.suggestFieldMapping(h) === fieldName);
      return index >= 0 && row[index] !== undefined ? row[index]?.toString().trim() || '' : '';
    };

    const getNumberValue = (fieldName: string): number | undefined => {
      const value = getValue(fieldName);
      if (!value) return undefined;
      const num = parseFloat(value.replace(/[^\d.-]/g, ''));
      return isNaN(num) ? undefined : num;
    };

    const getBooleanValue = (fieldName: string): boolean => {
      const value = getValue(fieldName).toLowerCase();
      return ['oui', 'yes', 'true', '1', 'éligible', 'eligible'].includes(value);
    };

    const model = getValue('model');
    const brandName = getValue('brand') || 'Marque inconnue';
    const equipmentTypeName = getValue('equipmentType') || 'Type inconnu';

    if (!model) {
      throw new Error('Model name is required');
    }

    const equipment: Omit<InsertEquipment, 'brandId' | 'equipmentTypeId'> = {
      model,
      etasEfficiency: getNumberValue('etasEfficiency')?.toString(),
      powerMin: getNumberValue('powerMin')?.toString(),
      powerMax: getNumberValue('powerMax')?.toString() || getNumberValue('powerMin')?.toString(),
      cop: getNumberValue('cop')?.toString(),
      seer: getNumberValue('seer')?.toString(),
      scop: getNumberValue('scop')?.toString(),
      priceMin: getNumberValue('priceMin')?.toString(),
      priceMax: getNumberValue('priceMax')?.toString() || getNumberValue('priceMin')?.toString(),
      installationType: getValue('installationType') || undefined,
      fuelType: getValue('fuelType') || undefined,
      temperatureMin: Math.floor(getNumberValue('temperatureMin') || 0),
      temperatureMax: Math.floor(getNumberValue('temperatureMax') || 0),
      weight: getNumberValue('weight')?.toString(),
      noiseLevel: Math.floor(getNumberValue('noiseLevel') || 0),
      description: getValue('description') || undefined,
      technicalSheet: getValue('technicalSheet') || undefined,
      imageUrl: getValue('imageUrl') || undefined,
      maprimeRenovEligible: getBooleanValue('maprimeRenovEligible'),
      flammeverteStars: Math.floor(getNumberValue('flammeverteStars') || 0) || undefined,
      certifications: this.parseCertifications(getValue('certifications'))
    };

    return { equipment, brandName, equipmentTypeName };
  }

  private parseCertifications(certificationsStr: string): string[] {
    if (!certificationsStr) return [];
    return certificationsStr
      .split(/[,;|\n]/)
      .map(cert => cert.trim())
      .filter(cert => cert.length > 0);
  }

  private categorizeEquipmentType(typeName: string): string {
    const name = typeName.toLowerCase();
    
    if (name.includes('chaudière') || name.includes('boiler')) {
      if (name.includes('bois') || name.includes('wood') || name.includes('granulé') || name.includes('pellet')) {
        return 'wood';
      }
      return 'boiler';
    }
    
    if (name.includes('pac') || name.includes('pompe') || name.includes('heat pump')) {
      return 'heat_pump';
    }
    
    return 'other';
  }

  private suggestFieldMapping(header: string): string | undefined {
    const normalizedHeader = header?.toString().trim() || '';
    
    const mappings: Record<string, string> = {
      'modèle': 'model',
      'model': 'model',
      'marque': 'brand',
      'brand': 'brand',
      'type': 'equipmentType',
      'type d\'équipement': 'equipmentType',
      'equipment type': 'equipmentType',
      'etas': 'etasEfficiency',
      'efficacité etas': 'etasEfficiency',
      'etas efficiency': 'etasEfficiency',
      'rendement': 'etasEfficiency',
      'puissance min': 'powerMin',
      'power min': 'powerMin',
      'puissance max': 'powerMax',
      'power max': 'powerMax',
      'puissance': 'powerMin',
      'power': 'powerMin',
      'prix min': 'priceMin',
      'price min': 'priceMin',
      'prix max': 'priceMax',
      'price max': 'priceMax',
      'prix': 'priceMin',
      'price': 'priceMin',
      'cop': 'cop',
      'seer': 'seer',
      'scop': 'scop',
      'installation': 'installationType',
      'type d\'installation': 'installationType',
      'installation type': 'installationType',
      'combustible': 'fuelType',
      'fuel type': 'fuelType',
      'source': 'fuelType',
      'température min': 'temperatureMin',
      'temperature min': 'temperatureMin',
      'température max': 'temperatureMax',
      'temperature max': 'temperatureMax',
      'poids': 'weight',
      'weight': 'weight',
      'niveau sonore': 'noiseLevel',
      'noise level': 'noiseLevel',
      'description': 'description',
      'maprimerenov': 'maprimeRenovEligible',
      'maprimerénov': 'maprimeRenovEligible',
      'étoiles flamme verte': 'flammeverteStars',
      'flamme verte stars': 'flammeverteStars',
      'certifications': 'certifications',
      'fiche technique': 'technicalSheet',
      'technical sheet': 'technicalSheet',
      'image': 'imageUrl',
      'image url': 'imageUrl'
    };

    return mappings[normalizedHeader.toLowerCase()];
  }
}

export const googleSheetsService = new GoogleSheetsService();
