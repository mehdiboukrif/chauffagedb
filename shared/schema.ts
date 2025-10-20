import { sql } from "drizzle-orm";
import { pgTable, text, varchar, decimal, integer, boolean, timestamp, jsonb, pgEnum, index } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Enums for scraping system
export const pendingStatusEnum = pgEnum("pending_status", ["pending", "approved", "rejected"]);
export const scrapingStatusEnum = pgEnum("scraping_status", ["running", "completed", "failed"]);
export const scrapingSourceEnum = pgEnum("scraping_source", ["edibatec", "flamme_verte", "eurovent", "manual"]);

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
  role: text("role").notNull().default("user"), // "user" or "professional"
  createdAt: timestamp("created_at").defaultNow(),
});

export const equipmentTypes = pgTable("equipment_types", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(), // "Chaudière gaz", "PAC air/eau", etc.
  category: text("category").notNull(), // "boiler", "heat_pump", etc.
  color: text("color").notNull().default("#3B82F6"), // UI color for badges
});

export const brands = pgTable("brands", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull().unique(),
  website: text("website"),
  logo: text("logo"), // URL to logo
});

export const equipment = pgTable("equipment", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  model: text("model").notNull(),
  brandId: varchar("brand_id").notNull().references(() => brands.id),
  equipmentTypeId: varchar("equipment_type_id").notNull().references(() => equipmentTypes.id),
  
  // Edibatec integration
  edibatecCode: text("edibatec_code").unique(), // Code unique Edibatec (ex: SYSTHERDIM01008)
  edibatecLastChecked: timestamp("edibatec_last_checked"), // Dernière vérification des données
  edibatecRawData: jsonb("edibatec_raw_data"), // Données brutes JSON d'Edibatec
  
  // Technical specifications
  etasEfficiency: decimal("etas_efficiency", { precision: 4, scale: 1 }), // ETAS percentage
  powerMin: decimal("power_min", { precision: 6, scale: 2 }), // kW
  powerMax: decimal("power_max", { precision: 6, scale: 2 }), // kW
  cop: decimal("cop", { precision: 3, scale: 1 }), // Coefficient of Performance
  seer: decimal("seer", { precision: 3, scale: 1 }), // Seasonal Energy Efficiency Ratio
  scop: decimal("scop", { precision: 3, scale: 1 }), // Seasonal Coefficient of Performance
  
  // Pricing
  priceMin: decimal("price_min", { precision: 10, scale: 2 }), // EUR
  priceMax: decimal("price_max", { precision: 10, scale: 2 }), // EUR
  averagePrice: decimal("average_price", { precision: 10, scale: 2 }), // EUR - calculated from user reports
  
  // Installation and compatibility
  installationType: text("installation_type"), // "wall-mounted", "floor-standing", etc.
  fuelType: text("fuel_type"), // "gas", "pellets", "electricity", etc.
  temperatureMin: integer("temperature_min"), // Operating temperature range in Celsius
  temperatureMax: integer("temperature_max"),
  
  // Certifications and eligibility
  certifications: jsonb("certifications").$type<string[]>().default([]), // ["CE", "NF", "Flamme Verte"]
  maprimeRenovEligible: boolean("maprime_renov_eligible").default(false),
  flammeverteStars: integer("flammeverte_stars"), // 1-7 stars
  
  // Additional specifications
  dimensions: jsonb("dimensions").$type<{width?: number, height?: number, depth?: number}>(),
  weight: decimal("weight", { precision: 6, scale: 2 }), // kg
  noiseLevel: integer("noise_level"), // dB
  
  // Metadata
  description: text("description"),
  technicalSheet: text("technical_sheet"), // URL to PDF
  imageUrl: text("image_url"),
  lastUpdated: timestamp("last_updated").defaultNow(),
  isActive: boolean("is_active").default(true),
});

export const userFavorites = pgTable("user_favorites", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id),
  equipmentId: varchar("equipment_id").notNull().references(() => equipment.id),
  createdAt: timestamp("created_at").defaultNow(),
});

