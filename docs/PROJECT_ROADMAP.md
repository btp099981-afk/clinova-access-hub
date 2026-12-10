# Clinova — Project Roadmap & Source of Truth

Last updated: 2026-12-09
Repository: https://github.com/btp099981-afk/clinova-access-hub
Production URL: https://btp099981-afk.github.io/clinova-access-hub/

## Non-negotiable principles
1. Preserve the existing production application, Supabase integrations, authentication, subscriptions, payments, RLS protections, flashcard entitlements, learning progress, admin tools, and PWA behaviour.
2. Build and verify changes on `clinova-redesign-staging`. Do not publish staging commits to `main`.
3. A production release requires owner review and an explicit merge/release approval. Never expose a GitHub personal access token or service-role key in browser code.
4. The public product serves all health professions: Medicine, Dentistry, Pharmacy, Nursing, Medical Laboratory Sciences, Physiotherapy, Radiography and other allied-health programmes. Do not imply that every pathway or tool is already available.
5. Medical content, images and generated assets require source/provenance and qualified clinical review before public release.
6. Design target: the approved second reference dashboard, softened for eye comfort: light blue/white working surfaces, deep navy navigation and typography, restrained cyan highlights, calm contrast, low-motion option, responsive layouts.

## Existing production baseline (inspected 2026-12-09)
- Root production entry: `index.html` (single-page application, approx. 1.16 MB at inspection).
- Backend: Supabase Auth + PostgreSQL/RLS, RPCs, Storage and Edge Functions.
- PWA: `manifest.webmanifest` and `sw.js`.
- Existing features found in source: Home, Discover, Courses, Clinical Training, Flashcards, Practice, PlayLab, subscription, teacher/instructor, community/launch, admin dashboard, product catalogue, payment/pricing administration, announcements, content studio, question bank/exams, feedback, audio library, medical knowledge library, notifications, language/theme controls.
- Existing global search routes to the Explore page using `clinova_explore_content`; this roadmap calls for inline results without a modal or forced page transition.
- Existing admin audio library uses Supabase table `clinova_audio_tracks` and Storage bucket `clinova-audio`; public audio is currently user-controlled and not auto-played.
- Existing quality workflow: `.github/workflows/clinova-quality.yml`, `scripts/check_clinova.py`, `scripts/smoke-mobile.cjs`.

## Current implementation status (2026-12-09)
- Admin-only release control and the protected GitHub Actions release workflow are implemented on staging; production requires an explicit owner-triggered release.
- Staging contains the shared visual refresh, inline global search and persistent optional audio player.
- Flashcards include a responsive active-recall orientation (think, reveal, rate) above the existing deck catalogue; printed-card lookup, deck access checks, review controls and ratings remain on their original code paths. The baseline at `594e8ab` passed both push and pull-request quality workflows.
- The flashcard reader supports metadata-backed illustrations (HTTPS/same-origin only), contains long answers within a responsive scrollable card face, and provides graceful fallback messaging when a front-side image fails. The answer-side renderer recognises `image_url`, `illustration_url` and `visual_url` and falls back to a built-in schematic. An administrator-only visual metadata editor now lets admins select decks/cards and update image URL, alt text, caption and recall prompt in the existing metadata JSONB field; no schema or policy changes were made. Static and browser smoke coverage now explicitly verifies the administrator visual editor controls and metadata-save wiring; authenticated Supabase save permissions and real image content still require an administrator-session test. Existing deck access and review RPC paths are unchanged.
- Mobile Playwright coverage includes inline search, notifications, account entry, theme changes, PlayLab visibility, the standalone Bloodstream Runner canvas, responsive widths and PWA registration.
- PlayZone Number Merge now supports keyboard and touch controls, score accumulation, and a no-legal-moves terminal state; Bloodstream Runner uses implemented horizontal lane controls and cleans up input/resize listeners.
- The latest gameplay smoke suite passed on commit d415d600da11f8e894f2b778203c779429fdb02a in both push and pull-request workflows. Documentation updates are now triggering a fresh validation run.
- The Anatomy Atlas is an embedded third-party full-3D resource; the in-house Bloodstream Runner canvas is a lightweight 2.5D demo, not a full 3D simulator.
- Per-section design/illustration and responsive acceptance criteria remain documented in docs/SECTION_DESIGN_SPEC.md; implementation beyond the shared shell and tested PlayLab work remains in progress.
- Production main and the live GitHub Pages site remain unchanged.

## Workstreams
### A. Visual system and responsive shell
- Match the approved second design's composition while adapting it for mobile/tablet/desktop.
- Keep navigation, profile, language, search and notification functions.
- Use soft blue-white surfaces and dark navy anchors; avoid excessive neon/glow.
- Verify no horizontal overflow and usable touch targets at 360/390/430px, tablet widths, and desktop widths.

