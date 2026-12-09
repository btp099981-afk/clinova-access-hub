# Clinova Changelog

## 2026-12-09 — Controlled redesign workstream opened
- Created isolated branch `clinova-redesign-staging` from the existing production `main`.
- Inspected the production entry point, README, PWA service worker, manifest, quality workflow and operational guide.
- Recorded the existing feature baseline and release-safety requirements in `docs/PROJECT_ROADMAP.md`.
- Production `main` and the live GitHub Pages site have not been changed by this staging work.

## 2026-12-09 — First visual/search/audio implementation
- Applied a calm blue-white/navy/cyan visual refinement to the reference dashboard and shared section surfaces.
- Implemented inline global search results for the top bar and drawer; selecting a result opens the existing content detail flow.
- Added a persistent platform audio player backed by the existing admin-managed audio library, including play/pause, next/previous, repeat, volume and an autoplay fallback.
- Kept PlayLab-scoped audio separate from the platform playlist.
- Added mobile smoke coverage for inline search.
- First CI run: static HTML/JavaScript validation passed; Playwright exposed an outdated smoke expectation that drawer search should navigate to Explore. The test is being updated to reflect the newly approved inline-search behaviour.

## 2026-12-09 — Admin-controlled release gate
- Added an admin-only production release panel to the staging dashboard.
- Added `.github/workflows/publish-clinova.yml` to the default branch. It requires explicit confirmation, reruns static and Playwright checks on staging, and only then merges staging into production.
- No GitHub token or Supabase service-role key is exposed to client-side code.
- The production application UI remains on the current live version until the owner explicitly runs the release workflow.

## 2026-12-09 — PlayLab regression coverage
- Extended the mobile Playwright smoke test to initialise the Bloodstream Runner canvas, start a live round, verify score progression, and confirm that Restart clears score, oxygen and level state.
- The new test exposed a frame-rate bug: flooring each tiny animation-frame score increment produced zero forever. Changed the accumulator to retain fractional progress and display the integer score.
- Re-ran both push and pull-request quality workflows on commit `9b98c764ca0e1515d9301cffe94a4fc69d02f2e3`; both completed successfully.
- The change remains on staging; production was not modified.

## 2026-12-09 — PlayZone gameplay and input fixes
- Number Merge now accepts keyboard arrow keys as well as on-screen controls, tracks merges, detects a full board with no legal moves, and stops accepting moves after the round ends.
- Bloodstream Runner now exposes only the implemented left/right lane controls; removed misleading vertical controls that did not affect collisions.
- Runner canvas now resizes with the viewport and removes its resize/keyboard/pointer listeners when the game is stopped or closed.
- Added browser smoke coverage for deterministic Number Merge keyboard scoring/no-moves detection and Bloodstream Runner lane controls/canvas startup.
- Added static regression checks for the PlayZone input lifecycle and implemented controls.
- Current staging push workflow passed static validation and the full Playwright mobile smoke suite. The matching pull-request run is still being checked.
- Production remains unchanged; all changes are confined to staging.

## 2026-12-09 — Clinical Training hub and smoke-test correction
- Replaced the generic Clinical Training feature tiles with a responsive eight-pathway hub: OSCE, OSPE, OSCP, History Taking, Clinical Examination, Clinical Procedures, Communication Skills and Clinical Cases.
- Added clearer learning-path labels, accessible button names, keyboard focus states, reduced-motion handling, and a clinical-safety note for supervised procedures.
- Added Playwright checks for the eight pathways and responsive 2-column mobile / 4-column desktop layout.
- Corrected the smoke-test navigation sequence so it returns to PlayLab before checking the standalone Bloodstream Runner canvas; the prior failure was caused by checking that canvas while the Training page was active.
- Validation is running on staging. Production remains unchanged.

## 2026-12-09 — Flashcards active-recall orientation
- Added a concise three-step guide above the existing deck catalogue: think first, reveal and learn, then rate recall.
- Kept printed-card lookup, deck loading, entitlement notices, card flipping, progress, navigation and Again/Difficult/Good/Easy controls unchanged.
- Added mobile Playwright coverage for the guide and static regression markers.
- Latest quality runs for the preceding Clinical Training and Assessments work passed on commit `ed54ac250c91564c53618422ed1029001fbbb7fa`; the new flashcards change is awaiting its own CI run.