export const comparisons = pgTable("comparisons", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id),
  name: text("name").notNull(),
  equipmentIds: jsonb("equipment_ids").$type<string[]>().notNull(),
  isPublic: boolean("is_public").default(false),
  createdAt: timestamp("created_at").defaultNow(),
});

// Collaborative pricing system
export const priceReports = pgTable("price_reports", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  equipmentId: varchar("equipment_id").notNull().references(() => equipment.id),
  userId: varchar("user_id").references(() => users.id), // Optional: anonymous reports allowed
  price: decimal("price", { precision: 10, scale: 2 }).notNull(), // EUR
  source: text("source"), // "installer", "online_store", "manufacturer", "other"
  location: text("location"), // City or region where price was observed
  notes: text("notes"), // Optional context about the price
  includesInstallation: boolean("includes_installation").default(false),
  reportedAt: timestamp("reported_at").defaultNow(),
  isVerified: boolean("is_verified").default(false), // Admin can verify legitimate reports
}, (table) => ({
  equipmentIdIdx: index("price_reports_equipment_id_idx").on(table.equipmentId),
  reportedAtIdx: index("price_reports_reported_at_idx").on(table.reportedAt.desc()),
}));

// Scraping system tables
export const scrapingLogs = pgTable("scraping_logs", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  startedAt: timestamp("started_at").defaultNow(),
  completedAt: timestamp("completed_at"),
  status: scrapingStatusEnum("status").notNull().default("running"),
  source: scrapingSourceEnum("source").notNull(),
  targetCategory: text("target_category"), // "PAC air/eau", "Chaudière gaz", etc.
  
  // Statistics
  totalProcessed: integer("total_processed").default(0),
  newEquipment: integer("new_equipment").default(0),
  updatedEquipment: integer("updated_equipment").default(0),
  failedEquipment: integer("failed_equipment").default(0),
  
  // Error tracking
  errors: jsonb("errors").$type<Array<{code: string, message: string, timestamp: string}>>().default([]),
  
  // Configuration
  config: jsonb("config").$type<{maxItems?: number, skipExisting?: boolean}>(),
  
  // Admin
  triggeredBy: text("triggered_by"), // "admin" or "cron"
  triggeredByUser: text("triggered_by_user"), // Admin username if manual
}, (table) => ({
  startedAtSourceIdx: index("scraping_logs_started_at_source_idx").on(table.startedAt.desc(), table.source),
}));

export const equipmentPending = pgTable("equipment_pending", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  scrapingLogId: varchar("scraping_log_id").notNull().references(() => scrapingLogs.id), // Lien obligatoire vers la session de scraping
  edibatecCode: text("edibatec_code").notNull().unique(),
  edibatecRawData: jsonb("edibatec_raw_data").notNull(), // Données brutes JSON d'Edibatec
  
  // Parsed data (same structure as equipment table)
  model: text("model").notNull(),
  brandName: text("brand_name").notNull(), // Nom de la marque (sera mappé à brands.id lors de l'approbation)
  equipmentTypeName: text("equipment_type_name").notNull(), // Nom du type (sera mappé à equipmentTypes.id)
  
  // Technical specifications
  etasEfficiency: decimal("etas_efficiency", { precision: 4, scale: 1 }),
  powerMin: decimal("power_min", { precision: 6, scale: 2 }),
  powerMax: decimal("power_max", { precision: 6, scale: 2 }),
  cop: decimal("cop", { precision: 3, scale: 1 }),
  seer: decimal("seer", { precision: 3, scale: 1 }),
  scop: decimal("scop", { precision: 3, scale: 1 }),
  
  installationType: text("installation_type"),
  fuelType: text("fuel_type"),
  temperatureMin: integer("temperature_min"),
  temperatureMax: integer("temperature_max"),
  
  certifications: jsonb("certifications").$type<string[]>().default([]),
  maprimeRenovEligible: boolean("maprime_renov_eligible").default(false),
  flammeverteStars: integer("flammeverte_stars"),
  
  dimensions: jsonb("dimensions").$type<{width?: number, height?: number, depth?: number}>(),
  weight: decimal("weight", { precision: 6, scale: 2 }),
  noiseLevel: integer("noise_level"),
  
  description: text("description"),
  technicalSheet: text("technical_sheet"),
  imageUrl: text("image_url"),
  
  // Status
  status: pendingStatusEnum("status").notNull().default("pending"),
  reviewNotes: text("review_notes"), // Notes de l'admin lors de la revue
  existingEquipmentId: varchar("existing_equipment_id").references(() => equipment.id), // Si c'est une mise à jour d'un équipement existant
  
  // Metadata
  scrapedAt: timestamp("scraped_at").defaultNow(),
  reviewedAt: timestamp("reviewed_at"),
  reviewedBy: text("reviewed_by"), // Admin username
}, (table) => ({
  statusScrapedAtIdx: index("equipment_pending_status_scraped_at_idx").on(table.status, table.scrapedAt.desc()),
}));


