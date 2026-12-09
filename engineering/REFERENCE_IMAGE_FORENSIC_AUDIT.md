# Clinova reference image — forensic layout audit

**Status:** Phase 1 complete: source image retrieved and visually inspected. This is a measured reconstruction brief, not a claim of pixel-perfect implementation.

## Source of truth
- Repository: `btp099981-afk/clinova-access-hub`
- Immutable source asset path: `file_00000000378481f4aa42572e57b3cb21.png`
- Source image SHA: `1cd11b09289aaccb01f5f7e85427b7fe0c07838e`
- Actual PNG dimensions read from IHDR: **1672 × 941 px** (16:9; aspect ratio 1.77683).
- Working branch: `reference-visual-rebuild-2026-12-09`
- Production branch `main` has not been changed.

## Visual reading of the original

The image is a wide desktop homepage screenshot, Arabic-first RTL. It is a polished, luminous blue/white medical-learning portal, not a conventional dark LMS dashboard. The left navigation and bottom footer are deep navy; the central workspace is pale blue-white; the AI panel and learning feature cards use saturated blue/navy with cyan edge lighting. The medical hero artwork is a composite scene (anatomical human, heart illumination, DNA helix, medical books and stethoscope), not a simple icon or a generic gradient.

### Main geometry (coordinates are approximate visual measurements against the 1672 × 941 source)

| Region | Approx. bounds (x, y, w, h) | Visual specification |
|---|---:|---|
| Left sidebar | 0, 0, 188, 866 | Fixed-width navy rail; logo top; vertically stacked RTL navigation; selected Home is a luminous blue pill; lower mini mission panel; subtle blue wave artwork near bottom. |
| Top utility strip | 188, 0, 1484, 80 | Pale blue translucent surface. Search centered-left; language, notification badge and account controls aligned right. |
| Hero / medical artwork | 188, 0, 922, 414 | Full-height hero image area. Clinical library scene on left with luminous anatomical figure and DNA; books and stethoscope in foreground. |
| Brand message | 630, 105, 478, 295 | Large Clinova wordmark, English tagline, Arabic value proposition, three trust chips, two pill CTAs. This overlaps the hero canvas as a designed composition. |
| Clinova AI panel | 1108, 92, 528, 316 | Prominent right-side rounded panel with blue/cyan glow; title/status at top, speech bubble and three quick-action pills on left, friendly 3D medical robot on right. |
| Google Play promo | 200, 425, 392, 191 | Dark-blue promotional tile, Play logo, phone mockup, CTA. This is a distinct campaign card and must not be replaced with a generic course card. |
| Medical tools panel | 604, 425, 672, 191 | Heading aligned RTL; five equal compact tool cards: drug search/interactions, BMI, interactive ECG, heart-rate, lab interpretation. White-blue glass cards with large distinct icons. |
| Health news panel | 1287, 425, 349, 284 | Right column; heading and globe icon; three compact news rows with thumbnail, Arabic title, source/date and circular arrow. Use real dated stories only. |
| Interactive feature | 200, 634, 442, 204 | Dark navy/blue large tile; title, short description and CTA on left; medical 3D heart/skeleton and play control on right. |
| Free learning panel | 655, 634, 622, 204 | Dark navy rounded carousel with four cards: anatomy atlas, ECG interaction, flashcards, video lessons; cyan/blue outlines and green free badges. |
| Community panel | 1287, 720, 349, 118 | Compact white-blue panel under news; title, speech bubbles, prompt and send action. It is secondary, not a dominant social feed. |
| Footer strip | 188, 866, 1484, 75 | Full-width navy strip; brand lockup at left; learner/course/achievement/community metrics; social links and install-app CTA. |

**Important:** Regions overlap intentionally (hero art + brand copy + top bar). Do not force them into a generic grid with equal cards. Preserve the strong asymmetric composition and the three-column hierarchy: left medical scene/promo, center brand/tools/learning, right AI/news/community.

## Visual tokens sampled/estimated from the screenshot
These are working CSS starting values; final values should be sampled from source pixels during screenshot-diff work.

- Deep sidebar/footer navy: `#061B49` / `#071F55`
- Hero blue: `#0B63C7`
- Bright action blue: `#087CF0`
- Cyan glow: `#28D5F4`
- Workspace: `#EAF2FF` to `#F7FAFF`
- Card white: `#F9FCFF`
- Main ink: `#092B63`
- Muted blue text: `#5477A7`
- Free badge green: `#11B981`
- Card radius: approximately 16–24 px; hero/AI corners approximately 24–30 px.
- Shadows are soft, cool-blue and layered; cyan rim light appears on dark panels. Avoid generic teal/green brand styling from the current production CSS.

