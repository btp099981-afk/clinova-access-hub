# Clinova Stitch Section Integration Map

This document records how the 13 HTML screens in `stitch-design-delivery/Download.zip` are mapped into the existing Supabase-backed Clinova single-page application on `clinova-redesign-staging`.

## Integration rule

The ZIP screens are design references, not safe production pages to publish unchanged. Several contain static sample values or inert controls. The integrated application uses the existing authenticated routes and database operations instead of creating parallel front-end-only payment, account, or access systems.

The approved homepage composition remains in place. The health-news panel's data is now dynamic while its visual position and card styling are retained.

## Screen-to-route map

| ZIP screen | Integrated route / component | Existing data or behaviour |
|---|---|---|
| `academic_community.html` | `page-discover`, `page-community-launch` | Published Clinova posts, comments, reactions, media and product catalogue |
| `admin_dashboard.html` | `page-dashboard` | Administrator-only dashboard, payment review, pricing, promo codes, educator review, content tools and audit log |
| `assessments.html` | `page-practice` | Question bank, mock exams, attempts, analytics and exam history |
| `authentication.html` | Existing `authModal` | Supabase Auth sign-in, registration and recovery flow |
| `digital_flashcards.html` | `page-flashcards` | Server-backed deck catalogue and card retrieval; access remains server-authoritative |
| `instructor_studio.html` | `page-instructor` | Teacher-role workspace; products and decks remain drafts until administrator review |
| `interactive_onboarding.html` | New `page-onboarding` | Saves display name, discipline and study year to `clinova_student_profiles` |
| `live_health_news_center.html` | New `page-health-news` plus homepage news panel | Live official publisher feeds through `clinova-health-news` |
| `medical_tools.html` | Existing `page-explore`, ECG lab and anatomy tools | Existing calculators, drug information, ECG and anatomy learning components |
| `settings_help.html` | New `page-settings` | Student profile, theme, reading size and private feedback submission |
| `student_dashboard.html` | New `page-student-dashboard` | Own profile, subscription status and completed lesson count |
| `subscription_payments.html` | Existing `page-subscribe` | Dynamic prices and payment methods, private proof upload and payment-request RPC |
| `teach_on_clinova.html` | Existing `page-teacher` | Educator applications remain pending until administrator review |

## Supabase contracts preserved

- Project: `ovuorbmfyzunjibnnmoh` (Clinova, `eu-west-1`).
- Public application uses the existing publishable key and existing Auth session.
- Student profile writes use `clinova_student_profiles` with the current user's ID; the inspected RLS policies restrict insert/update to that user.
- Payment instructions and prices are read from `clinova_payment_methods` and `clinova_product_prices`; payment proofs use the private `clinova-payment-proofs` bucket.
- Payment requests use `clinova_submit_payment_request` (the seven-argument signature including country code); administrator approval remains `clinova_approve_payment`.
- Flashcards continue to use `clinova_get_deck_catalog()` and `clinova_get_deck_cards(p_product_code)`. Do not replace server-side access checks with client-only locks.
- Community and educator content continue to use the existing publication/review states. No automatic publication was added.
- No database tables, RLS policies, role constraints, payment RPCs or subscription records were changed in this work.

## Live health news

The Supabase Edge Function `clinova-health-news` is deployed and reports `ACTIVE`. It reads RSS feeds from NIH, CDC and FDA, validates that article links remain on the publisher's HTTPS domain, deduplicates links, returns publication dates and publisher attribution, and applies a five-minute HTTP cache. It does not copy full articles or invent fallback headlines. If every feed is unavailable, the UI shows an unavailable state instead of fabricated stories.

The function is read-only and has no service-role key or external API secret. Browser CORS is restricted to the Clinova GitHub Pages origin.

## Safety and publication status

- The ZIP's subscription mockup contains fixed USD prices and fixed bank/account instructions; those values were not copied into the live payment flow. The real app continues to load administrator-configured methods and prices.
- The ZIP's sample student identity and other sample content are not treated as real Clinova account data.
- The admin dashboard remains role-gated. Non-admin attempts to open its route are redirected to the student dashboard.
- Changes are committed to `clinova-redesign-staging` only. The production `main` branch and public GitHub Pages site were not changed.
- No production release was requested or triggered. The existing administrator release gate remains the only path to production.

## Validation record

- Supabase project status: `ACTIVE_HEALTHY`.
- Public tables inspected: RLS enabled on the inspected tables.
- `clinova-health-news`: deployment succeeded; Supabase reports `ACTIVE`, version 1, JWT verification disabled for this read-only public feed.
- GitHub Actions quality run for staging commit `d104b81dcd4e4d47970c3897d4ca41707574b133`: run `48645002101` was in progress at the last check. Do not treat the release candidate as fully verified until this run completes successfully.
- The external RSS response itself still needs a live browser/API smoke test from the deployed GitHub Pages origin; the current execution environment could not resolve the Supabase host for a direct network test.


## Approved homepage preservation

The exact approved Stitch homepage source was copied from `stitch-design-delivery/stitch-design/clinova-stitch.html` into this staging branch at `stitch-design/clinova-stitch.html` (source blob `c4559940b73444a4d64841dab125d98efa86c0df`). The app's `page-home` now displays that file in a same-origin iframe. This keeps its Tailwind styles isolated from the legacy application CSS and avoids re-creating the approved visual design with different markup.

The parent application bridge maps the Stitch navigation links and calls to the existing authenticated routes. The home news cards are populated from the live health-news function. The footer's student/product metrics are loaded from Supabase rather than displaying the design's sample `+1000` and `+50` claims. The sample notification badge is hidden, and the assistant status no longer claims a live AI connection.

The source Stitch HTML file itself is preserved unchanged; integration behaviour lives in the parent app.

## Latest validation

GitHub Actions quality run `48645613446` (run number 589) has passed the Deno checks and `scripts/check_clinova.py` HTML/inline-JavaScript validation. Playwright mobile navigation and interaction testing was still running at the last check. The latest metrics-only follow-up commit was made after the run began, so a successful run against the exact latest SHA is still required before release approval.

## Public homepage metrics RPC

The homepage does not expose private student totals. A narrowly scoped `public.clinova_public_content_metrics()` RPC returns only the aggregate counts of published lessons and published products. It is `SECURITY DEFINER` with a fixed search path, contains no parameters or dynamic SQL, and is granted only for execution to `anon` and `authenticated`. The function's verified result at integration time was 12 published lessons and 7 published products. The migration source is `supabase/migrations/20261210190000_clinova_public_content_metrics.sql`.

The news function's CORS allow-list includes the production GitHub Pages origin and the two local origins used by the staging Playwright smoke test. It remains read-only and has no service-role dependency.
