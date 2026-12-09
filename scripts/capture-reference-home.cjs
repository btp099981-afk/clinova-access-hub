const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const viewports = [
    { name: 'desktop-reference', width: 1672, height: 941, expected: 'reference' },
    { name: 'desktop-standard', width: 1366, height: 768, expected: 'reference' },
    { name: 'tablet', width: 768, height: 1024, expected: 'v3' },
    { name: 'mobile', width: 390, height: 844, expected: 'v3' },
    { name: 'mobile-compact', width: 360, height: 800, expected: 'v3' }
  ];
  const errors = [];
  for (const viewport of viewports) {
    const page = await browser.newPage({
      viewport: { width: viewport.width, height: viewport.height },
      deviceScaleFactor: 1
    });
    page.on('pageerror', e => errors.push(viewport.name + ': ' + e.message));
    await page.goto('http://127.0.0.1:8000/', { waitUntil: 'networkidle', timeout: 45000 }).catch(async () => {
      await page.goto('http://127.0.0.1:8000/', { waitUntil: 'domcontentloaded' });
    });
    await page.locator('#page-home').waitFor({ state: 'visible' });
    await page.evaluate(() => document.fonts?.ready);
    const diagnostics = await page.evaluate(() => {
      const read = selector => {
        const el = document.querySelector(selector);
        if (!el) return { exists: false, visible: false, rect: null };
        const cs = getComputedStyle(el), r = el.getBoundingClientRect();
        return {
          exists: true,
          visible: cs.display !== 'none' && cs.visibility !== 'hidden' && r.width > 0 && r.height > 0,
          display: cs.display,
          rect: { x: Math.round(r.x), y: Math.round(r.y), width: Math.round(r.width), height: Math.round(r.height) }
        };
      };
      return {
        reference: read('#cv-reference-home'),
        v3: read('#cv-home-v3'),
        sidebar: read('#cvSidebar'),
        globalTopbar: read('body > .topbar'),
        referenceHero: read('#cv-reference-home .cvh2-hero'),
        v3Hero: read('#cv-home-v3 .v3-hero')
      };
    });
    const expectedVisible = viewport.expected === 'reference' ? diagnostics.reference.visible : diagnostics.v3.visible;
    const unexpectedVisible = viewport.expected === 'reference' ? diagnostics.v3.visible : diagnostics.reference.visible;
    if (!expectedVisible || unexpectedVisible) {
      throw new Error('Wrong homepage layer at ' + viewport.name + ': ' + JSON.stringify(diagnostics));
    }
    const hero = viewport.expected === 'reference' ? diagnostics.referenceHero : diagnostics.v3Hero;
    if (!hero.visible) throw new Error('Expected hero is not visible at ' + viewport.name + ': ' + JSON.stringify(diagnostics));
    if (viewport.name === 'desktop-reference') {
      console.log('REFERENCE DESKTOP GEOMETRY: ' + JSON.stringify(diagnostics));
    }
    await page.screenshot({
      path: 'artifacts/clinova-' + viewport.name + '.png',
      animations: 'disabled',
      fullPage: false
    });
    await page.close();
  }
  await browser.close();
  if (errors.length) throw new Error('Browser errors: ' + errors.join(' | '));
  console.log('PASS: captured 5 viewports with the correct homepage generation active at each breakpoint.');
})().catch(e => { console.error(e); process.exit(1); });
