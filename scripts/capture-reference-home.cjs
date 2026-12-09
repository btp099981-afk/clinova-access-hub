const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1642, height: 909 }, deviceScaleFactor: 1 });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.goto('http://127.0.0.1:8000/', { waitUntil: 'networkidle', timeout: 45000 }).catch(async () => {
    await page.goto('http://127.0.0.1:8000/', { waitUntil: 'domcontentloaded' });
  });
  await page.locator('#page-home').waitFor({ state: 'visible' });
  await page.locator('#cv-home-v3 .v3-hero').waitFor({ state: 'visible' });
  await page.screenshot({ path: 'artifacts/clinova-candidate-1642x909.png', animations: 'disabled' });
  await browser.close();
  if (errors.length) throw new Error('Browser errors: ' + errors.join(' | '));
  console.log('Captured candidate screenshot at 1642x909.');
})().catch(e => { console.error(e); process.exit(1); });
