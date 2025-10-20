import * as cheerio from 'cheerio';
import { db } from '../db';
import { scrapingLogs, equipmentPending, equipment } from '../../shared/schema';
import { eq } from 'drizzle-orm';

const EDIBATEC_BASE_URL = 'https://www.edibatec.org';
const DEFAULT_RATE_LIMIT_MS = 2000; // 2 seconds between requests

// Helper function to normalize text for comparison
function normalizeText(text: string): string {
  return text.toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '') // Remove diacritics
    .trim();
}

interface ScraperConfig {
  maxItems?: number;
  skipExisting?: boolean;
  rateLimitMs?: number;
}

interface EdibatecProduct {
  code: string;
  model: string;
  brand: string;
  type: string;
  rawData: any;
  // Technical specs
  etasEfficiency?: number;
  powerMin?: number;
  powerMax?: number;
  cop?: number;
  seer?: number;
  scop?: number;
  installationType?: string;
  fuelType?: string;
  temperatureMin?: number;
  temperatureMax?: number;
  certifications?: any;
  maprimeRenovEligible?: boolean;
  dimensions?: any;
  weight?: number;
  noiseLevel?: number;
  description?: string;
  technicalSheet?: string;
  imageUrl?: string;
}

export class EdibatecScraper {
  private rateLimitMs: number;
  private lastRequestTime: number = 0;

  constructor(config?: ScraperConfig) {
    this.rateLimitMs = config?.rateLimitMs || DEFAULT_RATE_LIMIT_MS;
  }

  /**
   * Rate limiting: wait before making the next request
   */
  private async rateLimit(): Promise<void> {
    const now = Date.now();
    const timeSinceLastRequest = now - this.lastRequestTime;
    
    if (timeSinceLastRequest < this.rateLimitMs) {
      const waitTime = this.rateLimitMs - timeSinceLastRequest;
      await new Promise(resolve => setTimeout(resolve, waitTime));
    }
    
    this.lastRequestTime = Date.now();
  }

  /**
   * Fetch a single product page from Edibatec
   */
  private async fetchProductPage(edibatecCode: string): Promise<string> {
    await this.rateLimit();
    
    // Try consultation/base first, then fall back to consult
    const paths = [
      '/consultation/base/fiche_produit.php',
      '/consult/fiche_produit.php',
    ];
    
    for (const path of paths) {
      const url = `${EDIBATEC_BASE_URL}${path}?codeEdi=${edibatecCode}`;
      
      try {
        const response = await fetch(url, {
          headers: {
            'User-Agent': 'Mozilla/5.0 (compatible; ChauffageDB/1.0; +https://chauffagedb.fr)',
          },
        });

        if (response.ok) {
          return await response.text();
        }
      } catch (error) {
        console.log(`Failed to fetch from ${url}, trying next...`);
      }
    }
    
    throw new Error(`Failed to fetch product ${edibatecCode} from all known paths`);
  }

