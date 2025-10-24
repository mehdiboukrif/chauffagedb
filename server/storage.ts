import { 
  equipment, 
  brands, 
  equipmentTypes, 
  userFavorites,
  comparisons,
  users,
  equipmentPending,
  scrapingLogs,
  priceReports,
  type Equipment, 
  type InsertEquipment,
  type Brand,
  type InsertBrand,
  type EquipmentType,
  type InsertEquipmentType,
  type User,
  type InsertUser,
  type UserFavorite,
  type InsertUserFavorite,
  type Comparison,
  type InsertComparison,
  type EquipmentWithRelations,
  type EquipmentPending,
  type PriceReport,
  type InsertPriceReport
} from "@shared/schema";
import { db } from "./db";
import { eq, and, ilike, gte, lte, inArray, desc, asc, sql } from "drizzle-orm";

export interface IStorage {
  // Users
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;

  // Equipment
  getEquipment(filters: EquipmentFilters, userId?: string): Promise<EquipmentWithRelations[]>;
  getEquipmentById(id: string, userId?: string): Promise<EquipmentWithRelations | undefined>;
  createEquipment(equipment: InsertEquipment): Promise<Equipment>;
  updateEquipment(id: string, equipment: Partial<InsertEquipment>): Promise<Equipment>;
  deleteEquipment(id: string): Promise<void>;

  // Brands
  getBrands(): Promise<Brand[]>;
  createBrand(brand: InsertBrand): Promise<Brand>;

  // Equipment Types
  getEquipmentTypes(): Promise<EquipmentType[]>;
  createEquipmentType(equipmentType: InsertEquipmentType): Promise<EquipmentType>;
  getEquipmentCountsByType(): Promise<Record<string, number>>;
  
  // Admin operations
  clearAllData(): Promise<void>;

  // Favorites
  getUserFavorites(userId: string): Promise<EquipmentWithRelations[]>;
  addFavorite(userId: string, equipmentId: string): Promise<UserFavorite>;
  removeFavorite(userId: string, equipmentId: string): Promise<void>;

  // Comparisons
  getUserComparisons(userId: string): Promise<Comparison[]>;
  getComparisonById(id: string): Promise<Comparison | undefined>;
  createComparison(comparison: InsertComparison): Promise<Comparison>;
  deleteComparison(id: string): Promise<void>;

  // Pending equipment approval
  approvePendingEquipment(id: string): Promise<{ success: boolean; equipmentId?: string; message: string }>;
  rejectPendingEquipment(id: string, rejectionReason?: string): Promise<{ success: boolean; message: string }>;

  // Price reports
  getPriceReports(equipmentId: string): Promise<PriceReport[]>;
  createPriceReport(priceReport: InsertPriceReport): Promise<PriceReport>;
}

export interface EquipmentFilters {
  search?: string;
  brandIds?: string[];
  equipmentTypeIds?: string[];
  etasMin?: number;
  etasMax?: number;
  powerMin?: number;
  powerMax?: number;
  priceMin?: number;
  priceMax?: number;
  maprimeRenovEligible?: boolean;
  certifications?: string[];
  sortBy?: 'etas' | 'price' | 'power' | 'brand' | 'model';
  sortOrder?: 'asc' | 'desc';
  limit?: number;
  offset?: number;
}

