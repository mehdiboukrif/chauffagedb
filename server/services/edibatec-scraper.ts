import * as cheerio from 'cheerio';
import { db } from '../db';
import { scrapingLogs, equipmentPending } from '../../shared/schema';
import { eq } from 'drizzle-orm';

const EDIBATEC_BASE_URL = 'https://www.edibatec.com';
const DEFAULT_RATE_LIMIT_MS = 2000; // 2 seconds between requests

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
    
    const url = `${EDIBATEC_BASE_URL}/fiche_produit.php?codeEdi=${edibatecCode}`;
    
    try {
      const response = await fetch(url, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (compatible; ChauffageDB/1.0; +https://chauffagedb.fr)',
        },
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      return await response.text();
    } catch (error) {
      throw new Error(`Failed to fetch ${url}: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Parse a product page and extract data
   */
  private parseProductPage(html: string, edibatecCode: string): EdibatecProduct {
    const $ = cheerio.load(html);
    
    // This is a placeholder parser - will be implemented in next task
    // For now, extract basic information
    const product: EdibatecProduct = {
      code: edibatecCode,
      model: $('h1').first().text().trim() || 'Unknown Model',
      brand: 'Unknown Brand', // Will be extracted from HTML
      type: 'Unknown Type', // Will be extracted from HTML
      rawData: {
        html: html.substring(0, 10000), // Store first 10k chars for debugging
        scrapedAt: new Date().toISOString(),
      },
    };

    // TODO: Implement detailed HTML parsing in next task
    // This includes:
    // - Technical specifications table
    // - Certifications
    // - Images
    // - Technical sheets (PDF links)
    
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
          // Check if already exists in pending or main database
          if (config?.skipExisting) {
            const existing = await db.query.equipmentPending.findFirst({
              where: eq(equipmentPending.edibatecCode, code),
            });
            if (existing) {
              console.log(`Skipping existing pending equipment: ${code}`);
              continue;
            }
          }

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
          });

          newCount++;
          processedCount++;
          console.log(`Successfully scraped ${code} (${processedCount}/${codesToProcess.length})`);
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
