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
    await page.locator('#page-explore.page.active').waitFor({ state: 'visible' });
    await page.waitForFunction(
      () => document.getElementById('cxSearch')?.value === 'cardiology',
      { timeout: 7000 }
    );
    await page.locator('#cvSidebar:not(.open)').waitFor({ state: 'visible' });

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

    // The profile dropdown is intentionally hidden on phones; verify it at desktop width.
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.locator('#userChip').click();
    await page.locator('#cvProfileMenu:not([hidden])').waitFor({ state: 'visible' });
    const profileText = await page.locator('#cvProfileMenu').innerText();
    if (!profileText.includes('My learning progress') || !profileText.includes('My purchases')) {
      throw new Error('Account profile menu is missing expected actions.');
    }
    await page.locator('#cvProfileMenu [role="menuitem"]').filter({ hasText: 'My learning progress' }).click();
    await page.locator('#page-dashboard.page.active').waitFor({ state: 'visible' });
    await page.locator('#cvProfileMenu[hidden]').waitFor({ state: 'attached' });
    await page.setViewportSize({ width: 390, height: 844 });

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

    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    if (overflow > 3) {
      throw new Error('Unexpected horizontal overflow on 390px viewport: ' + overflow + 'px');
    }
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
