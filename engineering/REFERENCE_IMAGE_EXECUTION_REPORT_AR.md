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
- Workflow run: https://github.com/btp099981-afk/clinova-access-hub/actions/runs/48334817498
- Result: SUCCESS.
- HTML and inline JavaScript checks: PASS.
- Mobile navigation, account access, search routing, notifications, theme toggle, responsive checks, PWA/offline registration and uncaught-JS checks: PASS.
- Five viewport screenshots: captured.
- Reference comparison at 1672x941:
  - SSIM: 0.411231
  - Mean absolute pixel error: 66.03 / 255
  - Mean absolute similarity: 74.11%
- Evidence artifact: https://github.com/btp099981-afk/clinova-access-hub/actions/runs/48334817498/artifacts/16300821400

## Interpretation
The automated pipeline works and the latest source checks pass, but the measured structural similarity remains low. The 74.11% mean absolute similarity is a simple pixel-error transform, not a human visual match score or a 100% parity claim. The present candidate still needs substantial visual work.

## Remaining blockers before release
1. Obtain/inspect the original reference image alongside the candidate at identical scale and generate an alpha overlay/difference heatmap.
2. Measure and tune each major region's exact geometry, colors, typography, borders and spacing from the source pixels.
3. Replace generic emoji tiles with consistent local SVG/icon assets and match the reference's actual imagery and composition.
4. Validate every target viewport visually; screenshots alone do not prove layout quality.
5. Run end-to-end staging checks for signup/login, password recovery, payment proof upload, admin approval/rejection, subscription expiry, flashcard locks, Arabic/English toggle and admin controls.
6. Review and approve the pull request, then deploy only after owner approval and post-deploy smoke tests.

## Release decision
Do not merge or deploy based solely on the passing CI. The visual score (SSIM 0.411231) does not support a claim of close or 100% visual identity. Keep the PR open for further visual refinement and owner review.
