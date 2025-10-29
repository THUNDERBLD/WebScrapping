// ═══════════════════════════════════════════════════════════════
// FILE 1: emailScraper.js (Core Classes)
// ═══════════════════════════════════════════════════════════════

import axios from 'axios';
import * as cheerio from 'cheerio';
import { URL } from 'url';
import fs from 'fs';
import path from 'path';
import nodemailer from 'nodemailer';
import dotenv from 'dotenv';

dotenv.config();

// ═══════════════════════════════════════════════════════════════
// EMAIL SCRAPER CLASS
// ═══════════════════════════════════════════════════════════════

class EmailScraper {
  constructor(options = {}) {
    this.visitedUrls = new Set();
    this.emails = new Set();
    this.maxDepth = options.maxDepth || 2;
    this.maxPages = options.maxPages || 50;
    this.timeout = options.timeout || 5000;
    this.userAgent = options.userAgent || 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36';
  }

  extractEmails(text) {
    const emailRegex = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;
    const matches = text.match(emailRegex) || [];
    
    return matches.filter(email => {
      const lower = email.toLowerCase();
      return !lower.includes('example.com') && 
             !lower.includes('test.com') &&
             !lower.includes('placeholder') &&
             !lower.endsWith('.png') &&
             !lower.endsWith('.jpg');
    });
  }

  normalizeUrl(url, baseUrl) {
    try {
      const normalized = new URL(url, baseUrl);
      normalized.hash = '';
      return normalized.href;
    } catch (e) {
      return null;
    }
  }

  isSameDomain(url, baseUrl) {
    try {
      const urlObj = new URL(url);
      const baseObj = new URL(baseUrl);
      return urlObj.hostname === baseObj.hostname;
    } catch (e) {
      return false;
    }
  }

  async fetchPage(url) {
    try {
      const response = await axios.get(url, {
        timeout: this.timeout,
        headers: {
          'User-Agent': this.userAgent
        },
        maxRedirects: 5
      });
      return response.data;
    } catch (err) {
      console.error(`Error fetching ${url}: ${err.message}`);
      return null;
    }
  }

  extractLinks(html, baseUrl) {
    const $ = cheerio.load(html);
    const links = new Set();

    $('a[href]').each((i, elem) => {
      const href = $(elem).attr('href');
      const normalized = this.normalizeUrl(href, baseUrl);
      
      if (normalized && this.isSameDomain(normalized, baseUrl)) {
        links.add(normalized);
      }
    });

    return Array.from(links);
  }

  async scrapePage(url, depth = 0) {
    if (depth > this.maxDepth || this.visitedUrls.size >= this.maxPages) {
      return;
    }

    if (this.visitedUrls.has(url)) {
      return;
    }

    console.log(`  Scraping (depth ${depth}): ${url}`);
    this.visitedUrls.add(url);

    const html = await this.fetchPage(url);
    if (!html) return;

    const $ = cheerio.load(html);

    const textContent = $('body').text();
    const emails = this.extractEmails(textContent);
    emails.forEach(email => this.emails.add(email));

    $('a[href^="mailto:"]').each((i, elem) => {
      const href = $(elem).attr('href');
      const email = href.replace('mailto:', '').split('?')[0];
      if (email && email.includes('@')) {
        this.emails.add(email);
      }
    });

    if (depth < this.maxDepth) {
      const links = this.extractLinks(html, url);
      
      const contactLinks = links.filter(link => 
        /contact|about|team|support/i.test(link)
      );
      const otherLinks = links.filter(link => 
        !/contact|about|team|support/i.test(link)
      );
      
      const prioritizedLinks = [...contactLinks, ...otherLinks].slice(0, 10);

      for (const link of prioritizedLinks) {
        if (this.visitedUrls.size >= this.maxPages) break;
        await this.scrapePage(link, depth + 1);
        await new Promise(resolve => setTimeout(resolve, 500));
      }
    }
  }

  async scrape(startUrl) {
    console.log(`\n🔍 Starting scrape of: ${startUrl}`);
    console.log(`   Max depth: ${this.maxDepth}, Max pages: ${this.maxPages}`);

    const startTime = Date.now();
    await this.scrapePage(startUrl);
    const duration = ((Date.now() - startTime) / 1000).toFixed(2);

    console.log(`   ✅ Complete - Pages: ${this.visitedUrls.size}, Emails: ${this.emails.size}, Time: ${duration}s`);

    return {
      website: startUrl,
      emails: Array.from(this.emails),
      pagesVisited: this.visitedUrls.size,
      duration: duration,
      timestamp: new Date().toISOString()
    };
  }