### B. Home and discovery
- Hero for all health professions, not medicine-only.
- Inline global search results; no modal/new window. Results must be sourced from published catalogue/search RPCs.
- Clear free previews, available resources, and coming-soon labels; never invent availability or metrics.
- Interactive orientation guide that explains navigation, registration and products in the selected language.

### C. Section experiences
- Each section receives its own page-level visual hierarchy and an image/illustration plan: Courses, Flashcards, Clinical Training, Assessments, Medical Tools, Health News, Community/Feedback, Store, Profile and Admin.
- Use lightweight responsive SVG/illustrations and lazy-loaded, licensed images. Maintain a source/asset register.
- Do not claim a real 3D anatomy model where only a schematic/2.5D experience exists.

### D. Student feedback and roadmap
- Make the student suggestions path easy to find for guests and signed-in students.
- Preserve current authenticated feedback submission; evaluate a safe guest-feedback workflow separately (rate limiting, spam protection, privacy, RLS).
- Admin moderation and status updates must be permission-checked server-side.

### E. Audio
- Keep existing admin upload/library workflow.
- Add a visible player and playlist controls (play/pause, next, repeat, volume, mute).
- Respect browser autoplay restrictions: attempt only where permitted; always provide a clear first-play control and persist the user's choice. Do not force audio on visitors.
- Only publish music the platform has permission to use.

### F. Release management
- Staging branch for code and UI work.
- Automated HTML/JS and Playwright checks before release.
- Production changes go live only after explicit owner approval and a controlled release to `main`.
- Supabase content changes can be shared live independently of code; code releases and database migrations need separate review.
- Keep tagged/commit-based rollback points and update the changelog and asset register.

## Definition of done
- Existing core features still work; no regression in auth, payment, flashcard access, admin permissions or PWA.
- Search returns published content inline and can open a selected result within the same tab.
- Responsive checks pass on phone, tablet and desktop.
- No unverified claims, fake metrics, broken image references or autoplay promises.
- Release path and rollback are documented; production remains unchanged until approved.

- Flashcard visual editor now includes a live preview, URL-scheme validation and a dedicated illustration-removal action; automated browser coverage is included. The live database currently has 15 flashcards and zero external illustration URLs, so actual per-card imagery still needs to be curated and added by an administrator.

- Follow-up repairs: visual editor deck/card loading and saving handlers now correctly declare `async` before using `await`; the static quality gate guards the async card loader. The first Playwright rerun then exposed a duplicate `const visualEditor` declaration in the smoke test itself. The duplicate test variable was renamed; fresh CI validation is required on this latest commit.

- Claude visual pack integration: 18 supplied visual assets are stored under `assets/claude/`; the dashboard anatomy/assistant and selected feature illustrations now use local assets. A narrow-phone layout refinement keeps the active reference dashboard usable at 320–600px. The supplied archive has no licence manifest; see `docs/ASSETS_INDEX.md`.
- Instructor Studio now supports educator-owned course/flashcard product drafts, draft deck creation, card add/delete, and submission for administrator review. This uses the existing product/deck/card tables and their owner-management RLS policies. It does not publish products, bypass review, or replace the administrator's lesson/content studio.
- Quality gate: latest staging commit `1da044f19ecc6b064383294c64ac93ca7a458d66` passed HTML/inline-JS validation and the Playwright mobile interaction suite, including the 320px home hero check. Run: https://github.com/btp099981-afk/clinova-access-hub/actions/runs/48287568932
- Production `main` remains unchanged. The staging pull request remains draft pending owner review.

- Admin content studio schema repair: its item loader and save/edit paths previously referenced a non-existent `preview_content` column. The UI now reads/writes only columns present in `clinova_content_items`; the public summary is explicitly the free preview, while full structured JSON remains behind `clinova_get_content_item` access checks. No database schema, RLS policy, or production data was changed. Validation is running for the staging PR.

- Smart Medical Media backend audit found that the browser invoked `clinova-medical-media`, but the live Supabase project had only `clinova-generate-lesson-visual`; the search/import/generate workflow therefore had no matching deployed endpoint. Added the missing administrator-only Edge Function source on the staging branch. It searches Wikimedia Commons and filters to Public Domain, CC0, CC BY and CC BY-SA sources; verifies the source licence again before import; stores images in the existing private `clinova-learning-media` bucket; records attribution; and always inserts media as unpublished drafts. AI generation uses the server-side `OPENAI_API_KEY` and also remains draft-only. Added static contract checks and Deno type-checking to CI. **This Edge Function has not been deployed to Supabase**, so the live admin media buttons will remain unavailable until a separately approved deployment and server-secret check.


## Approved visual blueprint (9 December 2026)
Added `docs/CLINOVA_VISUAL_BLUEPRINT_AR.md` with the section map, embedded existing repository image references, design direction, media rights safeguards and tester acceptance criteria. The embedded pictures are visual references only, not evidence that every section is implemented. Continue implementation and report verified status per section; do not mark planned modules as complete merely because they appear in the document.
