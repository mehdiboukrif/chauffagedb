import { sql } from "drizzle-orm";
import { pgTable, text, varchar, decimal, integer, boolean, timestamp, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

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

// Extended types with relations
export type EquipmentWithRelations = Equipment & {
  brand: Brand;
  equipmentType: EquipmentType;
  isFavorite?: boolean;
};
