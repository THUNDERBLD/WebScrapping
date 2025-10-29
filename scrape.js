import { MultiWebsiteScraper } from './emailScraper.js';

// ═══════════════════════════════════════════════════════════════
// WEB SCRAPING SCRIPT
// ═══════════════════════════════════════════════════════════════

async function scrapeEmails() {
  console.log('🔍 EMAIL SCRAPING TOOL');
  console.log('═'.repeat(60));
  console.log('This will scrape emails from websites and save them\n');

  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  // ADD YOUR WEBSITES HERE
  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

  const websitesToScrape = [
    // Export-Import businesses (usually have emails)
'https://www.exportersindia.com/indian-exporters/software.htm',
'https://www.tradeindia.com/sellers/computer-software.html',

// Professional services
'https://www.99acres.com/real-estate-consultant-in-delhi-ffid',

// B2B Marketplaces
'https://www.tradeford.com/in/',

// Startup directories
'https://yourstory.com/companies',

// Individual business websites (Examples - Replace with real ones)
'https://www.infosys.com/about/contact-us.html',
'https://www.techmahindra.com/en-in/contact-us/',
  ];

  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  // CONFIGURE SCRAPER SETTINGS
  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

  const scraper = new MultiWebsiteScraper({
    maxDepth: 2,           // How deep to crawl (0-3)
    maxPages: 30,          // Max pages per website
    timeout: 8000,         // Request timeout (ms)
    outputDir: './scraper-results'
  });

  try {
    // Start scraping
    await scraper.scrapeMultiple(websitesToScrape);
    
    // Display results
    scraper.displaySummary();
    
    // Save to JSON
    scraper.saveToJSON('scraped-emails.json');
    
    // Save to CSV
    scraper.saveToCSV('scraped-emails.csv');
    
    console.log('✅ Scraping complete!');
    console.log('\n📁 Files saved in "./scraper-results/" folder:');
    console.log('   - scraped-emails.json (Full data)');
    console.log('   - scraped-emails.csv (Email list)');
    console.log('\n💡 Next step: Run "npm run send-mail" to send emails\n');

  } catch (error) {
    console.error('❌ Scraping failed:', error.message);
    process.exit(1);
  }
}

// Run scraper
scrapeEmails();