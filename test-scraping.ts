import { EdibatecScraper } from './server/services/edibatec-scraper';

async function testScraping() {
  console.log('Starting Edibatec scraping test...\n');
  
  const scraper = new EdibatecScraper({ rateLimitMs: 1000 });
  
  // Test with known PAC air/eau products from Edibatec 2025
  const testCodes = [
    'SYSTHERDIM01008', // Dimplex air/eau heat pump
    'SYSTHERNIB0M001', // NIBE PAC AIR/EAU F2050
    'SYSTHERTEC04001', // Technibel PAC air/eau
  ];
  
  try {
    console.log(`Testing with codes: ${testCodes.join(', ')}\n`);
    
    const scrapingLogId = await scraper.scrapeProducts(
      testCodes,
      { skipExisting: false },
      'admin',
      'test-user'
    );
    
    console.log(`\n✅ Scraping completed successfully!`);
    console.log(`Scraping log ID: ${scrapingLogId}`);
    console.log(`\nCheck the equipment_pending table to see the scraped data.`);
    
  } catch (error) {
    console.error('❌ Scraping failed:', error);
    process.exit(1);
  }
}

testScraping();
