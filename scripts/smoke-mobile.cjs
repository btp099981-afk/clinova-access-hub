const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 1,
    isMobile: true,
    hasTouch: true
  });
  const pageErrors = [];
  page.on('pageerror', error => pageErrors.push(error.message));

  try {
    await page.goto('http://127.0.0.1:8000/', { waitUntil: 'domcontentloaded' });
    await page.locator('#cvMenuToggle').waitFor({ state: 'visible' });
    await page.locator('#cvMenuToggle').click();
    await page.locator('#cvSidebar.open').waitFor({ state: 'visible' });

    await page.locator('#cvSidebar .navitem[data-page="playlab"]').click();
    await page.locator('#page-playlab.page.active').waitFor({ state: 'visible' });
    await page.locator('#cvSidebar:not(.open)').waitFor({ state: 'visible' });

    const headingColor = await page.locator('#page-playlab .pl-card h3').first()
      .evaluate(el => getComputedStyle(el).color);
    if (headingColor !== 'rgb(255, 255, 255)') {
      throw new Error('PlayLab card heading contrast is not the expected white: ' + headingColor);
    }
    if (pageErrors.length) {
      throw new Error('Uncaught browser errors: ' + pageErrors.join(' | '));
    }
    console.log('PASS: mobile menu opens, navigation changes page, drawer closes, PlayLab headings remain readable, no uncaught JS errors.');
  } finally {
    await browser.close();
  }
})().catch(error => {
  console.error(error);
  process.exit(1);
});
