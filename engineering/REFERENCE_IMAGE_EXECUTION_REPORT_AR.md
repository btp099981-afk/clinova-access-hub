# Clinova reference-image execution report — 2026-12-09

## Current scope
This work remains isolated on `feat/reference-image-rebuild`. No production deployment or merge has occurred. Supabase authentication, recovery, payments, subscriptions, protected flashcard access and admin workflows were not intentionally changed.

## Implemented
- Desktop geometry pass: 185px sidebar target and 323px hero target at large desktop widths.
- Layered CSS depth, restrained hover elevation, responsive rules and reduced-motion handling.
- Added authored inline SVG artwork for the AI assistant and heart illustration. These are bespoke vector illustrations with gradients/shadows, not physically rendered 3D models and not pixel-identical copies of the reference assets.
- Corrected the mobile smoke-test selector to target the active `#cv-home-v3 .v3-hero`.
- Added Playwright screenshots at 1672x941, 1366x768, 768x1024, 390x844 and 360x800.
- Added Linux Noto fonts to reduce host-dependent emoji rendering in screenshots.
- Added SSIM and mean absolute pixel error measurement and artifact upload.

## Latest verified CI
- Latest workflow run after visual passes 2–4: https://github.com/btp099981-afk/clinova-access-hub/actions/runs/48337375809
- Result: SUCCESS.
- HTML and inline JavaScript checks: PASS.
- Mobile navigation, account access, search routing, notifications, theme toggle, responsive checks, PWA/offline registration and uncaught-JS checks: PASS.
- Five viewport screenshots: captured.
- Reference comparison at 1672x941 after pass 4:
  - SSIM: 0.406744
  - Mean absolute pixel error: 61.924 / 255
  - Mean absolute similarity: 75.72%
- Evidence artifact: https://github.com/btp099981-afk/clinova-access-hub/actions/runs/48337375809/artifacts/16300744326

## Interpretation
The automated pipeline works and the latest source checks pass, but the measured structural similarity remains low. The 75.72% mean absolute similarity is a simple pixel-error transform, not a human visual match score or a 100% parity claim. SSIM is 0.406744, so structural differences remain significant. The present candidate still needs substantial visual work.

## Remaining blockers before release
1. Produce an alpha overlay and difference heatmap against the original reference image, then use those images to guide corrections rather than relying on a single scalar score.
2. Tune the remaining differences in the hero artwork, card imagery, typography, spacing, and iconography.
3. Replace remaining emoji tiles with consistent local SVG/icon assets where the reference uses custom artwork.
4. Validate all target viewport screenshots visually; passing automated layout smoke tests does not prove pixel parity.
5. Run end-to-end staging checks for signup/login, password recovery, payment proof upload, admin approval/rejection, subscription expiry, flashcard locks, Arabic/English toggle and admin controls.
6. Review and approve the pull request, then deploy only after owner approval and post-deploy smoke tests.

## Release decision
Do not merge or deploy based solely on the passing CI. The visual score (SSIM 0.411231) does not support a claim of close or 100% visual identity. Keep the PR open for further visual refinement and owner review.


## Additional visual corrections in passes 2–4
- Corrected the desktop sidebar/content offset and restored visible topbar controls.
- Replaced blank image-font nav glyphs with visible, deterministic text glyphs.
- Improved the hero anatomy image contrast and opacity.
- Repositioned the home content bands and removed the duplicate legacy footer from the desktop home view.
- Re-ran desktop and mobile browser checks after each pass; latest workflow passed.


## Visual diagnostics added after pass 4
- Added automated 50% alpha overlay and amplified absolute-difference heatmap to every CI artifact.
- Added regional SSIM/MAE measurements for sidebar, topbar, hero, tools/news, interactive content, and footer.
- Added browser diagnostics proving the retired `#cv-reference-home` generation is hidden while `#cv-home-v3` is active.
- Latest diagnostic workflow: https://github.com/btp099981-afk/clinova-access-hub/actions/runs/48339941544
- Latest run result: SUCCESS; HTML/JS, Playwright interaction tests, responsive captures, screenshot capture and comparison completed.
- Evidence artifact: https://github.com/btp099981-afk/clinova-access-hub/actions/runs/48339941544/artifacts/16303346158
- Overall metrics remain SSIM **0.406744**, MAE **61.924/255**, mean absolute similarity **75.72%**.
- Regional SSIM: sidebar **0.550902**, topbar **0.305356**, hero **0.395188**, tools/news **0.457535**, interactive content **0.356615**, footer **0.475981**.
- The diagnostics show that topbar and interactive content are currently the weakest regions. The overall score did not improve from the previous pass; no 95–100% claim is justified.

## Release decision
Do not merge or deploy yet. The next pass must address the measured regional differences and exact reference assets. A generative image model is not a substitute for matching the original assets and geometry; connecting an external AI account is not currently required.
