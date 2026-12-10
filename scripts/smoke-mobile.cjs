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
    const homeFrame = page.frameLocator('#clinovaApprovedHomeFrame');
    await homeFrame.locator('#mobile-menu-btn').waitFor({ state: 'visible' });
    await homeFrame.locator('footer').waitFor({ state: 'visible' });
    await page.locator('#cvGlobalAudioPlayer').waitFor({ state: 'visible', timeout: 10000 });
    await page.locator('#cvGlobalAudioToggle').waitFor({ state: 'visible' });
    await page.locator('#cvGlobalAudioNext').waitFor({ state: 'visible' });
    await page.locator('#cvGlobalAudioShuffle').click();
    const shuffleEnabled = await page.locator('#cvGlobalAudioShuffle').evaluate(el => el.classList.contains('active'));
    if (!shuffleEnabled) throw new Error('Music shuffle control did not activate.');
    await page.locator('#cvGlobalAudioMinimize').click();
    const audioMinimized = await page.locator('#cvGlobalAudioPlayer').evaluate(el => el.classList.contains('minimized'));
    if (!audioMinimized) throw new Error('Music player did not minimize.');
    await page.locator('#cvGlobalAudioMinimize').click();
    const audioRestored = await page.locator('#cvGlobalAudioPlayer').evaluate(el => !el.classList.contains('minimized'));
    if (!audioRestored) throw new Error('Music player did not expand.');
    await page.waitForFunction(() => {
      const frame = document.getElementById('clinovaApprovedHomeFrame');
      const doc = frame?.contentDocument;
      return !!doc && [...doc.querySelectorAll('h2')].some(el => el.textContent.includes('مساعد Clinova للدراسة'));
    }, null, { timeout: 7000 });
    const homeTruth = await homeFrame.locator('body').innerText();
    if (homeTruth.includes('+1000') || homeTruth.includes('+50') ||
        homeTruth.includes('Google Play') || homeTruth.includes('مساعد Clinova الذكي')) {
      throw new Error('Approved homepage still displays unverified demo claims.');
    }
    const notificationBadgeVisible = await homeFrame.locator('button[aria-label="الإشعارات"] .absolute').isVisible().catch(() => false);
    if (notificationBadgeVisible) throw new Error('Demo notification count is still visible.');
    await page.waitForFunction(() => {
      const frame = document.getElementById('clinovaApprovedHomeFrame');
      const values = frame?.contentDocument?.querySelectorAll('footer .leading-tight > div.font-display');
      return values && values[0]?.textContent.startsWith('+') && values[1]?.textContent.startsWith('+');
    }, null, { timeout: 12000 });
    await page.waitForFunction(() => {
      return typeof cvHealthNewsState !== 'undefined' && cvHealthNewsState.articles.length > 0;
    }, null, { timeout: 22000 });
    const liveNewsCheck = await page.evaluate(() => ({
      articleCount: cvHealthNewsState.articles.length,
      sourceCount: cvHealthNewsState.sources.length,
      sourceNames: cvHealthNewsState.sources.map(source => source.source)
    }));
    if (liveNewsCheck.articleCount < 1 || liveNewsCheck.sourceCount < 1) {
      throw new Error('Health news did not return verified live headlines: ' + JSON.stringify(liveNewsCheck));
    }

    // The approved Stitch homepage owns its mobile drawer and routes into the authenticated app.
    await homeFrame.locator('#mobile-menu-btn').click();
    await homeFrame.locator('#sidebar.cv-home-mobile-open:not(.hidden)').waitFor({ state: 'visible' });
    const stitchDrawerVisible = await homeFrame.locator('#sidebar').evaluate(el => getComputedStyle(el).display !== 'none');
    if (!stitchDrawerVisible) throw new Error('Approved Stitch mobile drawer did not open.');
    await homeFrame.locator('a[href="#courses"]').click();
    await page.locator('#page-courses.page.active').waitFor({ state: 'visible' });
    await page.evaluate(() => go('home'));
    await homeFrame.locator('#mobile-menu-btn').click();
    await homeFrame.locator('a[href="#games"]').click();
    await page.locator('#page-playlab.page.active').waitFor({ state: 'visible' });
    await page.evaluate(() => go('home'));

    // The notification control is bridged to Clinova's real updates panel; no demo count is shown.
    await homeFrame.locator('button[aria-label="الإشعارات"]').click();
    await page.locator('#cvNotifyOverlay').waitFor({ state: 'visible' });
    const notifyText = await page.locator('#cvNotifyOverlay').innerText();
    if (!notifyText.includes('Sign in to view') && !notifyText.includes('Recent updates')) {
      throw new Error('Notification panel did not render expected content.');
    }
    await page.locator('#cvNotifyOverlay [data-close]').click();
    await page.locator('#cvNotifyOverlay').waitFor({ state: 'detached' });

    // Account entry in the Stitch header opens Supabase sign-in for guests.
    await homeFrame.locator('button[aria-label="حسابي"]').click();
    await page.locator('#authModal:not(.hidden)').waitFor({ state: 'visible' });
    await page.locator('#authModal .page-title button').click();
    await page.locator('#authModal.hidden').waitFor({ state: 'attached' });

    // Homepage search routes into the real catalogue search instead of a dead anchor.
    const homeSearch = homeFrame.locator('input[type="search"]');
    await homeSearch.fill('cardiology');
    await homeSearch.press('Enter');
    await page.locator('#page-discover.page.active').waitFor({ state: 'visible' });
    const searchState = await page.evaluate(() => ({
      activePage: document.querySelector('.page.active')?.id,
      searchValue: document.getElementById('productSearch')?.value
    }));
    if (searchState.activePage !== 'page-discover' || searchState.searchValue !== 'cardiology') {
      throw new Error('Stitch homepage search did not reach the live catalogue: ' + JSON.stringify(searchState));
    }

    // Verify the existing account menu on a non-home app route where the app chrome is visible.
    const desktopProfilePage = await browser.newPage({ viewport: { width: 1280, height: 900 } });
    await desktopProfilePage.goto('http://127.0.0.1:8000/', { waitUntil: 'domcontentloaded' });
    await desktopProfilePage.evaluate(() => go('discover'));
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

    await page.evaluate(() => go('discover'));

    // Theme toggle changes the actual document theme.
    const themeBefore = await page.locator('html').getAttribute('data-theme');
    await page.locator('.cv-theme-toggle').click();
    const themeAfter = await page.locator('html').getAttribute('data-theme');
    if (themeBefore === themeAfter) {
      throw new Error('Theme toggle did not change the page appearance.');
    }

    // The new internal routes exist and administrator access is denied to a guest.
    await page.evaluate(() => go('health-news'));
    await page.locator('#page-health-news.page.active').waitFor({ state: 'visible' });
    await page.locator('#cvHealthNewsSearch').waitFor({ state: 'visible' });
    await page.locator('#cvHealthNewsSource').selectOption('nih.gov');
    await page.evaluate(() => go('student-dashboard'));
    await page.locator('#page-student-dashboard.page.active').waitFor({ state: 'visible' });
    await page.evaluate(() => go('onboarding'));
    await page.locator('#page-onboarding.page.active').waitFor({ state: 'visible' });
    await page.evaluate(() => go('settings'));
    await page.locator('#page-settings.page.active').waitFor({ state: 'visible' });
    const feedbackDisciplineMap = await page.evaluate(() => [
      cvFeedbackDiscipline('Radiography & Imaging'),
      cvFeedbackDiscipline('Other Health Profession')
    ]);
    if (feedbackDisciplineMap[0] !== 'Radiography' || feedbackDisciplineMap[1] !== 'Other') {
      throw new Error('Feedback discipline mapping does not match Supabase constraints.');
    }
    await page.evaluate(() => go('dashboard'));
    await page.locator('#page-student-dashboard.page.active').waitFor({ state: 'visible' });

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

    // Flashcards active-recall guide: ensure all three learning steps render responsively.
    await page.evaluate(() => go('flashcards'));
    const flashIntro = await page.locator('#page-flashcards .cv-flash-intro').evaluate(el => ({
      title: el.querySelector('#cvFlashIntroTitle')?.textContent.trim(),
      steps: [...el.querySelectorAll('.cv-flash-steps > div')].map(x => x.querySelector('b')?.textContent.trim()),
      columns: getComputedStyle(el.querySelector('.cv-flash-steps')).gridTemplateColumns.split(' ').length
    }));
    if (!flashIntro.title || flashIntro.steps.length !== 3 ||
        flashIntro.steps.join('|') !== 'Think first|Reveal & learn|Rate recall' ||
        flashIntro.columns !== 3) {
      throw new Error('Flashcards active-recall guide failed: ' + JSON.stringify(flashIntro));
    }

    // Admin visual editor preview uses safe DOM rendering and rejects unsafe URL schemes.
    const visualEditor = await page.evaluate(() => {
      // Isolate the preview fixture from the real (possibly hidden) admin editor DOM.
      const ids = ['cvVisualPreview', 'cvVisualUrl', 'cvVisualAlt', 'cvVisualCaption'];
      const originals = ids.map(id => document.getElementById(id));
      originals.forEach(node => node?.remove());
      const host = document.createElement('div'); host.id = 'cvVisualPreview';
      const url = document.createElement('input'); url.id = 'cvVisualUrl'; url.value = 'https://example.org/teaching.svg';
      const alt = document.createElement('input'); alt.id = 'cvVisualAlt'; alt.value = 'Anatomical teaching diagram';
      const caption = document.createElement('input'); caption.id = 'cvVisualCaption'; caption.value = 'Clinical anatomy overview';
      document.body.append(host, url, alt, caption); cvVisualPreview();
      const image = host.querySelector('img');
      const valid = !!image && image.src === url.value && image.alt === alt.value && host.textContent.includes(caption.value);
      url.value = 'javascript:alert(1)'; cvVisualPreview();
      const unsafeRejected = !host.querySelector('img') && host.textContent.includes('valid HTTPS');
      host.remove(); url.remove(); alt.remove(); caption.remove();
      originals.forEach(node => { if (node) document.body.append(node); });
      return { valid, unsafeRejected, hasRemoveAction: typeof cvVisualRemoveImage === 'function' };
    });
    if (!visualEditor.valid || !visualEditor.unsafeRejected || !visualEditor.hasRemoveAction) {
      throw new Error('Flashcard visual editor preview or URL safety failed: ' + JSON.stringify(visualEditor));
    }

    // Flashcard reader must contain an optional visual slot and keep long answers inside the card.
    const flashReader = await page.evaluate(() => ({
      visual: !!document.querySelector('#page-flashcards #cardVisual img#cardVisualImage'),
      answer: !!document.querySelector('#page-flashcards #cardAnswer'),
      readerOverflow: getComputedStyle(document.querySelector('#page-flashcards .face.back')).overflowY
    }));
    if (!flashReader.visual || !flashReader.answer || flashReader.readerOverflow !== 'auto') {
      throw new Error('Flashcard visual/readability layout failed: ' + JSON.stringify(flashReader));
    }

    // The administrator visual studio must be present and its data operations wired.
    const visualStudio = await page.evaluate(() => ({
      panel: !!document.querySelector('#cvFlashcardVisualAdmin'),
      deck: !!document.querySelector('#cvVisualDeck'),
      card: !!document.querySelector('#cvVisualCard'),
      imageUrl: !!document.querySelector('#cvVisualUrl'),
      alt: !!document.querySelector('#cvVisualAlt'),
      caption: !!document.querySelector('#cvVisualCaption'),
      prompt: !!document.querySelector('#cvVisualPrompt'),
      loadDecks: typeof window.cvVisualLoadDecks === 'function',
      loadCards: typeof window.cvVisualLoadCards === 'function',
      loadCard: typeof window.cvVisualLoadCard === 'function',
      save: typeof window.cvVisualSaveCard === 'function',
      clear: typeof window.cvVisualClearFields === 'function'
    }));
    if (Object.values(visualStudio).some(value => value !== true)) {
      throw new Error('Administrator flashcard visual studio is incomplete: ' + JSON.stringify(visualStudio));
    }

    // A failed front-side medical image must not leave a broken-image icon or empty visual.
    const frontVisualFallback = await page.evaluate(() => {
      activeCards = [{ number: 1, front: 'Test visual question', back: 'Test answer', metadata: {
        image_url: 'https://example.invalid/missing-medical-image.png', image_caption: 'Test illustration'
      } }];
      cardIndex = 0;
      activeDeck = { total_cards: 1, product_code: 'TEST-001', deck_description: '' };
      renderCard();
      const img = document.querySelector('#cardVisualImage');
      if (typeof img.onerror !== 'function') return { handler: false };
      img.onerror();
      return {
        handler: true,
        imageHidden: img.classList.contains('hidden'),
        figureVisible: !document.querySelector('#cardVisual').classList.contains('hidden'),
        message: document.querySelector('#cardVisualCaption').textContent
      };
    });
    if (!frontVisualFallback.handler || !frontVisualFallback.imageHidden ||
        !frontVisualFallback.figureVisible || !frontVisualFallback.message.includes('Illustration unavailable')) {
      throw new Error('Flashcard front-image fallback failed: ' + JSON.stringify(frontVisualFallback));
    }

    // Admin flashcard visual editor is present and exposes the metadata-only fields.
    const visualEditorNavCheck = await page.evaluate(() => ({
      panel: !!document.querySelector('#cvFlashcardVisualAdmin'),
      deck: !!document.querySelector('#cvVisualDeck'),
      card: !!document.querySelector('#cvVisualCard'),
      url: !!document.querySelector('#cvVisualUrl'),
      alt: !!document.querySelector('#cvVisualAlt'),
      caption: !!document.querySelector('#cvVisualCaption'),
      prompt: !!document.querySelector('#cvVisualPrompt'),
      nav: [...document.querySelectorAll('.cv40-admin-nav button')].some(b => b.textContent.includes('Card visuals'))
    }));
    if (Object.values(visualEditorNavCheck).some(value => !value)) {
      throw new Error('Admin flashcard visual editor is missing a required control: ' + JSON.stringify(visualEditor));
    }

    // Clinical Training must expose all eight distinct, keyboard-accessible skill collections.
    await page.locator('#cvMenuToggle').click();
    await page.locator('#cvSidebar .navitem[data-page="training"]').click();
    await page.locator('#page-training.page.active').waitFor({ state: 'visible' });
    const trainingCards = await page.evaluate(() => {
      const cards = [...document.querySelectorAll('#page-training .cv-training-card')];
      const grid = document.querySelector('#page-training .cv-training-grid');
      return {
        count: cards.length,
        headings: cards.map(card => card.querySelector('h3')?.textContent.trim()),
        labels: cards.map(card => card.getAttribute('aria-label')),
        columns: getComputedStyle(grid).gridTemplateColumns.split(' ').length,
        allButtons: cards.every(card => card.tagName === 'BUTTON' && card.getAttribute('aria-label'))
      };
    });
    if (trainingCards.count !== 8 || trainingCards.columns !== 2 || !trainingCards.allButtons ||
        new Set(trainingCards.headings).size !== 8 || trainingCards.labels.some(label => !label)) {
      throw new Error('Clinical Training hub structure or mobile layout failed: ' + JSON.stringify(trainingCards));
    }
    // Assessments hub must expose four accessible practice pathways and adapt to screen size.
    await page.setViewportSize({ width: 390, height: 844 });
    await page.locator('#cvMenuToggle').click();
    await page.locator('#cvSidebar .navitem[data-page="practice"]').first().click();
    await page.locator('#page-practice.page.active').waitFor({ state: 'visible' });
    const assessmentCards = await page.evaluate(() => {
      const cards = [...document.querySelectorAll('#page-practice .cv-assessment-card')];
      const grid = document.querySelector('#page-practice .cv-assessment-grid');
      return {
        count: cards.length,
        headings: cards.map(card => card.querySelector('h3')?.textContent.trim()),
        labels: cards.map(card => card.getAttribute('aria-label')),
        columns: getComputedStyle(grid).gridTemplateColumns.split(' ').length,
        allButtons: cards.every(card => card.tagName === 'BUTTON' && card.getAttribute('aria-label'))
      };
    });
    if (assessmentCards.count !== 4 || assessmentCards.columns !== 2 || !assessmentCards.allButtons ||
        new Set(assessmentCards.headings).size !== 4 || assessmentCards.labels.some(label => !label)) {
      throw new Error('Assessments hub structure or mobile layout failed: ' + JSON.stringify(assessmentCards));
    }
    // Use a real desktop browser context; resizing an isMobile context does not
    // reliably emulate desktop CSS media queries.
    const desktopLayoutPage = await browser.newPage({ viewport: { width: 1280, height: 900 } });
    await desktopLayoutPage.goto('http://127.0.0.1:8000/', { waitUntil: 'domcontentloaded' });
    await desktopLayoutPage.evaluate(() => go('practice'));
    const assessmentDesktopColumns = await desktopLayoutPage.locator('#page-practice .cv-assessment-grid')
      .evaluate(el => getComputedStyle(el).gridTemplateColumns.split(' ').length);
    if (assessmentDesktopColumns !== 4) {
      throw new Error('Assessments desktop grid should show four columns, got ' + assessmentDesktopColumns);
    }
    await desktopLayoutPage.evaluate(() => go('training'));
    const trainingDesktopColumns = await desktopLayoutPage.locator('#page-training .cv-training-grid')
      .evaluate(el => getComputedStyle(el).gridTemplateColumns.split(' ').length);
    if (trainingDesktopColumns !== 4) {
      throw new Error('Clinical Training desktop grid should show four columns, got ' + trainingDesktopColumns);
    }
    await desktopLayoutPage.close();

    // Return to PlayLab before asserting its standalone Bloodstream Runner canvas.
    await page.setViewportSize({ width: 390, height: 844 });
    await page.locator('#cvMenuToggle').click();
    await page.locator('#cvSidebar .navitem[data-page="playlab"]').click();
    await page.locator('#page-playlab.page.active').waitFor({ state: 'visible' });
    await page.locator('#cvBloodGameCanvas').waitFor({ state: 'visible' });
    await page.locator('#cvBloodStart').click();
    const bloodCanvas = await page.locator('#cvBloodGameCanvas').evaluate(el => ({
      width: el.width,
      height: el.height,
      cssWidth: Math.round(el.getBoundingClientRect().width)
    }));
    if (bloodCanvas.width < 100 || bloodCanvas.height < 100 || bloodCanvas.cssWidth < 100) {
      throw new Error('Bloodstream Runner canvas did not initialise at a usable size: ' + JSON.stringify(bloodCanvas));
    }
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

    // PlayZone Number Merge must support keyboard moves, score merges and a true no-moves state.
    const numberMerge = await page.evaluate(() => {
      pzNumberGame();
      pzBoard = [2, 2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
      pzScore = 0;
      pzRender2048();
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }));
      const merged = { first: pzBoard[0], score: pzScore };
      pzBoard = [2, 4, 2, 4, 4, 2, 4, 2, 2, 4, 2, 4, 4, 2, 4, 2];
      const noMoves = !pz2048HasMoves();
      pzClear2048Input();
      return { ...merged, noMoves };
    });
    if (numberMerge.first !== 4 || numberMerge.score !== 4 || !numberMerge.noMoves) {
      throw new Error('Number Merge keyboard, scoring, or terminal-state logic failed: ' + JSON.stringify(numberMerge));
    }

    // Bloodstream Runner controls must match implemented horizontal lane movement and resize cleanly.
    const runner = await page.evaluate(() => {
      pzRunnerGame();
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }));
      const result = {
        target: pzRunner.target,
        canvasWidth: pzRunner.canvas.width,
        controls: document.querySelectorAll('#pzGameContent [data-run]').length,
        hasVerticalControls: !!document.querySelector('#pzGameContent [data-run="jump"], #pzGameContent [data-run="slide"]')
      };
      pzStopRunner();
      return result;
    });
    if (runner.target !== 0 || runner.canvasWidth < 100 || runner.controls !== 2 || runner.hasVerticalControls) {
      throw new Error('Bloodstream Runner controls or canvas lifecycle failed: ' + JSON.stringify(runner));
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

    // The exact approved Stitch homepage must remain responsive inside its isolated same-origin frame.
    await page.evaluate(() => go('home'));
    await homeFrame.locator('main').waitFor({ state: 'visible' });
    for (const width of [320, 390, 768, 1024, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      await page.waitForTimeout(60);
      const homeMetrics = await page.evaluate(() => {
        const frame = document.getElementById('clinovaApprovedHomeFrame');
        const doc = frame?.contentDocument;
        const main = doc?.querySelector('main');
        return {
          viewport: window.innerWidth,
          frameWidth: Math.round(frame?.getBoundingClientRect().width || 0),
          documentWidth: doc?.documentElement.scrollWidth || 0,
          bodyWidth: doc?.body.scrollWidth || 0,
          mainWidth: Math.round(main?.getBoundingClientRect().width || 0)
        };
      });
      if (homeMetrics.frameWidth <= 0 || homeMetrics.frameWidth - width > 3 ||
          homeMetrics.documentWidth - homeMetrics.frameWidth > 3 ||
          homeMetrics.bodyWidth - homeMetrics.frameWidth > 3 || homeMetrics.mainWidth <= 0) {
        throw new Error('Approved Stitch homepage overflow or visibility issue at ' + width + 'px: ' + JSON.stringify(homeMetrics));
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