export class DatabaseStorage implements IStorage {
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user || undefined;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user || undefined;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(insertUser)
      .returning();
    return user;
  }

  async getEquipment(filters: EquipmentFilters, userId?: string): Promise<EquipmentWithRelations[]> {
    // Build conditions array first
    const conditions = [eq(equipment.isActive, true)];

    if (filters.search) {
      conditions.push(
        sql`(${ilike(equipment.model, `%${filters.search}%`)} OR ${ilike(brands.name, `%${filters.search}%`)})`
      );
    }

    if (filters.brandIds?.length) {
      conditions.push(inArray(equipment.brandId, filters.brandIds));
    }

    if (filters.equipmentTypeIds?.length) {
      conditions.push(inArray(equipment.equipmentTypeId, filters.equipmentTypeIds));
    }

    if (filters.etasMin !== undefined) {
      conditions.push(gte(equipment.etasEfficiency, filters.etasMin.toString()));
    }

    if (filters.etasMax !== undefined) {
      conditions.push(lte(equipment.etasEfficiency, filters.etasMax.toString()));
    }

    if (filters.powerMin !== undefined) {
      conditions.push(gte(equipment.powerMin, filters.powerMin.toString()));
    }

    if (filters.powerMax !== undefined) {
      conditions.push(lte(equipment.powerMax, filters.powerMax.toString()));
    }

    if (filters.priceMin !== undefined) {
      conditions.push(gte(equipment.priceMin, filters.priceMin.toString()));
    }

    if (filters.priceMax !== undefined) {
      conditions.push(lte(equipment.priceMax, filters.priceMax.toString()));
    }

    if (filters.maprimeRenovEligible !== undefined) {
      conditions.push(eq(equipment.maprimeRenovEligible, filters.maprimeRenovEligible));
    }

    // Build the complete query
    let query = db
      .select({
        equipment: equipment,
        brand: brands,
        equipmentType: equipmentTypes,
        isFavorite: userId ? 
          sql<boolean>`EXISTS(SELECT 1 FROM ${userFavorites} WHERE ${userFavorites.userId} = ${userId} AND ${userFavorites.equipmentId} = ${equipment.id})` : 
          sql<boolean>`false`
      })
      .from(equipment)
      .leftJoin(brands, eq(equipment.brandId, brands.id))
      .leftJoin(equipmentTypes, eq(equipment.equipmentTypeId, equipmentTypes.id))
      .where(and(...conditions));

    // Apply sorting
    if (filters.sortBy) {
      const order = filters.sortOrder === 'desc' ? desc : asc;
      switch (filters.sortBy) {
        case 'etas':
          query = query.orderBy(order(equipment.etasEfficiency));
          break;
        case 'price':
          query = query.orderBy(order(equipment.priceMin));
          break;
        case 'power':
          query = query.orderBy(order(equipment.powerMin));
          break;
        case 'brand':
          query = query.orderBy(order(brands.name));
          break;
        case 'model':
          query = query.orderBy(order(equipment.model));
          break;
      }
    } else {
      query = query.orderBy(desc(equipment.etasEfficiency));
    }

    // Apply pagination
    if (filters.limit) {
      query = query.limit(filters.limit);
    }
    if (filters.offset) {
      query = query.offset(filters.offset);
    }

    const results = await query;
    
    return results.map(row => ({
      ...row.equipment,
      brand: row.brand!,
      equipmentType: row.equipmentType!,
      isFavorite: row.isFavorite
    }));
  }

  async getEquipmentById(id: string, userId?: string): Promise<EquipmentWithRelations | undefined> {
    const results = await db
      .select({
        equipment: equipment,
        brand: brands,
        equipmentType: equipmentTypes,
        isFavorite: userId ? 
          sql<boolean>`EXISTS(SELECT 1 FROM ${userFavorites} WHERE ${userFavorites.userId} = ${userId} AND ${userFavorites.equipmentId} = ${equipment.id})` : 
          sql<boolean>`false`
      })
      .from(equipment)
      .leftJoin(brands, eq(equipment.brandId, brands.id))
      .leftJoin(equipmentTypes, eq(equipment.equipmentTypeId, equipmentTypes.id))
      .where(and(eq(equipment.id, id), eq(equipment.isActive, true)));

    const row = results[0];
    if (!row) return undefined;

    return {
      ...row.equipment,
      brand: row.brand!,
      equipmentType: row.equipmentType!,
      isFavorite: row.isFavorite
    };
  }

  async createEquipment(insertEquipment: InsertEquipment): Promise<Equipment> {
    const [result] = await db
      .insert(equipment)
      .values(insertEquipment)
      .returning();
    return result;
  }

  async updateEquipment(id: string, updateData: Partial<InsertEquipment>): Promise<Equipment> {
    const [result] = await db
      .update(equipment)
      .set({ ...updateData, lastUpdated: new Date() })
      .where(eq(equipment.id, id))
      .returning();
    return result;
  }

  async deleteEquipment(id: string): Promise<void> {
    await db
      .update(equipment)
      .set({ isActive: false })
      .where(eq(equipment.id, id));
  }

  async getBrands(): Promise<Brand[]> {
    return await db.select().from(brands).orderBy(asc(brands.name));
  }

  async createBrand(insertBrand: InsertBrand): Promise<Brand> {
    const [result] = await db
      .insert(brands)
      .values(insertBrand)
      .returning();
    return result;
  }

  async getEquipmentTypes(): Promise<EquipmentType[]> {
    return await db.select().from(equipmentTypes).orderBy(asc(equipmentTypes.name));
  }

  async getEquipmentCountsByType(): Promise<Record<string, number>> {
    const counts = await db
      .select({
        equipmentTypeId: equipment.equipmentTypeId,
        count: sql<number>`count(*)`.as('count')
      })
      .from(equipment)
      .where(eq(equipment.isActive, true))
      .groupBy(equipment.equipmentTypeId);

    const result: Record<string, number> = {};
    for (const count of counts) {
      result[count.equipmentTypeId] = count.count;
    }
    return result;
  }

  async createEquipmentType(insertEquipmentType: InsertEquipmentType): Promise<EquipmentType> {
    const [result] = await db
      .insert(equipmentTypes)
      .values(insertEquipmentType)
      .returning();
    return result;
  }

  async getUserFavorites(userId: string): Promise<EquipmentWithRelations[]> {
    const results = await db
      .select({
        equipment: equipment,
        brand: brands,
        equipmentType: equipmentTypes
      })
      .from(userFavorites)
      .innerJoin(equipment, eq(userFavorites.equipmentId, equipment.id))
      .leftJoin(brands, eq(equipment.brandId, brands.id))
      .leftJoin(equipmentTypes, eq(equipment.equipmentTypeId, equipmentTypes.id))
      .where(and(eq(userFavorites.userId, userId), eq(equipment.isActive, true)));

    return results.map(row => ({
      ...row.equipment,
      brand: row.brand!,
      equipmentType: row.equipmentType!,
      isFavorite: true
    }));
  }

  async addFavorite(userId: string, equipmentId: string): Promise<UserFavorite> {
    // Ensure user exists (create guest user if needed)
    await db.insert(users).values({
      id: userId,
      username: `guest_${userId}`,
      password: '-',
      role: 'user'
    }).onConflictDoNothing();

    const [result] = await db
      .insert(userFavorites)
      .values({ userId, equipmentId })
      .returning();
    return result;
  }

  async removeFavorite(userId: string, equipmentId: string): Promise<void> {
    await db
      .delete(userFavorites)
      .where(and(eq(userFavorites.userId, userId), eq(userFavorites.equipmentId, equipmentId)));
  }

  async getUserComparisons(userId: string): Promise<Comparison[]> {
    return await db
      .select()
      .from(comparisons)
      .where(eq(comparisons.userId, userId))
      .orderBy(desc(comparisons.createdAt));
  }

  async getComparisonById(id: string): Promise<Comparison | undefined> {
    const [result] = await db
      .select()
      .from(comparisons)
      .where(eq(comparisons.id, id));
    return result || undefined;
  }

  async createComparison(insertComparison: InsertComparison): Promise<Comparison> {
    const [result] = await db
      .insert(comparisons)
      .values(insertComparison)
      .returning();
    return result;
  }

  async deleteComparison(id: string): Promise<void> {
    await db
      .delete(comparisons)
      .where(eq(comparisons.id, id));
  }

  async approvePendingEquipment(id: string): Promise<{ success: boolean; equipmentId?: string; message: string }> {
    const [pending] = await db
      .select()
      .from(equipmentPending)
      .where(eq(equipmentPending.id, id));

    if (!pending) {
      return { success: false, message: "Equipment not found" };
    }

    if (pending.status !== 'pending') {
      return { success: false, message: `Equipment already ${pending.status}` };
    }

    // Find or create brand
    let [brand] = await db
      .select()
      .from(brands)
      .where(eq(brands.name, pending.brandName));

    if (!brand) {
      [brand] = await db
        .insert(brands)
        .values({ name: pending.brandName })
        .returning();
    }

    // Find or create equipment type
    let [equipmentType] = await db
      .select()
      .from(equipmentTypes)
      .where(eq(equipmentTypes.name, pending.equipmentTypeName));

    if (!equipmentType) {
      const color = pending.equipmentTypeName.includes('PAC') ? 'blue' : 
                    pending.equipmentTypeName.includes('gaz') ? 'orange' : 'green';
      const category = pending.equipmentTypeName.includes('PAC') ? 'heat_pump' :
                       pending.equipmentTypeName.includes('gaz') ? 'boiler' :
                       pending.equipmentTypeName.includes('bois') || pending.equipmentTypeName.includes('pellet') ? 'wood_stove' : 'other';
      [equipmentType] = await db
        .insert(equipmentTypes)
        .values({ 
          name: pending.equipmentTypeName,
          category: category as 'heat_pump' | 'boiler' | 'wood_stove' | 'other',
          color: color as 'blue' | 'orange' | 'green'
        })
        .returning();
    }

    let resultEquipment;
    let isUpdate = false;

    // Check if this is an update to existing equipment
    if (pending.existingEquipmentId) {
      // Update existing equipment
      [resultEquipment] = await db
        .update(equipment)
        .set({
          model: pending.model,
          brandId: brand.id,
          equipmentTypeId: equipmentType.id,
          description: pending.description,
          etasEfficiency: pending.etasEfficiency,
          cop: pending.cop,
          seer: pending.seer,
          scop: pending.scop,
          powerMin: pending.powerMin,
          powerMax: pending.powerMax,
          temperatureMin: pending.temperatureMin,
          temperatureMax: pending.temperatureMax,
          certifications: pending.certifications,
          maprimeRenovEligible: pending.maprimeRenovEligible,
          noiseLevel: pending.noiseLevel,
          energyClass: pending.energyClass,
          technicalSheet: pending.technicalSheet,
          imageUrl: pending.imageUrl,
          edibatecCode: pending.edibatecCode,
          edibatecRawData: pending.edibatecRawData,
          lastUpdated: new Date(),
        })
        .where(eq(equipment.id, pending.existingEquipmentId))
        .returning();
      isUpdate = true;
    } else {
      // Create new equipment in main table
      [resultEquipment] = await db
        .insert(equipment)
        .values({
          model: pending.model,
          brandId: brand.id,
          equipmentTypeId: equipmentType.id,
          description: pending.description,
          etasEfficiency: pending.etasEfficiency,
          cop: pending.cop,
          seer: pending.seer,
          scop: pending.scop,
          powerMin: pending.powerMin,
          powerMax: pending.powerMax,
          temperatureMin: pending.temperatureMin,
          temperatureMax: pending.temperatureMax,
          certifications: pending.certifications,
          maprimeRenovEligible: pending.maprimeRenovEligible,
          noiseLevel: pending.noiseLevel,
          energyClass: pending.energyClass,
          technicalSheet: pending.technicalSheet,
          imageUrl: pending.imageUrl,
          edibatecCode: pending.edibatecCode,
          edibatecRawData: pending.edibatecRawData,
          isActive: true,
        })
        .returning();
    }

    // Update pending equipment status
    await db
      .update(equipmentPending)
      .set({ 
        status: 'approved',
        reviewedAt: new Date(),
      })
      .where(eq(equipmentPending.id, id));

    return { 
      success: true, 
      equipmentId: resultEquipment.id,
      message: isUpdate ? "Equipment updated successfully" : "Equipment approved successfully" 
    };
  }

  async rejectPendingEquipment(id: string, rejectionReason?: string): Promise<{ success: boolean; message: string }> {
    const [pending] = await db
      .select()
      .from(equipmentPending)
      .where(eq(equipmentPending.id, id));

    if (!pending) {
      return { success: false, message: "Equipment not found" };
    }

    if (pending.status !== 'pending') {
      return { success: false, message: `Equipment already ${pending.status}` };
    }

    await db
      .update(equipmentPending)
      .set({ 
        status: 'rejected',
        reviewedAt: new Date(),
        rejectionReason,
      })
      .where(eq(equipmentPending.id, id));

    return { 
      success: true, 
      message: "Equipment rejected successfully" 
    };
  }

  async getPriceReports(equipmentId: string): Promise<PriceReport[]> {
    const reports = await db
      .select()
      .from(priceReports)
      .where(eq(priceReports.equipmentId, equipmentId))
      .orderBy(desc(priceReports.reportedAt));
    return reports;
  }

  async createPriceReport(insertPriceReport: InsertPriceReport): Promise<PriceReport> {
    // Insert the price report
    const [report] = await db
      .insert(priceReports)
      .values(insertPriceReport)
      .returning();

    // Recalculate average price for the equipment
    const { equipmentId } = insertPriceReport;
    
    // Get all price reports for this equipment
    const allReports = await db
      .select()
      .from(priceReports)
      .where(eq(priceReports.equipmentId, equipmentId));

    if (allReports.length > 0) {
      // Calculate average price
      const total = allReports.reduce((sum, r) => sum + parseFloat(r.price || '0'), 0);
      const average = total / allReports.length;

      // Update equipment with average price
      await db
        .update(equipment)
        .set({ averagePrice: average.toFixed(2) })
        .where(eq(equipment.id, equipmentId));
    }

    return report;
  }

  async clearAllData(): Promise<void> {
    // Delete in order to respect foreign key constraints
    // First delete tables that reference equipment
    await db.delete(equipmentPending); // Has FK to equipment.id
    await db.delete(priceReports);
    await db.delete(userFavorites);
    await db.delete(comparisons);
    await db.delete(equipment);
    await db.delete(scrapingLogs); // Referenced by equipmentPending, but already deleted
    await db.delete(brands);
    await db.delete(equipmentTypes);
    // Keep users table for admin functionality
  }
}

export const storage = new DatabaseStorage();