  /**
   * Parse a product page and extract data
   */
  private parseProductPage(html: string, edibatecCode: string): EdibatecProduct {
    const $ = cheerio.load(html);
    
    // Extract brand from first h2
    const brandText = $('h2').eq(0).text().trim();
    const brand = brandText || 'Unknown Brand';
    
    // Extract all h2 headers for comprehensive text analysis
    const allHeaders = $('h2').map((i, el) => $(el).text().trim()).get().join(' ');
    const normalizedHeaders = normalizeText(allHeaders);
    
    // Extract descriptions (typically h2[1] and h2[2])
    const categoryTitle = $('h2').eq(1).text().trim();
    const descriptionTitle = $('h2').eq(2).text().trim();
    const fullDescription = [categoryTitle, descriptionTitle].filter(Boolean).join(' - ');
    
    // Extract model reference from table
    let model = 'Unknown Model';
    $('table tr').each((i, row) => {
      const label = normalizeText($(row).find('td').eq(0).text());
      const value = $(row).find('td').eq(1).text().trim();
      if (label.includes('reference commerciale')) {
        model = value;
      }
    });
    
    // Determine type from all headers (scan both h2s and category)
    let type = 'Unknown Type';
    if (normalizedHeaders.includes('air/eau') || normalizedHeaders.includes('air eau')) {
      type = 'PAC air/eau';
    } else if (normalizedHeaders.includes('air/air') || normalizedHeaders.includes('air air')) {
      type = 'PAC air/air';
    } else if (normalizedHeaders.includes('geotherm')) {
      type = 'PAC géothermique';
    } else if (normalizedHeaders.includes('hybride')) {
      type = 'PAC hybride';
    } else if (normalizedHeaders.includes('chaudiere gaz') || normalizedHeaders.includes('gaz condensation')) {
      type = 'Chaudière gaz';
    } else if (normalizedHeaders.includes('bois') || normalizedHeaders.includes('pellet') || normalizedHeaders.includes('granules')) {
      type = 'Chaudière bois/pellets';
    }
    
    // Extract certifications and eligibility
    const certifications: string[] = [];
    let maprimeRenovEligible = false;
    
    $('table tr').each((i, row) => {
      const label = normalizeText($(row).find('td').eq(0).text());
      const value = normalizeText($(row).find('td').eq(1).text());
      
      if (label.includes('clea') && (value.includes('oui') || value.includes('yes'))) {
        certifications.push('CLEA');
      }
      if ((label.includes('maprimerenov') || label.includes('eligib')) && (value.includes('oui') || value.includes('yes'))) {
        maprimeRenovEligible = true;
      }
    });
    
    // Extract technical data
    let cop: number | undefined;
    let powerMin: number | undefined;
    let powerMax: number | undefined;
    let noiseLevel: number | undefined;
    
    // Extract COP (Performance en mode de base)
    $('table tr').each((i, row) => {
      const label = normalizeText($(row).find('td').eq(0).text());
      const value = $(row).find('td').eq(1).text().trim().replace(',', '.');
      
      if (label.includes('performance en mode de base') || label.includes('cop')) {
        const copValue = parseFloat(value);
        if (!isNaN(copValue) && copValue > 0 && copValue < 10) {
          cop = copValue;
        }
      }
      
      // Noise level
      if (label.includes('niveau sonore') || label.includes('bruit') || label.includes('acoustique')) {
        const noiseText = value.match(/[\d]+/);
        if (noiseText) {
          noiseLevel = parseInt(noiseText[0]);
        }
      }
    });
    
    // Extract power range from ALL headers (not just mainTitle)
    const powerRangeMatch = allHeaders.match(/(\d+)\s*à\s*(\d+)\s*[kK][wW]/i);
    if (powerRangeMatch) {
      powerMin = parseFloat(powerRangeMatch[1]);
      powerMax = parseFloat(powerRangeMatch[2]);
    }
    
    // Extract temperature range from ALL headers
    let temperatureMax: number | undefined;
    const tempMatch = allHeaders.match(/(\d+)\s*[°\s]*[cC]/);
    if (tempMatch) {
      const temp = parseInt(tempMatch[1]);
      if (temp > 20 && temp < 100) { // Reasonable range for heating
        temperatureMax = temp;
      }
    }
    
    // Extract technical sheet URL - prioritize "Notice du produit"
    let technicalSheet: string | undefined;
    $('table tr').each((i, row) => {
      const label = normalizeText($(row).find('td').eq(0).text());
      const link = $(row).find('a').attr('href');
      
      if (label.includes('notice du produit') && link) {
        technicalSheet = link;
      } else if (!technicalSheet && label.includes('url') && label.includes('notice') && link) {
        technicalSheet = link;
      }
    });
    
    // Extract image URL
    let imageUrl: string | undefined;
    const logoImg = $('img').first();
    if (logoImg.length > 0) {
      const src = logoImg.attr('src');
      if (src && !src.includes('base64')) {
        imageUrl = src.startsWith('http') ? src : `${EDIBATEC_BASE_URL}${src}`;
      }
    }
    
    const product: EdibatecProduct = {
      code: edibatecCode,
      model,
      brand,
      type,
      description: fullDescription,
      cop,
      powerMin,
      powerMax,
      temperatureMax,
      certifications: certifications.length > 0 ? certifications : undefined,
      maprimeRenovEligible,
      noiseLevel,
      technicalSheet,
      imageUrl,
      rawData: {
        brand: brandText,
        categoryTitle,
        descriptionTitle,
        allHeaders,
        html: html.substring(0, 5000), // Store first 5k chars for debugging
        scrapedAt: new Date().toISOString(),
      },
    };
    
    return product;
  }

  /**
   * Scrape a single product by its Edibatec code
   */
  async scrapeProduct(edibatecCode: string, scrapingLogId: string): Promise<EdibatecProduct> {
    try {
      const html = await this.fetchProductPage(edibatecCode);
      const product = this.parseProductPage(html, edibatecCode);
      return product;
    } catch (error) {
      console.error(`Error scraping product ${edibatecCode}:`, error);
      throw error;
    }
  }