// Insert schemas
export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true,
  role: true,
});

export const insertEquipmentTypeSchema = createInsertSchema(equipmentTypes).pick({
  name: true,
  category: true,
  color: true,
});

export const insertBrandSchema = createInsertSchema(brands).pick({
  name: true,
  website: true,
  logo: true,
});

export const insertEquipmentSchema = createInsertSchema(equipment).omit({
  id: true,
  lastUpdated: true,
});

export const insertUserFavoriteSchema = createInsertSchema(userFavorites).pick({
  userId: true,
  equipmentId: true,
});

export const insertComparisonSchema = createInsertSchema(comparisons).pick({
  userId: true,
  name: true,
  equipmentIds: true,
  isPublic: true,
});

export const insertPriceReportSchema = createInsertSchema(priceReports).omit({
  id: true,
  equipmentId: true, // Set from URL params
  reportedAt: true,
  isVerified: true,
});

export const insertEquipmentPendingSchema = createInsertSchema(equipmentPending).omit({
  id: true,
  scrapedAt: true,
  reviewedAt: true,
  reviewedBy: true,
  status: true, // Status toujours "pending" à la création
});

export const insertScrapingLogSchema = createInsertSchema(scrapingLogs).omit({
  id: true,
  startedAt: true,
  completedAt: true,
  status: true, // Status toujours "running" à la création
  totalProcessed: true,
  newEquipment: true,
  updatedEquipment: true,
  failedEquipment: true,
});

// Types
export type User = typeof users.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;

export type EquipmentType = typeof equipmentTypes.$inferSelect;
export type InsertEquipmentType = z.infer<typeof insertEquipmentTypeSchema>;

export type Brand = typeof brands.$inferSelect;
export type InsertBrand = z.infer<typeof insertBrandSchema>;

export type Equipment = typeof equipment.$inferSelect;
export type InsertEquipment = z.infer<typeof insertEquipmentSchema>;

export type UserFavorite = typeof userFavorites.$inferSelect;
export type InsertUserFavorite = z.infer<typeof insertUserFavoriteSchema>;

export type Comparison = typeof comparisons.$inferSelect;
export type InsertComparison = z.infer<typeof insertComparisonSchema>;

export type PriceReport = typeof priceReports.$inferSelect;
export type InsertPriceReport = z.infer<typeof insertPriceReportSchema>;

export type EquipmentPending = typeof equipmentPending.$inferSelect;
export type InsertEquipmentPending = z.infer<typeof insertEquipmentPendingSchema>;

export type ScrapingLog = typeof scrapingLogs.$inferSelect;
export type InsertScrapingLog = z.infer<typeof insertScrapingLogSchema>;

// Extended types with relations
export type EquipmentWithRelations = Equipment & {
  brand: Brand;
  equipmentType: EquipmentType;
  isFavorite?: boolean;
};

export type EquipmentPendingWithChanges = EquipmentPending & {
  changes?: {
    field: string;
    oldValue: string | number | null;
    newValue: string | number | null;
  }[];
};
