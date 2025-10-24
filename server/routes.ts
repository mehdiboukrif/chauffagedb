import type { Express } from "express";
import { createServer, type Server } from "http";
import { z } from "zod";
import { storage } from "./storage";
import { insertEquipmentSchema, insertBrandSchema, insertEquipmentTypeSchema } from "@shared/schema";
import { authenticateAdmin, generateAdminToken, revokeAdminToken, type AdminRequest } from "./middleware/auth-admin";
import { googleSheetsService } from "./services/google-sheets";
import { db } from "./db";
import { scrapingLogs, equipmentPending } from "@shared/schema";
import { desc, eq } from "drizzle-orm";
import multer from "multer";
import * as XLSX from "xlsx";

const equipmentFiltersSchema = z.object({
  search: z.string().optional(),
  brandIds: z.preprocess(
    (val) => val === undefined ? undefined : Array.isArray(val) ? val : [val],
    z.array(z.string()).optional()
  ),
  equipmentTypeIds: z.preprocess(
    (val) => val === undefined ? undefined : Array.isArray(val) ? val : [val],
    z.array(z.string()).optional()
  ),
  etasMin: z.coerce.number().optional(),
  etasMax: z.coerce.number().optional(),
  powerMin: z.coerce.number().optional(),
  powerMax: z.coerce.number().optional(),
  priceMin: z.coerce.number().optional(),
  priceMax: z.coerce.number().optional(),
  maprimeRenovEligible: z.coerce.boolean().optional(),
  certifications: z.preprocess(
    (val) => val === undefined ? undefined : Array.isArray(val) ? val : [val],
    z.array(z.string()).optional()
  ),
  sortBy: z.enum(['etas', 'price', 'power', 'brand', 'model']).optional(),
  sortOrder: z.enum(['asc', 'desc']).optional(),
  limit: z.coerce.number().optional(),
  offset: z.coerce.number().optional(),
});

