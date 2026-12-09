const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  const errors = [];
  const audioRestStatuses = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('response', r => { if (r.url().includes('/rest/v1/clinova_audio_tracks')) { audioRestStatuses.push(r.status()); console.log('AUDIO REST', r.status(), r.url()); } });
  page.on('requestfailed', r => { if (r.url().includes('/rest/v1/clinova_audio_tracks')) console.log('AUDIO REST FAILED', r.url(), r.failure()?.errorText); });
  try {
    await page.goto('http://127.0.0.1:8000/', { waitUntil: 'domcontentloaded' });
    if (!(await page.title()).includes('Clinova')) throw new Error('Stitch title is not active.');
    // Verify persistent quick actions and the opt-in original ambient soundtrack.
    await page.locator('#clinova-quick-dock').waitFor({ state: 'visible' });
    const gamesShortcut = page.locator('#clinova-games-shortcut');
    if (await gamesShortcut.getAttribute('href') !== './app.html#playlab') throw new Error('Games shortcut does not route to PlayLab.');
    const musicButton = page.locator('#clinova-music-toggle');
    await musicButton.waitFor({ state: 'visible' });
    await page.waitForFunction(() => !!document.querySelector('#clinova-music-toggle')?.title, null, { timeout: 15000 });
    const homeMusicState = await musicButton.evaluate(el => ({title:el.title,label:document.querySelector('#clinova-music-label')?.textContent}));
    if (homeMusicState.title !== 'Educational song') throw new Error('Homepage music track did not load: '+JSON.stringify(homeMusicState));
    if (!audioRestStatuses.includes(200)) throw new Error('Homepage Supabase audio metadata request did not return HTTP 200: '+JSON.stringify(audioRestStatuses));
    // Regression test the public-read RLS policies that previously called admin-only helpers.
    const publicReadChecks = await page.evaluate(async () => {
      const key = 'sb_publishable_kJ6O_mxOaM-EYkoh96UnJQ_eDpE1i_J';
      const tables = ['clinova_announcements','clinova_audio_tracks','clinova_product_reviews','clinova_social_posts'];
      const results = [];
      for (const table of tables) {
        const response = await fetch('https://ovuorbmfyzunjibnnmoh.supabase.co/rest/v1/'+table+'?select=*&limit=1', {
          headers: { apikey: key, Authorization: 'Bearer '+key }
        });
        results.push({table,status:response.status});
      }
      return results;
    });
    const deniedPublicReads = publicReadChecks.filter(x => x.status !== 200);
    if (deniedPublicReads.length) throw new Error('Public-read RLS regression: '+JSON.stringify(deniedPublicReads));
    // Stub media playback in CI; the configured public MP3 object is checked separately in Supabase.
    await page.evaluate(() => { HTMLMediaElement.prototype.play = function(){ return Promise.resolve(); }; });
    if (await musicButton.getAttribute('aria-pressed') !== 'false') throw new Error('Music must not autoplay.');
    await musicButton.click();
    await page.waitForFunction(() => document.querySelector('#clinova-music-toggle')?.getAttribute('aria-pressed') === 'true');
    await musicButton.click();
    await page.waitForFunction(() => document.querySelector('#clinova-music-toggle')?.getAttribute('aria-pressed') === 'false');
    audioRestStatuses.length = 0;
    await gamesShortcut.click();
    await page.waitForURL('**/app.html#playlab');
    await page.locator('#clinova-quick-dock').waitFor({ state: 'visible' });
    await page.locator('#clinova-games-shortcut').waitFor({ state: 'visible' });
    await page.locator('#clinova-music-toggle').waitFor({ state: 'visible' });
    // The same database-backed track must load inside the learning application.
    await page.waitForFunction(() => !!document.querySelector('#clinova-music-toggle')?.title, null, { timeout: 15000 });
    const appMusicState = await page.locator('#clinova-music-toggle').evaluate(el => ({title:el.title,label:document.querySelector('#clinova-music-label')?.textContent}));
    if (appMusicState.title !== 'Educational song') throw new Error('Learning app music track did not load: '+JSON.stringify(appMusicState));
    if (!audioRestStatuses.includes(200)) throw new Error('Learning app Supabase audio metadata request did not return HTTP 200: '+JSON.stringify(audioRestStatuses));
    await page.evaluate(() => { HTMLMediaElement.prototype.play = function(){ return Promise.resolve(); }; });
    // The same controls must remain usable inside the learning application.
    await page.locator('#clinova-music-toggle').click();
    await page.waitForFunction(() => document.querySelector('#clinova-music-toggle')?.getAttribute('aria-pressed') === 'true');
    await page.locator('#clinova-music-toggle').click();
    await page.waitForFunction(() => document.querySelector('#clinova-music-toggle')?.getAttribute('aria-pressed') === 'false');
    await page.goto('http://127.0.0.1:8000/', { waitUntil: 'domcontentloaded' });
    await page.locator('#mobile-menu-btn').waitFor({ state: 'visible' });
    await page.locator('#sidebar').waitFor({ state: 'attached' });
    await page.locator('#mobile-menu-btn').click();
    await page.locator('#sidebar.open').waitFor({ state: 'visible' });
    await page.locator('#clinova-mobile-backdrop.show').waitFor({ state: 'visible' });
    const courseLink = page.locator('#sidebar a[href="./app.html#courses"]');
    await courseLink.waitFor({ state: 'visible' });
    await courseLink.click();
    await page.waitForURL('**/app.html#courses');
    await page.locator('#page-courses.active').waitFor({ state: 'visible' });
    if (!(await page.locator('.clinova-return-bar a').count())) throw new Error('Return link to Stitch homepage is missing.');
    await page.goto('http://127.0.0.1:8000/app.html#auth', { waitUntil: 'domcontentloaded' });
    await page.locator('#authModal:not(.hidden)').waitFor({ state: 'visible' });
    await page.locator('#authModal button[onclick="closeAuth()"]', { hasText: '✕' }).click();
    await page.locator('#authModal.hidden').waitFor({ state: 'attached' });
    // A recovery callback must expose both password fields, even after the page restores an existing session.
    await page.goto('http://127.0.0.1:8000/app.html#type=recovery', { waitUntil: 'domcontentloaded' });
    await page.locator('#authRecoveryMode:not(.hidden)').waitFor({ state: 'visible', timeout: 10000 });
    await page.locator('#newPassword').waitFor({ state: 'visible' });
    await page.locator('#confirmNewPassword').waitFor({ state: 'visible' });
    // Check the learning application itself at common mobile, tablet and desktop widths.
    const appWidths = [320,360,390,430,600,768,900,1024,1280,1440,1920];
    for (const width of appWidths) {
      await page.setViewportSize({ width, height: 900 });
      await page.waitForTimeout(35);
      const metrics = await page.evaluate(() => ({viewport:innerWidth,document:document.documentElement.scrollWidth,body:document.body.scrollWidth}));
      if (Math.max(metrics.document,metrics.body)-width>3) throw new Error('Learning app horizontal overflow at '+width+'px: '+JSON.stringify(metrics));
    }
    await page.goto('http://127.0.0.1:8000/', { waitUntil: 'domcontentloaded' });
    const widths = [320,360,375,390,430,600,700,768,820,900,1023,1024,1100,1280,1440,1920];
    for (const width of widths) {
      await page.setViewportSize({ width, height: 900 });
      await page.waitForTimeout(40);
      const metrics = await page.evaluate(() => ({
        viewport: innerWidth,
        document: document.documentElement.scrollWidth,
        body: document.body.scrollWidth,
        menuDisplay: getComputedStyle(document.querySelector('#mobile-menu-btn')).display,
        sidebarDisplay: getComputedStyle(document.querySelector('#sidebar')).display
      }));
      if (Math.max(metrics.document, metrics.body) - width > 3) throw new Error('Horizontal overflow at '+width+'px: '+JSON.stringify(metrics));
      if (width < 1024 && metrics.menuDisplay === 'none') throw new Error('Mobile menu hidden at '+width+'px.');
      if (width >= 1024 && metrics.sidebarDisplay === 'none') throw new Error('Desktop sidebar hidden at '+width+'px.');
    }
    const pwa = await page.evaluate(async()=>({manifest:!!document.querySelector('link[rel="manifest"]'),registered:!!(await navigator.serviceWorker.getRegistration())}));
    if(!pwa.manifest)throw new Error('PWA manifest link missing.');
    if(errors.length)throw new Error('Browser errors: '+errors.join(' | '));
    console.log('PASS: Stitch homepage, responsive drawer, connected learning routes, legacy Supabase auth modal, return navigation, widths 320–1920px and PWA manifest.');
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exit(1)});
