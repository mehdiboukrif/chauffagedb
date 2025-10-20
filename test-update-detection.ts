import { db } from './server/db';
import { equipment, equipmentPending, brands, equipmentTypes } from './shared/schema';
import { eq } from 'drizzle-orm';

/**
 * Test script to verify update detection functionality
 * 
 * Workflow:
 * 1. Create a test equipment with edibatecCode SYSTHERDIM01008
 * 2. Scrape the same code (simulating a re-scrape)
 * 3. Verify pending equipment has existingEquipmentId set
 * 4. Approve the update
 * 5. Verify equipment was updated (not duplicated)
 */
async function testUpdateDetection() {
  console.log('=== Test Update Detection ===\n');

  try {
    // Step 1: Create test brand and type
    console.log('Step 1: Creating test brand and equipment type...');
    const [testBrand] = await db
      .insert(brands)
      .values({ name: 'DIMPLEX TEST' })
      .onConflictDoNothing()
      .returning();
    
    const [testType] = await db
      .insert(equipmentTypes)
      .values({ 
        name: 'PAC air/eau TEST',
        category: 'heat_pump',
        color: 'blue'
      })
      .onConflictDoNothing()
      .returning();

    if (!testBrand || !testType) {
      console.log('Brand or type already exists, fetching...');
    }

    const brand = testBrand || await db.query.brands.findFirst({
      where: eq(brands.name, 'DIMPLEX TEST')
    });

    const type = testType || await db.query.equipmentTypes.findFirst({
      where: eq(equipmentTypes.name, 'PAC air/eau TEST')
    });

    console.log(`✓ Brand: ${brand!.name} (${brand!.id})`);
    console.log(`✓ Type: ${type!.name} (${type!.id})\n`);

    // Step 2: Create initial equipment with Edibatec code
    const edibatecCode = 'SYSTHERDIM01008';
    console.log(`Step 2: Creating initial equipment with code ${edibatecCode}...`);
    
    // Clean up any existing test data
    const existingEq = await db.query.equipment.findFirst({
      where: eq(equipment.edibatecCode, edibatecCode)
    });
    if (existingEq) {
      // First delete pending equipment that references this
      await db.delete(equipmentPending).where(eq(equipmentPending.existingEquipmentId, existingEq.id));
      // Then delete the equipment itself
      await db.delete(equipment).where(eq(equipment.id, existingEq.id));
      console.log('✓ Deleted existing test equipment and references');
    }

    const [initialEquipment] = await db
      .insert(equipment)
      .values({
        edibatecCode,
        model: 'LA 25TU - OLD VERSION',
        brandId: brand!.id,
        equipmentTypeId: type!.id,
        cop: '3.5',
        powerMin: '8',
        powerMax: '25',
        isActive: true,
        edibatecRawData: { test: 'initial version' }
      })
      .returning();

    console.log(`✓ Created equipment: ${initialEquipment.model}`);
    console.log(`  Equipment ID: ${initialEquipment.id}`);
    console.log(`  COP: ${initialEquipment.cop}`);
    console.log(`  Power: ${initialEquipment.powerMin}-${initialEquipment.powerMax} kW\n`);

    // Step 3: Clean up any existing pending
    console.log('Step 3: Cleaning up existing pending equipment...');
    await db.delete(equipmentPending).where(eq(equipmentPending.edibatecCode, edibatecCode));
    console.log('✓ Cleaned up\n');

    // Step 4: Import and scrape (this should detect the update)
    console.log(`Step 4: Scraping ${edibatecCode} (should detect as UPDATE)...`);
    const { edibatecScraper } = await import('./server/services/edibatec-scraper');
    
    const logId = await edibatecScraper.scrapeProducts(
      [edibatecCode],
      { skipExisting: false },
      'admin',
      'test-script'
    );
    
    console.log(`✓ Scraping completed. Log ID: ${logId}\n`);

    // Step 5: Verify pending equipment has existingEquipmentId
    console.log('Step 5: Verifying pending equipment...');
    const pending = await db.query.equipmentPending.findFirst({
      where: eq(equipmentPending.edibatecCode, edibatecCode)
    });

    if (!pending) {
      console.error('❌ No pending equipment found!');
      return;
    }

    console.log(`✓ Found pending equipment: ${pending.model}`);
    console.log(`  Status: ${pending.status}`);
    console.log(`  Existing Equipment ID: ${pending.existingEquipmentId}`);
    
    if (pending.existingEquipmentId === initialEquipment.id) {
      console.log('✅ SUCCESS: Update detected correctly!');
      console.log(`   Pending equipment linked to existing equipment ${initialEquipment.id}\n`);
    } else {
      console.error('❌ FAILURE: existingEquipmentId not set correctly');
      console.error(`   Expected: ${initialEquipment.id}`);
      console.error(`   Got: ${pending.existingEquipmentId}\n`);
      return;
    }

    // Step 6: Test approval (should update, not create new)
    console.log('Step 6: Testing approval workflow...');
    const { storage } = await import('./server/storage');
    const result = await storage.approvePendingEquipment(pending.id);
    
    if (result.success) {
      console.log(`✓ Approval successful: ${result.message}`);
      console.log(`  Equipment ID: ${result.equipmentId}\n`);
      
      if (result.equipmentId === initialEquipment.id) {
        console.log('✅ SUCCESS: Equipment updated (not duplicated)');
      } else {
        console.error('❌ FAILURE: New equipment created instead of update');
        console.error(`   Original ID: ${initialEquipment.id}`);
        console.error(`   Result ID: ${result.equipmentId}`);
        return;
      }
    } else {
      console.error(`❌ Approval failed: ${result.message}`);
      return;
    }

    // Step 7: Verify the update was applied
    console.log('\nStep 7: Verifying updated equipment...');
    const updatedEquipment = await db.query.equipment.findFirst({
      where: eq(equipment.id, initialEquipment.id)
    });

    if (updatedEquipment) {
      console.log(`✓ Equipment found: ${updatedEquipment.model}`);
      console.log(`  COP: ${updatedEquipment.cop} (was: ${initialEquipment.cop})`);
      console.log(`  Last Updated: ${updatedEquipment.lastUpdated}`);
      
      if (updatedEquipment.model !== initialEquipment.model) {
        console.log('✅ Model updated successfully!');
      }
    }

    console.log('\n=== All Tests Passed! ===');
    
  } catch (error) {
    console.error('❌ Test failed:', error);
    throw error;
  }
}

testUpdateDetection()
  .then(() => {
    console.log('\nTest completed successfully');
    process.exit(0);
  })
  .catch((error) => {
    console.error('\nTest failed:', error);
    process.exit(1);
  });