export async function registerRoutes(app: Express): Promise<Server> {
  // Equipment routes
  app.get("/api/equipment", async (req, res) => {
    try {
      const filters = equipmentFiltersSchema.parse(req.query);
      const userId = req.query.userId as string | undefined;
      const equipment = await storage.getEquipment(filters, userId);
      res.json(equipment);
    } catch (error) {
      res.status(400).json({ 
        message: error instanceof Error ? error.message : "Invalid request parameters" 
      });
    }
  });

  // Equipment counts route (must be before :id route)
  app.get("/api/equipment/counts", async (req, res) => {
    try {
      const counts = await storage.getEquipmentCountsByType();
      res.json(counts);
    } catch (error) {
      res.status(500).json({ 
        message: error instanceof Error ? error.message : "Failed to fetch equipment counts" 
      });
    }
  });

  app.get("/api/equipment/:id", async (req, res) => {
    try {
      const userId = req.query.userId as string | undefined;
      const equipment = await storage.getEquipmentById(req.params.id, userId);
      
      if (!equipment) {
        return res.status(404).json({ message: "Equipment not found" });
      }
      
      res.json(equipment);
    } catch (error) {
      res.status(500).json({ 
        message: error instanceof Error ? error.message : "Failed to fetch equipment" 
      });
    }
  });

  app.post("/api/equipment", async (req, res) => {
    try {
      const equipmentData = insertEquipmentSchema.parse(req.body);
      const equipment = await storage.createEquipment(equipmentData);
      res.status(201).json(equipment);
    } catch (error) {
      res.status(400).json({ 
        message: error instanceof Error ? error.message : "Invalid equipment data" 
      });
    }
  });

  // Price reports routes
  app.get("/api/equipment/:id/price-reports", async (req, res) => {
    try {
      const reports = await storage.getPriceReports(req.params.id);
      res.json(reports);
    } catch (error) {
      res.status(500).json({ 
        message: error instanceof Error ? error.message : "Failed to fetch price reports" 
      });
    }
  });

  app.post("/api/equipment/:id/price-reports", async (req, res) => {
    try {
      const { insertPriceReportSchema } = await import("@shared/schema");
      const parsed = insertPriceReportSchema.parse(req.body);
      // Set equipmentId from path params after parsing to prevent override
      const reportData = {
        ...parsed,
        equipmentId: req.params.id,
      };
      const report = await storage.createPriceReport(reportData);
      res.status(201).json(report);
    } catch (error) {
      res.status(400).json({ 
        message: error instanceof Error ? error.message : "Failed to create price report" 
      });
    }
  });

  // Brands routes
  app.get("/api/brands", async (req, res) => {
    try {
      const brands = await storage.getBrands();
      res.json(brands);
    } catch (error) {
      res.status(500).json({ 
        message: error instanceof Error ? error.message : "Failed to fetch brands" 
      });
    }
  });

  app.post("/api/brands", async (req, res) => {
    try {
      const brandData = insertBrandSchema.parse(req.body);
      const brand = await storage.createBrand(brandData);
      res.status(201).json(brand);
    } catch (error) {
      res.status(400).json({ 
        message: error instanceof Error ? error.message : "Invalid brand data" 
      });
    }
  });

  // Equipment types routes
  app.get("/api/equipment-types", async (req, res) => {
    try {
      const equipmentTypes = await storage.getEquipmentTypes();
      res.json(equipmentTypes);
    } catch (error) {
      res.status(500).json({ 
        message: error instanceof Error ? error.message : "Failed to fetch equipment types" 
      });
    }
  });


  app.post("/api/equipment-types", async (req, res) => {
    try {
      const equipmentTypeData = insertEquipmentTypeSchema.parse(req.body);
      const equipmentType = await storage.createEquipmentType(equipmentTypeData);
      res.status(201).json(equipmentType);
    } catch (error) {
      res.status(400).json({ 
        message: error instanceof Error ? error.message : "Invalid equipment type data" 
      });
    }
  });

  // Admin routes
  app.post("/api/admin/login", async (req, res) => {
    try {
      const { password } = req.body;
      const token = generateAdminToken(password);
      
      if (token) {
        res.json({ token });
      } else {
        res.status(401).json({ message: "Mot de passe incorrect" });
      }
    } catch (error) {
      res.status(500).json({ 
        message: error instanceof Error ? error.message : "Erreur de connexion" 
      });
    }
  });

  app.post("/api/admin/logout", authenticateAdmin, async (req: AdminRequest, res) => {
    try {
      const authHeader = req.headers.authorization;
      if (authHeader && authHeader.startsWith('Bearer ')) {
        const token = authHeader.substring(7);
        revokeAdminToken(token);
      }
      res.json({ message: "Déconnexion réussie" });
    } catch (error) {
      res.status(500).json({ 
        message: error instanceof Error ? error.message : "Erreur de déconnexion" 
      });
    }
  });

  app.post("/api/admin/import", authenticateAdmin, async (req: AdminRequest, res) => {
    try {
      const { spreadsheetId, sheetName, replaceAll } = req.body;
      
      console.log('Import request received:', { spreadsheetId, sheetName, replaceAll });
      
      if (!spreadsheetId) {
        return res.status(400).json({ message: "ID de feuille requis" });
      }

      // If replaceAll is true, clear all existing data
      if (replaceAll) {
        await storage.clearAllData();
      }

      // Perform the import
      console.log('Starting import from Google Sheets...');
      const result = await googleSheetsService.importEquipment(
        spreadsheetId,
        sheetName || "Sheet1"
      );
      
      console.log('Import result:', result);
      res.json(result);
    } catch (error) {
      console.error('Import error:', error);
      res.status(500).json({ 
        message: error instanceof Error ? error.message : "Erreur d'import" 
      });
    }
  });

  // Configure multer for file uploads (store in memory)
  const upload = multer({ 
    storage: multer.memoryStorage(),
    limits: {
      fileSize: 10 * 1024 * 1024, // 10MB limit
    },
    fileFilter: (req, file, cb) => {
      // Accept CSV and Excel files
      const allowedMimes = [
        'text/csv',
        'application/vnd.ms-excel',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'application/octet-stream' // Some browsers send this for CSV
      ];
      if (allowedMimes.includes(file.mimetype) || file.originalname.match(/\.(csv|xlsx|xls)$/i)) {
        cb(null, true);
      } else {
        cb(new Error('Seuls les fichiers CSV et Excel sont acceptés'));
      }
    }
  });

  // Import from CSV/Excel file upload (admin only)
  app.post("/api/admin/import-file", authenticateAdmin, upload.single('file'), async (req: AdminRequest, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ 
          success: false,
          message: "Aucun fichier fourni",
          imported: 0,
          errors: ['No file uploaded']
        });
      }

      const replaceAll = req.body.replaceAll === 'true' || req.body.replaceAll === true;

      console.log('File import request received:', { 
        filename: req.file.originalname, 
        size: req.file.size,
        mimetype: req.file.mimetype,
        replaceAll 
      });

      // Parse the file with xlsx
      const workbook = XLSX.read(req.file.buffer, { type: 'buffer' });
      
      // Get the first sheet
      const sheetName = workbook.SheetNames[0];
      if (!sheetName) {
        return res.status(400).json({ 
          success: false,
          message: "Le fichier ne contient aucune feuille",
          imported: 0,
          errors: ['No sheets found in file']
        });
      }

      const worksheet = workbook.Sheets[sheetName];
      
      // Convert to JSON with headers
      const data = XLSX.utils.sheet_to_json(worksheet, { header: 1 }) as any[][];
      
      if (data.length < 2) {
        return res.status(400).json({ 
          success: false,
          message: "Le fichier doit contenir au moins une ligne d'en-têtes et une ligne de données",
          imported: 0,
          errors: ['Insufficient data']
        });
      }

      // Extract headers and data rows
      const headers = data[0].map((h: any) => h?.toString() || '');
      const dataRows = data.slice(1);

      console.log('Parsed file data:', { 
        headers, 
        rowCount: dataRows.length 
      });

      // Import using the googleSheetsService method
      const result = await googleSheetsService.importFromData(headers, dataRows, replaceAll);
      
      console.log('Import result:', result);
      res.json(result);
    } catch (error) {
      console.error('File import error:', error);
      res.status(500).json({ 
        success: false,
        message: error instanceof Error ? error.message : "Erreur d'import du fichier",
        imported: 0,
        errors: [error instanceof Error ? error.message : 'Unknown error']
      });
    }
  });

  // Favorites routes
  app.get("/api/favorites/:userId", async (req, res) => {
    try {
      const favorites = await storage.getUserFavorites(req.params.userId);
      res.json(favorites);
    } catch (error) {
      res.status(500).json({ 
        message: error instanceof Error ? error.message : "Failed to fetch favorites" 
      });
    }
  });

  app.post("/api/favorites", async (req, res) => {
    try {
      const { userId, equipmentId } = req.body;
      
      if (!userId || !equipmentId) {
        return res.status(400).json({ message: "userId and equipmentId are required" });
      }
      
      const favorite = await storage.addFavorite(userId, equipmentId);
      res.status(201).json(favorite);
    } catch (error) {
      res.status(400).json({ 
        message: error instanceof Error ? error.message : "Failed to add favorite" 
      });
    }
  });

  app.delete("/api/favorites", async (req, res) => {
    try {
      const { userId, equipmentId } = req.body;
      
      if (!userId || !equipmentId) {
        return res.status(400).json({ message: "userId and equipmentId are required" });
      }
      
      await storage.removeFavorite(userId, equipmentId);
      res.status(204).send();
    } catch (error) {
      res.status(400).json({ 
        message: error instanceof Error ? error.message : "Failed to remove favorite" 
      });
    }
  });

  // Comparisons routes
  app.get("/api/comparisons/:userId", async (req, res) => {
    try {
      const comparisons = await storage.getUserComparisons(req.params.userId);
      res.json(comparisons);
    } catch (error) {
      res.status(500).json({ 
        message: error instanceof Error ? error.message : "Failed to fetch comparisons" 
      });
    }
  });

  app.post("/api/comparisons", async (req, res) => {
    try {
      const comparisonData = req.body;
      const comparison = await storage.createComparison(comparisonData);
      res.status(201).json(comparison);
    } catch (error) {
      res.status(400).json({ 
        message: error instanceof Error ? error.message : "Failed to create comparison" 
      });
    }
  });

  // Google Sheets import route
  app.post("/api/import/google-sheets", async (req, res) => {
    try {
      const { spreadsheetId, sheetName } = req.body;
      
      if (!spreadsheetId || !sheetName) {
        return res.status(400).json({ message: "spreadsheetId and sheetName are required" });
      }
      
      // Import logic would be implemented here using Google Sheets API
      // For now, return a success message
      res.json({ 
        message: "Import functionality ready - Google Sheets API integration required",
        spreadsheetId,
        sheetName 
      });
    } catch (error) {
      res.status(500).json({ 
        message: error instanceof Error ? error.message : "Import failed" 
      });
    }
  });

  // Get scraping logs (admin only)
  app.get("/api/admin/scraping/logs", authenticateAdmin, async (req, res) => {
    try {
      const schema = z.object({
        limit: z.coerce.number().optional().default(50),
        offset: z.coerce.number().optional().default(0),
      });

      const { limit, offset } = schema.parse(req.query);

      const logs = await db.query.scrapingLogs.findMany({
        orderBy: [desc(scrapingLogs.startedAt)],
        limit,
        offset,
      });

      res.json(logs);
    } catch (error) {
      res.status(500).json({ 
        message: error instanceof Error ? error.message : "Failed to fetch scraping logs" 
      });
    }
  });

  // Get single scraping log with equipment (admin only)
  app.get("/api/admin/scraping/logs/:id", authenticateAdmin, async (req, res) => {
    try {
      const log = await db.query.scrapingLogs.findFirst({
        where: eq(scrapingLogs.id, req.params.id),
      });

      if (!log) {
        return res.status(404).json({ message: "Scraping log not found" });
      }

      // Get equipment associated with this log
      const equipment = await db.query.equipmentPending.findMany({
        where: eq(equipmentPending.scrapingLogId, req.params.id),
        orderBy: [desc(equipmentPending.scrapedAt)],
      });

      res.json({ log, equipment });
    } catch (error) {
      res.status(500).json({ 
        message: error instanceof Error ? error.message : "Failed to fetch scraping log" 
      });
    }
  });

  // Get pending equipment (admin only)
  app.get("/api/admin/equipment-pending", authenticateAdmin, async (req, res) => {
    try {
      const schema = z.object({
        status: z.enum(['pending', 'approved', 'rejected']).optional(),
        limit: z.coerce.number().optional().default(50),
        offset: z.coerce.number().optional().default(0),
      });

      const { status, limit, offset } = schema.parse(req.query);

      const pendingEquipment = await db.query.equipmentPending.findMany({
        where: status ? eq(equipmentPending.status, status) : undefined,
        orderBy: [desc(equipmentPending.scrapedAt)],
        limit,
        offset,
      });

      res.json(pendingEquipment);
    } catch (error) {
      res.status(500).json({ 
        message: error instanceof Error ? error.message : "Failed to fetch pending equipment" 
      });
    }
  });

  // Approve pending equipment (admin only)
  app.post("/api/admin/equipment-pending/:id/approve", authenticateAdmin, async (req: AdminRequest, res) => {
    try {
      const result = await storage.approvePendingEquipment(req.params.id);
      res.json(result);
    } catch (error) {
      res.status(500).json({ 
        message: error instanceof Error ? error.message : "Failed to approve equipment" 
      });
    }
  });

  // Reject pending equipment (admin only)
  app.post("/api/admin/equipment-pending/:id/reject", authenticateAdmin, async (req: AdminRequest, res) => {
    try {
      const schema = z.object({
        rejectionReason: z.string().optional(),
      });
      const { rejectionReason } = schema.parse(req.body);

      const result = await storage.rejectPendingEquipment(req.params.id, rejectionReason);
      res.json(result);
    } catch (error) {
      res.status(500).json({ 
        message: error instanceof Error ? error.message : "Failed to reject equipment" 
      });
    }
  });

  // Scrape Edibatec equipment (admin only)
  app.post("/api/admin/scrape-edibatec", authenticateAdmin, async (req: AdminRequest, res) => {
    try {
      const schema = z.object({
        codes: z.array(z.string()).min(1, "At least one code is required"),
        maxItems: z.number().optional(),
        skipExisting: z.boolean().optional().default(true),
      });
      const { codes, maxItems, skipExisting } = schema.parse(req.body);

      const { edibatecScraper } = await import('./services/edibatec-scraper');
      
      const logId = await edibatecScraper.scrapeProducts(
        codes,
        { maxItems, skipExisting },
        'admin',
        'admin'
      );

      res.json({ 
        success: true, 
        message: "Scraping initiated successfully",
        scrapingLogId: logId
      });
    } catch (error) {
      res.status(500).json({ 
        message: error instanceof Error ? error.message : "Failed to start scraping" 
      });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