  reset() {
    this.visitedUrls.clear();
    this.emails.clear();
  }
}

// ═══════════════════════════════════════════════════════════════
// MULTI-WEBSITE SCRAPER CLASS
// ═══════════════════════════════════════════════════════════════

class MultiWebsiteScraper {
  constructor(options = {}) {
    this.options = options;
    this.results = [];
    this.outputDir = options.outputDir || './scraper-results';
  }

  ensureOutputDir() {
    if (!fs.existsSync(this.outputDir)) {
      fs.mkdirSync(this.outputDir, { recursive: true });
      console.log(`📁 Created output directory: ${this.outputDir}`);
    }
  }

  async scrapeMultiple(websites) {
    console.log(`\n🚀 Starting to scrape ${websites.length} website(s)...\n`);
    console.log('━'.repeat(60));

    for (let i = 0; i < websites.length; i++) {
      const website = websites[i];
      console.log(`\n[${i + 1}/${websites.length}] Processing: ${website}`);
      
      const scraper = new EmailScraper(this.options);
      
      try {
        const result = await scraper.scrape(website);
        this.results.push(result);
      } catch (error) {
        console.error(`❌ Failed to scrape ${website}:`, error.message);
        this.results.push({
          website: website,
          emails: [],
          pagesVisited: 0,
          duration: 0,
          error: error.message,
          timestamp: new Date().toISOString()
        });
      }
      
      if (i < websites.length - 1) {
        await new Promise(resolve => setTimeout(resolve, 2000));
      }
    }

    console.log('\n' + '━'.repeat(60));
    console.log('✨ All websites scraped!\n');
    
    return this.results;
  }

  saveToJSON(filename = 'scraped-emails.json') {
    this.ensureOutputDir();
    const filepath = path.join(this.outputDir, filename);
    
    const data = {
      scrapedAt: new Date().toISOString(),
      totalWebsites: this.results.length,
      totalEmailsFound: this.results.reduce((sum, r) => sum + r.emails.length, 0),
      results: this.results
    };

    fs.writeFileSync(filepath, JSON.stringify(data, null, 2));
    console.log(`💾 JSON saved: ${filepath}`);
    return filepath;
  }

  saveToCSV(filename = 'scraped-emails.csv') {
    this.ensureOutputDir();
    const filepath = path.join(this.outputDir, filename);
    
    let csv = 'Website,Email,Status\n';
    
    this.results.forEach(result => {
      if (result.emails.length === 0) {
        csv += `"${result.website}","No emails found","Not Sent"\n`;
      } else {
        result.emails.forEach(email => {
          csv += `"${result.website}","${email}","Not Sent"\n`;
        });
      }
    });

    fs.writeFileSync(filepath, csv);
    console.log(`📊 CSV saved: ${filepath}`);
    return filepath;
  }

  displaySummary() {
    console.log('\n' + '='.repeat(60));
    console.log('📈 SCRAPING SUMMARY');
    console.log('='.repeat(60));
    
    const totalEmails = this.results.reduce((sum, r) => sum + r.emails.length, 0);
    const totalPages = this.results.reduce((sum, r) => sum + r.pagesVisited, 0);
    
    console.log(`\nTotal Websites Scraped: ${this.results.length}`);
    console.log(`Total Emails Found: ${totalEmails}`);
    console.log(`Total Pages Visited: ${totalPages}`);
    
    console.log('\n' + '-'.repeat(60));
    console.log('Results by Website:');
    console.log('-'.repeat(60));
    
    this.results.forEach((result, index) => {
      console.log(`\n${index + 1}. ${result.website}`);
      console.log(`   Emails found: ${result.emails.length}`);
      console.log(`   Pages visited: ${result.pagesVisited}`);
      
      if (result.emails.length > 0) {
        console.log(`   Emails:`);
        result.emails.forEach(email => {
          console.log(`      📧 ${email}`);
        });
      }
    });
    
    console.log('\n' + '='.repeat(60) + '\n');
  }

  getAllEmails() {
    const allEmails = [];
    this.results.forEach(result => {
      result.emails.forEach(email => {
        allEmails.push({
          email: email,
          website: result.website
        });
      });
    });
    return allEmails;
  }
}

// ═══════════════════════════════════════════════════════════════
// EMAIL SENDER CLASS
// ═══════════════════════════════════════════════════════════════

