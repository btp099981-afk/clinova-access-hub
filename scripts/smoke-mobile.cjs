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

    // Drawer, mobile account access, and in-drawer search.
    await page.locator('#cvMenuToggle').click();
    await page.locator('#cvSidebar.open').waitFor({ state: 'visible' });
    await page.locator('#cvDrawerSearch').waitFor({ state: 'visible' });
    await page.locator('#cvMobileAccount').waitFor({ state: 'visible' });
    await page.locator('#cvDrawerSearch').fill('cardiology');
    await page.locator('#cvDrawerSearch').press('Enter');
    await page.locator('#cvGlobalSearchResults').waitFor({ state: 'visible' });
    await page.locator('#cvSidebar:not(.open)').waitFor({ state: 'visible' });
    const drawerSearch = await page.evaluate(() => ({
      activePage: document.querySelector('.page.active')?.id,
      resultsVisible: !document.getElementById('cvGlobalSearchResults')?.hidden
    }));
    if (drawerSearch.activePage !== 'page-home' || !drawerSearch.resultsVisible) {
      throw new Error('Drawer search did not show inline results on the current page: ' + JSON.stringify(drawerSearch));
    }

    // The notification bell must open a real, accessible updates panel.
    await page.locator('.cv-notification').click();
    await page.locator('#cvNotifyOverlay').waitFor({ state: 'visible' });
    const notifyText = await page.locator('#cvNotifyOverlay').innerText();
    if (!notifyText.includes('Sign in to view') && !notifyText.includes('Recent updates')) {
      throw new Error('Notification panel did not render expected content.');
    }
    await page.locator('#cvNotifyOverlay [data-close]').click();
    await page.locator('#cvNotifyOverlay').waitFor({ state: 'detached' });

    // Mobile account entry opens the sign-in modal from the drawer.
    await page.locator('#cvMenuToggle').click();
    await page.locator('#cvSidebar.open').waitFor({ state: 'visible' });
    await page.locator('#cvMobileAccount').click();
    await page.locator('#authModal:not(.hidden)').waitFor({ state: 'visible' });
    await page.locator('#authModal .page-title button').click();
    await page.locator('#authModal.hidden').waitFor({ state: 'attached' });

    // Verify account controls in a true desktop context; guests should see Sign in, not a private profile menu.
    const desktopProfilePage = await browser.newPage({ viewport: { width: 1280, height: 900 } });
    await desktopProfilePage.goto('http://127.0.0.1:8000/', { waitUntil: 'domcontentloaded' });
    const profileVisible = await desktopProfilePage.locator('#userChip').isVisible();
    if (profileVisible) {
      await desktopProfilePage.locator('#userChip').click();
      await desktopProfilePage.locator('#cvProfileMenu:not([hidden])').waitFor({ state: 'visible' });
      const profileText = await desktopProfilePage.locator('#cvProfileMenu').innerText();
      if (!profileText.includes('My learning progress') || !profileText.includes('My purchases')) {
        throw new Error('Account profile menu is missing expected actions.');
      }
    }
    await desktopProfilePage.close();

    // Theme toggle changes the actual document theme.
    const themeBefore = await page.locator('html').getAttribute('data-theme');
    await page.locator('.cv-theme-toggle').click();
    const themeAfter = await page.locator('html').getAttribute('data-theme');
    if (themeBefore === themeAfter) {
      throw new Error('Theme toggle did not change the page appearance.');
    }

    // Navigate to PlayLab and verify readable card headings.
    await page.locator('#cvMenuToggle').click();
    await page.locator('#cvSidebar .navitem[data-page="playlab"]').click();
    await page.locator('#page-playlab.page.active').waitFor({ state: 'visible' });
    await page.locator('#cvSidebar:not(.open)').waitFor({ state: 'visible' });
    const headingColor = await page.locator('#page-playlab .pl-card h3').first()
      .evaluate(el => getComputedStyle(el).color);
    if (headingColor !== 'rgb(255, 255, 255)') {
      throw new Error('PlayLab card heading contrast is not the expected white: ' + headingColor);
    }

    // Bloodstream Runner must initialise its canvas, respond to Start, and reset cleanly.
    await page.locator('#cvBloodGameCanvas').waitFor({ state: 'visible' });
    const bloodCanvas = await page.locator('#cvBloodGameCanvas').evaluate(el => ({
      width: el.width,
      height: el.height,
      cssWidth: Math.round(el.getBoundingClientRect().width)
    }));
    if (bloodCanvas.width < 100 || bloodCanvas.height < 100 || bloodCanvas.cssWidth < 100) {
      throw new Error('Bloodstream Runner canvas did not initialise at a usable size: ' + JSON.stringify(bloodCanvas));
    }
    await page.locator('#cvBloodStart').click();
    await page.waitForFunction(() => Number(document.getElementById('cvBloodScore')?.textContent || 0) > 0, null, { timeout: 5000 });
    await page.locator('#page-playlab button[onclick="cvBloodReset()"]').click();
    if (await page.locator('#cvBloodScore').innerText() !== '0' ||
        await page.locator('#cvBloodOxygen').innerText() !== '0' ||
        await page.locator('#cvBloodLevel').innerText() !== '1') {
      throw new Error('Bloodstream Runner did not reset its score, oxygen, and level.');
    }
    const bloodHelp = await page.locator('#cvBloodHelp').innerText();
    if (!bloodHelp.toLowerCase().includes('ready')) {
      throw new Error('Bloodstream Runner reset guidance is missing: ' + bloodHelp);
    }

    // Exercise the layout at common phone, tablet, laptop, and desktop widths.
    // This catches horizontal page overflow rather than relying only on CSS breakpoint presence.
    const responsiveWidths = [320, 360, 375, 390, 430, 600, 768, 820, 900, 1024, 1280, 1440, 1920];
    const responsiveResults = [];
    for (const width of responsiveWidths) {
      await page.setViewportSize({ width, height: 900 });
      await page.waitForTimeout(60);
      const metrics = await page.evaluate(() => ({
        viewport: window.innerWidth,
        document: document.documentElement.scrollWidth,
        body: document.body.scrollWidth,
        activePage: document.querySelector('.page.active')?.id || null,
        menuToggleVisible: !!document.querySelector('#cvMenuToggle') &&
          getComputedStyle(document.querySelector('#cvMenuToggle')).display !== 'none'
      }));
      const overflow = Math.max(metrics.document, metrics.body) - metrics.viewport;
      if (overflow > 3) {
        throw new Error('Horizontal overflow at ' + width + 'px: ' + JSON.stringify(metrics));
      }
      if (width <= 900 && !metrics.menuToggleVisible) {
        throw new Error('Mobile/tablet menu toggle is hidden at ' + width + 'px.');
      }
      responsiveResults.push(width + 'px');
    }

    // Check the reference-style home hero and specialty cards at narrow and wide widths.
    await page.setViewportSize({ width: 390, height: 844 });
    await page.locator('#cvMenuToggle').click();
    await page.locator('#cvSidebar .navitem[data-page="home"]').click();
    await page.locator('#page-home.page.active').waitFor({ state: 'visible' });
    for (const width of [320, 390, 768, 1024, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      await page.waitForTimeout(60);
      const homeMetrics = await page.evaluate(() => {
        const hero = document.querySelector('#page-home .cvh2-hero');
        const specialties = document.querySelector('#page-home .cvh2-sp-grid, #page-home .cvh2-sp');
        const rect = el => el ? {
          left: Math.round(el.getBoundingClientRect().left),
          right: Math.round(el.getBoundingClientRect().right),
          width: Math.round(el.getBoundingClientRect().width)
        } : null;
        return {
          viewport: window.innerWidth,
          documentWidth: document.documentElement.scrollWidth,
          hero: rect(hero),
          specialties: rect(specialties)
        };
      });
      if (homeMetrics.documentWidth - width > 3) {
        throw new Error('Home page overflows at ' + width + 'px: ' + JSON.stringify(homeMetrics));
      }
      if (!homeMetrics.hero || homeMetrics.hero.width <= 0) {
        throw new Error('Reference-style home hero is not visible at ' + width + 'px.');
      }
    }
    await page.setViewportSize({ width: 390, height: 844 });
    // PWA metadata and offline shell registration must be available on mobile.
    await page.waitForFunction(() => !!window.cvOfflineReady || !!window.cvOfflineError, null, { timeout: 12000 });
    const pwa = await page.evaluate(async () => {
      const link = document.querySelector('link[rel="manifest"]');
      const response = await fetch('./manifest.webmanifest');
      const manifest = response.ok ? await response.json() : null;
      const registration = await navigator.serviceWorker.getRegistration();
      return {
        manifestLinked: !!link,
        manifestOK: response.ok,
        appName: manifest?.short_name,
        standalone: manifest?.display === 'standalone',
        serviceWorkerRegistered: !!registration,
        serviceWorkerScope: registration?.scope || null,
        serviceWorkerError: window.cvOfflineError || null,
        serviceWorkerReady: !!window.cvOfflineReady
      };
    });
    if (!pwa.manifestLinked || !pwa.manifestOK || pwa.appName !== 'Clinova' || !pwa.standalone) {
      throw new Error('PWA manifest failed validation: ' + JSON.stringify(pwa));
    }
    if (!pwa.serviceWorkerRegistered || !pwa.serviceWorkerReady) {
      throw new Error('Clinova offline service worker was not ready: ' + JSON.stringify(pwa));
    }

    if (pageErrors.length) {
      throw new Error('Uncaught browser errors: ' + pageErrors.join(' | '));
    }
    console.log('PASS: mobile drawer, account access, global search routing, notifications, theme toggle, PlayLab contrast, responsive width, PWA manifest, offline service worker registration, and no uncaught JS errors.');
  } finally {
    await browser.close();
  }
})().catch(error => {
  console.error(error);
  process.exit(1);
});
