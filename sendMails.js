import { EmailSender } from './emailScraper.js';
import fs from 'fs';
import path from 'path';

// ═══════════════════════════════════════════════════════════════
// EMAIL SENDING SCRIPT
// ═══════════════════════════════════════════════════════════════

async function sendEmails() {
  console.log('📧 EMAIL SENDING TOOL');
  console.log('═'.repeat(60));
  console.log('This will send emails to scraped businesses\n');

  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  // LOAD SCRAPED EMAILS
  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

  const jsonFilePath = './scraper-results/scraped-emails.json';

  // Check if file exists
  if (!fs.existsSync(jsonFilePath)) {
    console.error('❌ Error: scraped-emails.json not found!');
    console.log('\n💡 Please run "npm run scrape" first to scrape emails.\n');
    process.exit(1);
  }

  // Read JSON file
  const data = JSON.parse(fs.readFileSync(jsonFilePath, 'utf-8'));

  // Extract emails
  const emailList = [];
  data.results.forEach(result => {
    result.emails.forEach(email => {
      emailList.push({
        email: email,
        website: result.website
      });
    });
  });

  if (emailList.length === 0) {
    console.log('⚠️  No emails found in scraped-emails.json');
    console.log('Please run "npm run scrape" to get emails first.\n');
    process.exit(0);
  }

  console.log(`📊 Loaded ${emailList.length} emails from scraped data\n`);

  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  // CONFIGURE EMAIL SENDING
  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

  const MAX_EMAILS_PER_RUN = 50; // Change this to send more/less emails

  console.log(`⚙️  Settings:`);
  console.log(`   Max emails per run: ${MAX_EMAILS_PER_RUN}`);
  console.log(`   Delay between emails: 6-18 seconds (random)\n`);

  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  // SEND EMAILS
  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

  try {
    console.log('⏳ Starting email campaign in 3 seconds...');
    console.log('   (Press Ctrl+C to cancel)\n');
    await new Promise(resolve => setTimeout(resolve, 3000));

    const sender = new EmailSender();
    await sender.sendBulkEmails(emailList, MAX_EMAILS_PER_RUN);

    console.log('✅ Email sending complete!');
    console.log('\n💡 To send more emails, run "npm run send-mail" again');
    console.log('   (Already sent emails are tracked automatically)\n');

  } catch (error) {
    console.error('❌ Email sending failed:', error.message);
    process.exit(1);
  }
}

// Run email sender
sendEmails();