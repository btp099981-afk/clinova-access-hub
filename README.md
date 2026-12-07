# Clinova — Medical Learning Platform

**Public site:** https://btp099981-afk.github.io/clinova-access-hub/  
**Repository:** https://github.com/btp099981-afk/clinova-access-hub  
**Owner brand:** Clinova by Bilzavo

## Production architecture (verified 7 December 2026)

- **Frontend:** GitHub Pages serves the root `index.html` single-page application.
- **Source control and deployment:** GitHub `main` branch, deployed from `/(root)`.
- **Backend:** Supabase project `Clinova` in `eu-west-1`.
- **Authentication and data:** Supabase Auth + PostgreSQL with Row Level Security (RLS).
- **Server-side functions:** Supabase RPCs handle protected deck access, manual payment approval/rejection, subscriptions, content queries, and related operations.
- **Edge Functions:** `clinova-generate-lesson-visual` is active and requires a valid JWT.
- **Quality checks:** GitHub Actions validates the HTML structure and inline JavaScript syntax, then runs a Playwright mobile smoke test for the menu, global search, notifications, theme, PlayLab cards and viewport width.

The deployed frontend is still a single HTML application. The JSON files in the repository are legacy/static registries and should not be assumed to be the source of truth for every current feature.

## Supabase-backed data

The following counts were observed in the live database on 7 December 2026. They are a snapshot, not guaranteed live totals:

| Area | Rows |
|---|---:|
| Profiles | 2 |
| Products | 7 |
| Flashcard decks | 2 |
| Flashcards | 15 |
| Learning modules | 7 |
| Learning lessons | 12 |
| Games | 3 |
| Payment methods | 1 |
| Payment requests | 2 |

All public tables inspected in the project had RLS enabled.

### Paid flashcard access

The current Supabase deck path uses:

- `clinova_get_deck_catalog()`
- `clinova_get_deck_cards(p_product_code)`
- `clinova_has_full_deck_access(p_product_id)`

The deck-card RPC requires an authenticated user and returns only the first five cards without full access. Full access is checked on the server using ownership, admin role, or a valid active subscription. Do not replace this with a frontend-only lock.

**Legacy JSON caution:** `cards.json` and other JSON files are served by the public GitHub Pages repository. Anything placed in those files can be downloaded by visitors. Do not put paid-only or confidential material there unless it is intentionally public. Use the Supabase-backed deck path for paid content.

## Payments and subscriptions

The current live workflow is **manual bank/mobile transfer + admin review**:

1. A signed-in student submits a payment request and proof.
2. The request remains pending.
3. An administrator verifies that the money actually arrived.
4. The administrator approves or rejects the request.
5. The approval RPC checks the admin role, locks the request row, rejects duplicate approval, and activates or extends the subscription.

Never approve a transfer automatically based only on a screenshot or submitted reference.

### Automatic subscription expiry

A daily Supabase Cron job named `clinova-expire-subscriptions` is enabled. It runs at **01:00 UTC (03:00 Africa/Khartoum)** and changes active subscriptions to `expired` when `ends_at` has passed. The access-check function already rejects expired dates; the scheduled job also keeps the stored status tidy.

## Owner and instructor roles

The checked profile role constraint currently supports:

- `student`
- `teacher`
- `admin`

A `clinova_platform_owner` table exists. A dedicated partner-payment role/workflow is **not** present in the current production schema.

## Automated quality gate

Workflow: `.github/workflows/clinova-quality.yml`

It runs on pushes and pull requests to `main` and can also be run manually. The checks include:

- parse the page HTML and confirm the viewport/body structure;
- syntax-check every inline JavaScript block with Node;
- run a mobile browser test at 390px width;
- open and close the slide-out menu;
- test mobile sign-in entry point and search routing;
- test the notifications panel and dark/light theme toggle;
- test PlayLab card heading contrast and horizontal overflow;
- fail on uncaught browser JavaScript errors.

Run status: https://github.com/btp099981-afk/clinova-access-hub/actions

## Operational runbook

See [docs/OPERATIONS_AR.md](docs/OPERATIONS_AR.md) for the Arabic owner guide, including daily review responsibilities and automation boundaries.

## Known gaps — do not treat as finished

1. **Partner payment system:** no partner table, assignment model, partner dashboard, commission ledger, or partner confirmation RPC exists in the live database. Current payment review is admin-only.
2. **Email delivery:** a production SMTP provider and deliverability settings have not been verified. Do not promise automatic email notifications until this is configured and tested.
3. **Human anatomy visual:** the homepage currently uses a schematic SVG illustration, not a medically accurate photorealistic 3D human model.
4. **Security/performance audit:** the latest critical-issue scan returned no critical findings, but warning-level items remain, including callable SECURITY DEFINER functions, RLS init-plan performance warnings, and multiple permissive policies. Review each function and policy individually before changing grants.
5. **Database backup retention:** GitHub source history and repository backups exist; Supabase database backup retention has not been verified in this audit.
6. **Clinical content governance:** AI-assisted content and generated media require a qualified clinical review before publication. Automation must not independently publish unreviewed clinical material.

## Safe change policy

- Read the current file and inspect its SHA before every update.
- Back up `index.html` before a substantial change.
- Never paste JavaScript after the closing HTML tag or inside a `document.write()` script string.
- Run the GitHub quality gate and inspect its result before claiming a release is verified.
- Do not change payment RPCs, RLS policies, or owner roles without reviewing the existing definitions and checking that the change preserves administrator-only controls.
- Keep all service-role keys and private secrets out of the frontend and repository.