## 2026-12-09 — Flashcard reader visual and readability upgrade
- Added an optional per-card illustration slot driven by existing card metadata (`image_url`, `illustration_url` or `visual_url`), with bounded alt text and caption.
- Only HTTPS and same-origin image URLs are accepted; unsafe URL schemes are ignored.
- Increased the reader's responsive height and contained long answer content within a scrollable card face to prevent text escaping the card.
- Preserved the existing RPCs, card content, free-preview/subscription checks, review ratings and printed-card lookup.
- Added static and mobile Playwright regression coverage; the new CI run is pending.

## 2026-12-09 — Flashcard visual fallback and metadata compatibility
- Extended the answer-side visual renderer to recognise all three supported image metadata keys (`image_url`, `illustration_url`, `visual_url`), matching the front-side reader.
- Reused HTTPS/same-origin URL validation, bounded alt text and captions, and added a safe built-in schematic fallback if an administrator-supplied image fails to load.
- Added static regression checks for the metadata aliases, caption handling and image-load fallback.
- The preceding baseline commit `594e8ab5003c3131a8135ec5e25474a7316bb24d` passed both push and pull-request quality workflows. The new fallback change is awaiting its own CI run.
- All work remains on `clinova-redesign-staging`; production is unchanged.

## 2026-12-09 — Flashcard front-image resilience
- Added a graceful error state to the front-side illustration: if an optional image fails to load, the broken image is hidden and the learner receives a clear note to continue with the written answer and back-side schematic.
- Added static regression markers and a browser smoke test that simulates a failed front-image load and checks the learner-facing fallback.
- Static and Playwright checks are running on the latest staging commit; production remains unchanged.

## 2026-12-09 — Administrator flashcard visual editor
- Added an administrator-only visual metadata editor to the dashboard, with deck/card selection and fields for HTTPS/same-origin illustration URL, accessible alt text, caption and recall prompt.
- Saves only the existing `metadata` JSONB field on `clinova_flashcards`; question/answer text, card numbering, subscription entitlements and review history are not modified.
- Uses the existing authenticated administrator role and existing Supabase row-level security; no schema or policy changes were made.
- Added static regression checks and browser smoke coverage for the editor controls and navigation. CI is running on the latest staging changes.
- Production remains unchanged; PR #1 remains a draft.


## 2026-12-09 — Flashcard visual editor regression coverage
- Added static checks for the administrator visual studio controls and metadata-save path.
- Extended the mobile browser smoke suite to verify the deck/card selectors, illustration URL, alt text, caption, recall prompt and editor operations are present and wired.
- These checks verify the editor interface and code wiring; authenticated Supabase save permissions and real image content still require an administrator-session test.
- Validation is running on staging; production remains unchanged.

- Follow-up validation fix: narrowed the static safety assertion to the visual editor's save handler, avoiding false positives from unrelated existing flashcard code. The corrected check is included in the current staging head and awaits a fresh CI run.


## 2026-12-09 — Flashcard visual editor usability
- Added a live illustration preview with safe URL validation, accessible alt text and a visible caption before saving card metadata.
- Added a dedicated remove-illustration action; clearing fields no longer silently deselects the card, and existing metadata-only saving remains unchanged.
- Added Playwright coverage for HTTPS preview rendering, caption/alt text, unsafe URL rejection and the remove action.
- Verified the live Supabase schema and existing administrator RLS path. No schema changes or production updates were made.


## 2026-12-09 — Flashcard visual editor JavaScript syntax repair
- Fixed the visual editor's asynchronous deck/card loading and metadata-save handlers by declaring the functions `async` wherever they use `await`.
- Kept the editor restricted to the existing administrator role and metadata-only card updates; no production deployment or database migration was performed.
- Added a static regression marker for the asynchronous card loader. Push and pull-request quality workflows are being rerun against the corrected staging head.

## 2026-12-09 — Flashcard visual editor test repair
- GitHub Actions identified a duplicate top-level `const visualEditor` declaration in the Playwright smoke test. Renamed the second test result variable to `visualEditorNavCheck`; no application behaviour or database data was changed.
- Static validation passed on the failing run; Playwright now proceeds past Node.js parsing and will be rerun on the corrected commit.
