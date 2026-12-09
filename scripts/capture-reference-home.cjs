const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch({ headless: true });
  const viewports = [
    { name: 'desktop-reference', width: 1672, height: 941 },
    { name: 'desktop-standard', width: 1366, height: 768 },
    { name: 'tablet', width: 768, height: 1024 },
    { name: 'mobile', width: 390, height: 844 },
    { name: 'mobile-compact', width: 360, height: 800 }
  ];
  const errors = [];
  for (const viewport of viewports) {
    const page = await browser.newPage({ viewport: { width: viewport.width, height: viewport.height }, deviceScaleFactor: 1 });
    page.on('pageerror', e => errors.push(viewport.name + ': ' + e.message));
    await page.goto('http://127.0.0.1:8000/', { waitUntil: 'networkidle', timeout: 45000 }).catch(async () => {
      await page.goto('http://127.0.0.1:8000/', { waitUntil: 'domcontentloaded' });
    });
    await page.locator('#page-home').waitFor({ state: 'visible' });
    await page.locator('#cv-home-v3 .v3-hero').waitFor({ state: 'visible' });
    if (viewport.name === 'desktop-reference') {
      const diagnostics = await page.evaluate(() => {
        const ids = ['cv-home-v3', 'cv-reference-home', 'page-home'];
        return Object.fromEntries(ids.map(id => {
          const el = document.getElementById(id);
          const cs = el ? getComputedStyle(el) : null;
          const r = el ? el.getBoundingClientRect() : null;
          return [id, { exists: !!el, display: cs?.display, visibility: cs?.visibility,
            rect: r ? { x: Math.round(r.x), y: Math.round(r.y), width: Math.round(r.width), height: Math.round(r.height) } : null }];
        }));
      });
      console.log('VISUAL DOM DIAGNOSTICS: ' + JSON.stringify(diagnostics));
    }
    await page.screenshot({ path: 'artifacts/clinova-' + viewport.name + '.png', animations: 'disabled', fullPage: false });
    await page.close();
  }
  await browser.close();
  if (errors.length) throw new Error('Browser errors: ' + errors.join(' | '));
  console.log('Captured 5 viewport screenshots: ' + viewports.map(v => v.name).join(', '));
})().catch(e => { console.error(e); process.exit(1); });
