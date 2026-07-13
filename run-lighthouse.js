const lighthouse = require('lighthouse');
const chromeLauncher = require('chrome-launcher');
const fs = require('fs');
const path = require('path');

const pages = [
  { name: 'dashboard', url: 'http://localhost:3000/admin' },
  { name: 'products', url: 'http://localhost:3000/admin/products' },
  { name: 'jobs', url: 'http://localhost:3000/admin/jobs' },
  { name: 'reports', url: 'http://localhost:3000/admin/reports' },
];

async function runAudit(pageName, pageUrl) {
  let chrome;
  try {
    console.log(`\n🔍 Auditing ${pageName}...`);
    chrome = await chromeLauncher.launch({ chromeFlags: ['--headless=new'] });
    const options = {
      logLevel: 'info',
      output: 'json',
      onlyCategories: ['performance', 'accessibility', 'best-practices'],
      port: chrome.port,
    };

    const runnerResult = await lighthouse(pageUrl, options);
    
    const reportDir = '.lighthouse';
    if (!fs.existsSync(reportDir)) {
      fs.mkdirSync(reportDir, { recursive: true });
    }

    const reportPath = path.join(reportDir, `${pageName}.json`);
    fs.writeFileSync(reportPath, JSON.stringify(runnerResult.lhr, null, 2));

    const scores = runnerResult.lhr.categories;
    console.log(`✅ ${pageName}:`);
    console.log(`   Performance: ${scores.performance.score * 100}/100`);
    console.log(`   Accessibility: ${scores.accessibility.score * 100}/100`);
    console.log(`   Best Practices: ${scores['best-practices'].score * 100}/100`);

    return {
      name: pageName,
      url: pageUrl,
      performance: scores.performance.score * 100,
      accessibility: scores.accessibility.score * 100,
      bestPractices: scores['best-practices'].score * 100,
    };
  } catch (error) {
    console.error(`❌ Error auditing ${pageName}:`, error.message);
    return null;
  } finally {
    if (chrome) {
      await chrome.kill();
    }
  }
}

async function main() {
  console.log('🚀 Starting Lighthouse audits for admin pages...\n');
  const results = [];

  for (const page of pages) {
    const result = await runAudit(page.name, page.url);
    if (result) results.push(result);
    // Add delay between audits
    await new Promise(resolve => setTimeout(resolve, 2000));
  }

  console.log('\n📊 Summary Report:\n');
  console.log('Page\t\t| Performance | Accessibility | Best Practices');
  console.log('----\t\t|--------------|-----------------|-----------------');
  results.forEach(r => {
    console.log(`${r.name.padEnd(15)}| ${r.performance.toFixed(0).padStart(11)} | ${r.accessibility.toFixed(0).padStart(14)} | ${r.bestPractices.toFixed(0).padStart(14)}`);
  });

  const avgPerformance = results.reduce((acc, r) => acc + r.performance, 0) / results.length;
  const avgAccessibility = results.reduce((acc, r) => acc + r.accessibility, 0) / results.length;
  const avgBestPractices = results.reduce((acc, r) => acc + r.bestPractices, 0) / results.length;

  console.log('\n✨ Averages:');
  console.log(`   Performance: ${avgPerformance.toFixed(0)}/100`);
  console.log(`   Accessibility: ${avgAccessibility.toFixed(0)}/100`);
  console.log(`   Best Practices: ${avgBestPractices.toFixed(0)}/100`);

  process.exit(0);
}

main().catch(error => {
  console.error('Fatal error:', error);
  process.exit(1);
});
