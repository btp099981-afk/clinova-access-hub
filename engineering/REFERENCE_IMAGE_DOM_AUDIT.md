# Clinova — active homepage DOM audit (2026-12-09)

This addendum supersedes any earlier baseline sentence in the forensic image audit that describes the active homepage as only a generic teal dashboard.

## Confirmed code findings
- Production `index.html` is 1,202,820 characters; current main blob SHA: `0996ae2b2a4f784937dca324f26c237843c1a017`.
- Active homepage section: `#page-home`.
- The active home markup contains `#cv-home-v3`, scoped by `#cv-home-v3-styles`.
- A second `#cv-reference-home` and `cvh2-*` design is also present in the same large HTML file, but the active CSS explicitly selects `#cv-home-v3` and hides its sibling home content.
- The active v3 layout already implements the reference's information architecture: hero with medical image, brand message and AI; Google Play/download promo; five medical tools; health news panel; interactive feature; four free learning cards; community and footer.
- Existing controls are wired to current routes/functions such as `go('courses')`, `go('training')`, `go('practice')`, `go('flashcards')`, `cvInstallClinova()`, `cvOpenNotifications()`, `toggleLang()`, and `openAuth()`. Preserve these working hooks.

## Visual gaps confirmed from code
1. The hero's current medical art is a single remote Wikimedia heart image plus a decorative text glyph, not the original composite medical-library image with anatomy, DNA, books and stethoscope.
2. The AI robot is represented by the robot emoji, not the original 3D robot artwork.
3. The five medical tools use emoji and generic captions rather than the distinct glossy icon illustrations in the reference.
4. News rows use emoji and generic educational copy, not dated article thumbnails. Do not represent these as actual news.
5. The download promo is a text tile rather than the Google Play logo + phone mockup.
6. Interactive feature and free-learning cards use emoji instead of the medical artwork in the source image.
7. Exact desktop geometry, sidebar art and footer metrics still require rendered screenshot comparison.

## Implementation decision
Do not replace the whole homepage or rewrite the SPA. Keep `#cv-home-v3` and its event hooks, replace/upgrade only the visual assets and scoped layout CSS, bind news to verified real content or label the section as educational updates, and test existing app flows. Work remains on `reference-visual-rebuild-2026-12-09`; no production publication is authorized.

## Verified source viewport
PNG IHDR is 1672 × 941 px (16:9). Use that exact viewport for the first screenshot overlay, then test 1366 desktop, tablet, 390 and 360 mobile.

## Status
- [x] Source PNG retrieved and viewed.
- [x] PNG dimensions verified.
- [x] Active home markup and CSS located.
- [x] Existing navigation and action hooks identified.
- [ ] Asset inventory completed.
- [ ] Visual assets created/selected and compressed.
- [ ] v3 homepage visually corrected on staging.
- [ ] Playwright and screenshot-diff tests passed.
- [ ] Administrator approval and production deployment confirmed.