class EmailSender {
  constructor() {
    this.sentEmailsFile = './scraper-results/sent_emails.txt';
    this.sentEmails = new Set();
    this.loadSentEmails();
    
    if (!process.env.EMAIL_ADDRESS || !process.env.EMAIL_PASSWORD) {
      throw new Error('Email credentials not set! Please check your .env file');
    }

    this.transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: process.env.EMAIL_ADDRESS,
        pass: process.env.EMAIL_PASSWORD
      }
    });
  }

  loadSentEmails() {
    if (fs.existsSync(this.sentEmailsFile)) {
      const content = fs.readFileSync(this.sentEmailsFile, 'utf-8');
      this.sentEmails = new Set(content.split('\n').filter(e => e.trim()));
    }
  }

  saveSentEmail(email) {
    fs.appendFileSync(this.sentEmailsFile, email + '\n');
    this.sentEmails.add(email);
  }

  getEmailTemplate(businessWebsite) {
    const subject = "Professional Website Development Services for Your Business";
    
    const body = `Dear Business Owner,

I hope this email finds you well. I came across your business at ${businessWebsite} and noticed an opportunity to enhance your online presence.

I specialize in creating modern, professional websites for small businesses across India. Here's what I offer:

✅ Custom Website Design & Development
✅ Mobile-Responsive & Fast Loading
✅ SEO Optimized for Better Visibility
✅ Affordable Packages for Small Businesses
✅ Ongoing Support & Maintenance

**Why Choose Us?**
- 100% Customized Solutions
- Quick Turnaround Time (7-14 days)
- Affordable Pricing
- Free Consultation

I would love to discuss how we can help your business grow online. You can check out my work here:

🔗 Portfolio: ${process.env.MY_PORTFOLIO_URL || 'Your Portfolio URL'}
💼 LinkedIn: ${process.env.MY_LINKEDIN_URL || 'Your LinkedIn URL'}

Let's schedule a free consultation call at your convenience!

Best Regards,
${process.env.MY_NAME || 'Your Name'}
${process.env.MY_PHONE || 'Your Phone'}
${process.env.EMAIL_ADDRESS}`;

    return { subject, body };
  }

  async sendEmail(toEmail, businessWebsite) {
    try {
      const { subject, body } = this.getEmailTemplate(businessWebsite);

      const mailOptions = {
        from: process.env.EMAIL_ADDRESS,
        to: toEmail,
        subject: subject,
        text: body
      };

      await this.transporter.sendMail(mailOptions);
      console.log(`✅ Email sent to: ${toEmail}`);
      return true;
    } catch (error) {
      console.error(`❌ Failed to send email to ${toEmail}:`, error.message);
      return false;
    }
  }

  getRandomDelay() {
    return Math.floor(Math.random() * (18000 - 6000 + 1)) + 6000;
  }

  async sendBulkEmails(emailList, maxEmails = 50) {
    console.log('\n' + '='.repeat(60));
    console.log('📧 STARTING EMAIL CAMPAIGN');
    console.log('='.repeat(60));

    const unsentEmails = emailList.filter(item => !this.sentEmails.has(item.email));
    
    if (unsentEmails.length === 0) {
      console.log('\n⚠️  No new emails to send! All emails have been sent already.');
      return;
    }

    const emailsToSend = unsentEmails.slice(0, maxEmails);
    
    console.log(`\n📊 Total emails in list: ${emailList.length}`);
    console.log(`📊 Already sent: ${this.sentEmails.size}`);
    console.log(`📊 Emails to send now: ${emailsToSend.length}\n`);
    console.log('━'.repeat(60));

    let successCount = 0;
    let failCount = 0;

    for (let i = 0; i < emailsToSend.length; i++) {
      const { email, website } = emailsToSend[i];
      
      console.log(`\n[${i + 1}/${emailsToSend.length}] Sending to: ${email}`);
      console.log(`   Source: ${website}`);

      const success = await this.sendEmail(email, website);
      
      if (success) {
        this.saveSentEmail(email);
        successCount++;
        
        if (i < emailsToSend.length - 1) {
          const delay = this.getRandomDelay();
          console.log(`   ⏳ Waiting ${(delay / 1000).toFixed(1)}s before next email...`);
          await new Promise(resolve => setTimeout(resolve, delay));
        }
      } else {
        failCount++;
      }
    }

    console.log('\n' + '━'.repeat(60));
    console.log('📈 EMAIL CAMPAIGN SUMMARY');
    console.log('━'.repeat(60));
    console.log(`✅ Successfully sent: ${successCount}`);
    console.log(`❌ Failed: ${failCount}`);
    console.log(`📧 Total sent (all time): ${this.sentEmails.size}`);
    console.log('━'.repeat(60) + '\n');
  }
}

export { EmailScraper, MultiWebsiteScraper, EmailSender };