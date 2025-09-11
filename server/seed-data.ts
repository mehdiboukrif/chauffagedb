import { storage } from './storage';
import { type InsertBrand, type InsertEquipmentType, type InsertEquipment } from '@shared/schema';

export async function seedDatabase() {
  try {
    console.log('Starting database seeding...');

    // Check if data already exists
    const existingBrands = await storage.getBrands();
    if (existingBrands.length > 0) {
      console.log('Database already contains data, skipping seed.');
      return;
    }

    // Create brands
    const brands: InsertBrand[] = [
      { name: 'Viessmann', website: 'https://www.viessmann.fr' },
      { name: 'Bosch', website: 'https://www.bosch.fr' },
      { name: 'Atlantic', website: 'https://www.atlantic.fr' },
      { name: 'Daikin', website: 'https://www.daikin.fr' },
      { name: 'Mitsubishi Electric', website: 'https://www.mitsubishielectric.fr' },
      { name: 'Frisquet', website: 'https://www.frisquet.fr' },
      { name: 'Ecoforest', website: 'https://www.ecoforest.com' },
      { name: 'De Dietrich', website: 'https://www.dedietrich-thermique.fr' },
      { name: 'Chappée', website: 'https://www.chappee.com' },
      { name: 'Saunier Duval', website: 'https://www.saunierduval.fr' }
    ];

    const createdBrands = [];
    for (const brand of brands) {
      const created = await storage.createBrand(brand);
      createdBrands.push(created);
    }
    console.log(`Created ${createdBrands.length} brands`);

    // Create equipment types
    const equipmentTypes: InsertEquipmentType[] = [
      { name: 'Chaudière gaz', category: 'boiler', color: '#F59E0B' },
      { name: 'PAC air/eau', category: 'heat_pump', color: '#3B82F6' },
      { name: 'PAC air/air', category: 'heat_pump', color: '#06B6D4' },
      { name: 'Chaudière bois', category: 'wood', color: '#F97316' },
      { name: 'PAC géothermique', category: 'heat_pump', color: '#10B981' },
      { name: 'Chaudière granulés', category: 'wood', color: '#D97706' },
      { name: 'PAC hybride', category: 'heat_pump', color: '#8B5CF6' }
    ];

    const createdEquipmentTypes = [];
    for (const equipmentType of equipmentTypes) {
      const created = await storage.createEquipmentType(equipmentType);
      createdEquipmentTypes.push(created);
    }
    console.log(`Created ${createdEquipmentTypes.length} equipment types`);

    // Create sample equipment
    const sampleEquipment: Array<Omit<InsertEquipment, 'brandId' | 'equipmentTypeId'> & { brandName: string; equipmentTypeName: string }> = [
      {
        model: 'Vitodens 200-W B2HB',
        brandName: 'Viessmann',
        equipmentTypeName: 'Chaudière gaz',
        etasEfficiency: '94',
        powerMin: '19',
        powerMax: '25',
        priceMin: '4250',
        priceMax: '4250',
        installationType: 'Murale condensation',
        fuelType: 'Gaz naturel',
        certifications: ['CE', 'NF'],
        maprimeRenovEligible: true,
        description: 'Chaudière gaz condensation murale haute performance avec brûleur MatriX et échangeur Inox-Radial.'
      },
      {
        model: 'Altherma 3 H HT',
        brandName: 'Daikin',
        equipmentTypeName: 'PAC air/eau',
        etasEfficiency: '96',
        powerMin: '4',
        powerMax: '16',
        cop: '4.8',
        priceMin: '8900',
        priceMax: '8900',
        installationType: 'Extérieure monobloc',
        fuelType: 'Électricité',
        temperatureMin: -25,
        temperatureMax: 35,
        certifications: ['CE', 'NF'],
        maprimeRenovEligible: true,
        description: 'Pompe à chaleur air/eau haute température avec fluide R-32 et technologie Bluevolution.'
      },
      {
        model: 'ecoGEO+ 22',
        brandName: 'Ecoforest',
        equipmentTypeName: 'Chaudière granulés',
        etasEfficiency: '92',
        powerMin: '22',
        powerMax: '22',
        priceMin: '12500',
        priceMax: '12500',
        installationType: 'Au sol',
        fuelType: 'Granulés/Pellets',
        certifications: ['CE'],
        maprimeRenovEligible: true,
        flammeverteStars: 7,
        description: 'Chaudière à granulés automatique avec système de nettoyage automatique et régulation avancée.'
      },
      {
        model: 'MSZ-LN VGW',
        brandName: 'Mitsubishi Electric',
        equipmentTypeName: 'PAC air/air',
        etasEfficiency: '89',
        powerMin: '2.5',
        powerMax: '7.1',
        seer: '8.5',
        scop: '5.0',
        priceMin: '2890',
        priceMax: '2890',
        installationType: 'Split mural',
        fuelType: 'Électricité',
        temperatureMin: -25,
        temperatureMax: 46,
        certifications: ['CE'],
        maprimeRenovEligible: false,
        noiseLevel: 19,
        description: 'Climatiseur réversible design Premium avec technologie Hyper Heating et Wi-Fi intégré.'
      },
      {
        model: 'Naneo EMC-M',
        brandName: 'Atlantic',
        equipmentTypeName: 'Chaudière gaz',
        etasEfficiency: '93',
        powerMin: '25',
        powerMax: '32',
        priceMin: '3850',
        priceMax: '3850',
        installationType: 'Murale condensation',
        fuelType: 'Gaz naturel',
        certifications: ['CE', 'NF'],
        maprimeRenovEligible: true,
        description: 'Chaudière gaz condensation compacte avec échangeur en aluminium-silicium et régulation Navilink.'
      },
      {
        model: 'Vitocal 300-G',
        brandName: 'Viessmann',
        equipmentTypeName: 'PAC géothermique',
        etasEfficiency: '98',
        powerMin: '6',
        powerMax: '17',
        cop: '5.2',
        priceMin: '15600',
        priceMax: '15600',
        installationType: 'Intérieure compacte',
        fuelType: 'Géothermie eau/eau',
        certifications: ['CE', 'NF'],
        maprimeRenovEligible: true,
        description: 'Pompe à chaleur géothermique eau/eau avec compresseur scroll et fluide R-407C.'
      }
    ];

    let equipmentCount = 0;
    for (const equipment of sampleEquipment) {
      const brand = createdBrands.find(b => b.name === equipment.brandName);
      const equipmentType = createdEquipmentTypes.find(et => et.name === equipment.equipmentTypeName);
      
      if (brand && equipmentType) {
        const { brandName, equipmentTypeName, ...equipmentData } = equipment;
        const insertData: InsertEquipment = {
          ...equipmentData,
          brandId: brand.id,
          equipmentTypeId: equipmentType.id
        };
        
        await storage.createEquipment(insertData);
        equipmentCount++;
      }
    }

    console.log(`Created ${equipmentCount} equipment records`);
    console.log('Database seeding completed successfully!');

  } catch (error) {
    console.error('Failed to seed database:', error);
    throw error;
  }
}

// Run seeding if this file is executed directly
if (import.meta.url === `file://${process.argv[1]}`) {
  seedDatabase().catch(console.error);
}
