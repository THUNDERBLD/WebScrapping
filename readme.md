Important Gmail Limits

Daily limit: 500 emails per day (free Gmail)
Per hour: ~100 emails
Recommendation: Send 50 emails per run, run 10 times per day

Safety Features Included
✅ Duplicate Prevention - Tracks sent emails in sent_emails.txt
✅ Random Delays - 6-18 seconds between emails (looks human)
✅ Error Handling - Continues even if some emails fail
✅ Rate Limiting - Respects Gmail limits

Monitor Your Campaign
The system creates these files:

business-emails.json - All scraped data
business-emails.csv - Simple email list
sent_emails.txt - Tracks which emails were sent

Pro Tips for Better Response Rates

Personalize the email template with the business name
Send during business hours (10 AM - 5 PM IST)
A/B test subject lines
Include a clear call-to-action
Follow up after 3-5 days (edit sent_emails.txt to resend)






# COMPLETE STEP-BY-STEP GUIDE
STEP 1: Initial Setup Create project folder


mkdir my-email-scraper

cd my-email-scraper

## Initialize project
npm init -y

## Install packages
npm install axios cheerio nodemailer dotenv

STEP 2: Create Files

Create these 4 files in your project:

emailScraper.js - Copy from the artifact above

scrape.js - Copy from FILE 1 above

sendMails.js - Copy from FILE 2 above

.env - Copy from FILE 4 above and add your credentials

STEP 3: Update package.json

Add the "type": "module" and scripts as shown in FILE 3 above.

STEP 4: Get Gmail App Password

Go to: https://myaccount.google.com/security

Enable 2-Step Verification

Search for "App passwords"

Select "Mail" and "Other (Custom name)"

Copy the 16-character password

Paste in .env file

STEP 5: Configure Websites to Scrape

Open scrape.js and edit this section:

javascriptconst websitesToScrape = [
  'https://www.indiamart.com/impcat/software-development-services.html',
  'https://www.exportersindia.com/indian-exporters/software.htm',
  // Add your websites here
];

🎯 HOW TO USE

1️⃣ Scrape Emails from Websites
bashnpm run scrape
```

**What happens:**
- ✅ Scrapes emails from websites you configured
- ✅ Shows progress in real-time
- ✅ Saves to `scraped-emails.json`
- ✅ Saves to `scraped-emails.csv`
- ✅ Displays summary of results

**Output files:**
```
scraper-results/

├── scraped-emails.json  (Full data)

└── scraped-emails.csv   (Simple list)

2️⃣ Send Emails to Scraped Businesses
bashnpm run send-mail
```

**What happens:**
- ✅ Reads emails from `scraped-emails.json`
- ✅ Filters out already-sent emails
- ✅ Sends up to 50 emails (configurable)
- ✅ Random delays (6-18 seconds) between emails
- ✅ Tracks sent emails in `sent_emails.txt`
- ✅ Shows real-time progress

**Output:**
```
scraper-results/

└── sent_emails.txt  (Tracks sent emails)

📊 Example Workflow

bash# Day 1: Scrape emails

npm run scrape
## Result: Found 200 emails

## Day 1: Send first batch (50 emails)
npm run send-mail

## Result: Sent 50/200 emails

## Day 2: Send second batch (50 more)
npm run send-mail
## Result: Sent 100/200 emails total

## Day 3: Send third batch
npm run send-mail
## Result: Sent 150/200 emails total

## Continue until all sent...

⚙️ Configuration Options
Scraping Settings (in scrape.js)
javascriptconst scraper = new MultiWebsiteScraper({
  maxDepth: 2,      // Change: 0-3 (deeper = more pages)
  maxPages: 30,     // Change: 10-100 (more = slower)
  timeout: 8000,    // Change: 5000-15000 (higher for slow sites)
});
Email Sending Settings (in sendMails.js)
javascriptconst MAX_EMAILS_PER_RUN = 50;  // Change to 10, 25, 50, 100, etc.
Email Delay (in emailScraper.js)
javascriptgetRandomDelay() {
  // Change from 6-18 seconds to different range
  return Math.floor(Math.random() * (18000 - 6000 + 1)) + 6000;
}

📋 Commands Reference
CommandWhat It Doesnpm run scrapeScrape emails from websitesnpm run send-mailSend emails to scraped businesses

🎯 Pro Tips
For Scraping:

Start with 2-3 websites first
Use maxDepth: 1 for testing
Check results before scaling up

For Sending:

Start with MAX_EMAILS_PER_RUN = 10 for testing
Gmail limit: 500 emails/day
Run multiple times per day (every 2-3 hours)
Monitor your Gmail "Sent" folder

Safety:

The system automatically prevents duplicate sends
You can run npm run send-mail multiple times safely
Already sent emails are tracked in sent_emails.txt


🔍 Check Your Results
bash# View scraped emails
cat scraper-results/scraped-emails.json

# View sent emails
cat scraper-results/sent_emails.txt

# Count total emails scraped
wc -l scraper-results/scraped-emails.csv

# Count total emails sent
wc -l scraper-results/sent_emails.txt
That's it! You now have two separate commands: npm run scrape and npm run send-mail