## Asset inventory required to match the image
1. Clinova logo lockup (cyan medical book mark + Clinova/by Bilzavo wordmark).
2. Wide medical hero artwork with anatomical figure, luminous heart, DNA helix, books and stethoscope.
3. Clinova AI robot artwork, transparent or composited against the blue panel.
4. Google Play promotional artwork with phone mockup.
5. Interactive feature medical artwork (heart + skeleton + play control).
6. Five separate medical tool icons with consistent 3D/glossy material.
7. Three real news thumbnails; source/date/headline remain data-driven.
8. Four free-learning thumbnails/icons: anatomy, ECG, flashcards, video.
9. Navy/cyan wave illustration for lower sidebar.
10. Footer social/app icons and achievement symbols.

Do not replace major artwork with emoji, flat glyphs, or generic gradient blobs. Use generated original illustrations or assets with appropriate usage rights. Keep all image assets replaceable from the authorized content/admin workflow where relevant.

## Required implementation approach

1. Keep current production `main` unchanged. Work only on `reference-visual-rebuild-2026-12-09`.
2. Back up the exact current `index.html` and inspect its full DOM/JS before editing; it is a large single-file app with existing authentication, payment, subscription, access and admin workflows.
3. Preserve all existing app functionality. Rebuild the homepage presentation layer around existing actions/data; do not rewrite Supabase RPCs, RLS or payment flows as part of visual work.
4. Create a dedicated reference homepage component/section and scoped CSS tokens. Avoid cascading global overrides that break other app pages.
5. Use CSS Grid/absolute composition for the desktop hero and three-column zones. On mobile, reflow in the same semantic order while retaining the same artwork, palette, depth and CTA hierarchy.
6. Use real 3D assets or carefully rendered layered artwork for the hero/robot/feature. Use CSS 3D only for subtle card depth; do not pretend a flat emoji is a 3D scene.
7. Match RTL exactly: right-aligned Arabic labels, icon/text ordering, navigation alignment, news rows, AI speech bubble and quick prompts. English wordmark/tagline remains LTR.
8. Keep news content real and sourced; never fabricate publication dates. Keep medical safety notices and admin review requirements.
9. Optimize assets for low-bandwidth users: responsive AVIF/WebP where supported, compressed fallback, lazy loading below the fold, fixed aspect ratios, and reduced-motion support.
10. Run the repository quality workflow and Playwright at desktop and mobile widths; add screenshot capture at the exact 1672×941 reference viewport and a 390px mobile viewport.
11. Create a screenshot overlay and difference report. Fix layout, typography, color, artwork scale and spacing in iterations. Do not claim 100% until the pixel comparison and functional tests are recorded.
12. Do not merge to `main` or publish to GitHub Pages without the explicit administrator release gate defined in `CLINOVA_MASTER_REFERENCE.md`.

## Pixel comparison acceptance protocol

- Render at 1672×941 and align the page viewport to the source (no browser chrome).
- Compare (a) structural region bounds, (b) edge/shape alignment, (c) color distribution, (d) artwork silhouette/scale, and (e) text baseline and wrapping.
- Produce a 50% alpha overlay and a difference heatmap. Report SSIM or an equivalent image similarity score alongside manual region checks.
- A single global similarity score is not enough: a visually wrong hero can be hidden by large areas of matching pale background. Report separate scores for sidebar, hero, AI, tools, news, learning, community and footer.
- Recheck 1366px desktop, tablet, 390px mobile and 360px small mobile. Mobile is responsive adaptation, not pixel identity with the desktop screenshot.
- Verify navigation, sign-in, search, language switch, notifications, theme, flashcards, subscription/payment access and admin controls.

## Current baseline finding

The current production HTML begins with a dark navy top bar, a light sidebar and a teal/green design system. Its homepage hero uses a navy/teal gradient and CSS-generated abstract medical decoration. This is materially different from the supplied reference's left navy rail, bright medical scene, center Clinova title, right blue AI robot panel, Google Play promo, five-tool strip, real-news list, dark free-learning carousel and full-width navy footer. Therefore, a small color tweak cannot achieve the requested result; the homepage composition and hero assets need a deliberate rebuild.

## Phase status
- [x] Locate source image in repository.
- [x] Retrieve and visually inspect original PNG.
- [x] Read existing engineering note and master product reference.
- [x] Read current production HTML baseline and current quality workflow.
- [x] Create isolated staging branch.
- [x] Record source dimensions and region-level visual specification.
- [ ] Inspect full current DOM/JS and map existing homepage actions to new visual components.
- [ ] Inventory all image assets and identify missing art.
- [ ] Implement new reference-matched homepage on staging.
- [ ] Run screenshot comparisons and functional regression tests.
- [ ] Obtain admin approval and publish only through the configured release gate.