  /**
   * Scrape multiple products from a list of Edibatec codes
   */
  async scrapeProducts(
    edibatecCodes: string[],
    config?: ScraperConfig,
    triggeredBy: 'admin' | 'cron' = 'admin',
    triggeredByUser?: string
  ): Promise<string> {
    // Create scraping log session
    const [scrapingLog] = await db.insert(scrapingLogs).values({
      source: 'edibatec',
      targetCategory: 'heat_pumps', // TODO: Make this configurable
      config: config || {},
      triggeredBy,
      triggeredByUser,
    }).returning();

    const logId = scrapingLog.id;
    let processedCount = 0;
    let newCount = 0;
    let updatedCount = 0;
    let failedCount = 0;
    const errors: any[] = [];

    try {
      const maxItems = config?.maxItems || edibatecCodes.length;
      const codesToProcess = edibatecCodes.slice(0, maxItems);

      for (const code of codesToProcess) {
        try {
          // Check if already exists in pending (skip if so)
          if (config?.skipExisting) {
            const existingPending = await db.query.equipmentPending.findFirst({
              where: eq(equipmentPending.edibatecCode, code),
            });
            if (existingPending) {
              console.log(`Skipping existing pending equipment: ${code}`);
              continue;
            }
          }

          // Check if exists in main equipment table (for update detection)
          const existingEquipment = await db.query.equipment.findFirst({
            where: eq(equipment.edibatecCode, code),
          });

          // Scrape the product
          const product = await this.scrapeProduct(code, logId);
          
          // Insert into equipment_pending
          await db.insert(equipmentPending).values({
            scrapingLogId: logId,
            edibatecCode: product.code,
            edibatecRawData: product.rawData,
            model: product.model,
            brandName: product.brand,
            equipmentTypeName: product.type,
            etasEfficiency: product.etasEfficiency?.toString(),
            powerMin: product.powerMin?.toString(),
            powerMax: product.powerMax?.toString(),
            cop: product.cop?.toString(),
            seer: product.seer?.toString(),
            scop: product.scop?.toString(),
            installationType: product.installationType,
            fuelType: product.fuelType,
            temperatureMin: product.temperatureMin,
            temperatureMax: product.temperatureMax,
            certifications: product.certifications,
            maprimeRenovEligible: product.maprimeRenovEligible,
            dimensions: product.dimensions,
            weight: product.weight?.toString(),
            noiseLevel: product.noiseLevel,
            description: product.description,
            technicalSheet: product.technicalSheet,
            imageUrl: product.imageUrl,
            existingEquipmentId: existingEquipment?.id, // Link to existing equipment if update
          });

          if (existingEquipment) {
            updatedCount++;
            console.log(`Successfully scraped ${code} (UPDATE) (${processedCount}/${codesToProcess.length})`);
          } else {
            newCount++;
            console.log(`Successfully scraped ${code} (NEW) (${processedCount}/${codesToProcess.length})`);
          }
          processedCount++;
        } catch (error) {
          failedCount++;
          const errorMessage = error instanceof Error ? error.message : 'Unknown error';
          errors.push({ code, error: errorMessage });
          console.error(`Failed to scrape ${code}:`, errorMessage);
        }
      }

      // Update scraping log with results
      await db.update(scrapingLogs)
        .set({
          status: 'completed',
          completedAt: new Date(),
          totalProcessed: processedCount,
          newEquipment: newCount,
          updatedEquipment: updatedCount,
          failedEquipment: failedCount,
          errors: errors.length > 0 ? errors : null,
        })
        .where(eq(scrapingLogs.id, logId));

      return logId;
    } catch (error) {
      // Update log with failure status
      await db.update(scrapingLogs)
        .set({
          status: 'failed',
          completedAt: new Date(),
          totalProcessed: processedCount,
          newEquipment: newCount,
          updatedEquipment: updatedCount,
          failedEquipment: failedCount,
          errors: [...errors, { 
            code: 'SYSTEM_ERROR', 
            error: error instanceof Error ? error.message : 'Unknown error' 
          }],
        })
        .where(eq(scrapingLogs.id, logId));

      throw error;
    }
  }

  /**
   * Get list of heat pump codes from Edibatec search page
   * This will be implemented based on the actual structure of Edibatec's search/listing pages
   */
  async getHeatPumpCodes(maxItems?: number): Promise<string[]> {
    // TODO: Implement in next task after analyzing Edibatec search pages
    // For now, return a test list
    return [
      'SYSTHER_TEST_001',
      'SYSTHER_TEST_002',
    ];
  }
}

export const edibatecScraper = new EdibatecScraper();
