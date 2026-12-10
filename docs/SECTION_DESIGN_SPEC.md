# Clinova Section Experience & Responsive Design Specification

## Visual system
- Design reference: the user's approved second Clinova dashboard concept.
- Calm, readable palette: soft blue-white working surfaces, deep navy headings/navigation, restrained cyan/teal actions. No neon-heavy treatment.
- Keep the current logo and identity. Do not use a doctor portrait as a universal brand image; use discipline-neutral medical/scientific imagery.
- Motion must be subtle, respect `prefers-reduced-motion`, and never delay access to content.
- Use semantic headings, keyboard focus, descriptive alt text, visible focus rings and touch targets of at least 44 CSS px where practical.

## Device behaviour
- Phone (320–600 CSS px): one-column content, compact top bar, collapsible drawer, full-width search suggestions, sticky audio player that does not cover primary actions.
- Tablet (601–1024 CSS px): two-column cards where space permits, compact navigation, no horizontal scrolling.
- Laptop/desktop (1025+ CSS px): dashboard composition with persistent side navigation, content grid and supporting panels.
- Test widths: 320, 360, 375, 390, 430, 600, 768, 820, 900, 1024, 1280, 1440 and 1920 px.

## Section screens

| Section | First screen composition | Visual/illustration direction | Main actions |
|---|---|---|---|
| Home | Universal welcome, search, specialty selector, featured learning and free previews | Calm abstract anatomy/science hero; small discipline-neutral medical illustrations | Explore, start a free preview, open guide |
| Discover / Resources | Search/filter row, discipline chips, resource grid | Resource thumbnails with clear type labels | Filter, save, open |
| Courses | Learning paths, discipline selector, course cards and progress | Course cover illustrations; no invented completion statistics | Open course, resume, preview |
| Clinical Training | Skill categories, case scenarios, station cards | Examination room/clinical skills diagrams and procedure-safe illustrations | Start station, view checklist |
| Flashcards | Deck selector, progress, preview cards and review queue | Card front/back with diagrams, anatomy, ECG and labeled figures | Study, flip, rate, review |
| Assessments / Practice | Exam modes, question bank filters and results | Clean question panels and simple performance visuals | Start, submit, review |
| PlayLab | Game cards and simulation area | Lightweight illustrations; label simulations accurately (e.g. 2.5D demo) | Play, resume, view learning point |
| Medical Assistant | Chat-like guidance with illustrated steps | Small contextual diagrams and section thumbnails | Ask, navigate, view instructions |
| Community / Suggestions | Clear suggestion form, category, details, status and discussion | Friendly community illustration, accessible status chips | Submit, vote, follow status |
| Store / Subscription | Product catalogue, previews, transparent prices and access terms | Product covers and card samples | Preview, purchase, manage subscription |
| Teacher / Instructor | Course creation, lesson builder, media and question tools | Studio workspace, media previews | Draft, preview, submit for review |
| Admin | Content management, pricing, payments, media library, feedback moderation and release panel | Clear operational panels, no public student data exposure | Manage, review, publish content, request release |
| About | Mission, audience, disciplines, quality standards and contact | Discipline-neutral scientific brand artwork | Contact, explore |

## Health-profession coverage
Navigation and content filters must support:
- Medicine
- Dentistry
- Pharmacy
- Nursing
- Medical Laboratory Sciences
- Physiotherapy and Rehabilitation
- Radiography and Medical Imaging
- Public Health
- Nutrition and Dietetics
- Other allied-health disciplines

A profession should appear as an available learning pathway only when published content exists. Use a clear "coming soon" state for empty pathways rather than fabricated courses.

## Medical tools and news
- Tools should be separated from general content and carry scope/limitations labels.
- Drug search must show generic name, strength/form, local availability status only when sourced, alternatives only with appropriate equivalence context, and source/date.
- ECG tool must distinguish educational interpretation from diagnosis and provide waveform explanation.
- Health news must display publisher, date, source link and editorial summary. Do not generate fictional headlines, statistics or clinical recommendations.
- Any clinical calculator must show its equation, intended population, units and limitations.

## Feedback and suggestions
- Keep suggestion entry discoverable for first-time visitors.
- Guest submissions need server-side abuse protection and a privacy notice; authenticated submissions should retain ownership and moderation rules.
- Suggested states: received, under review, planned, in progress, shipped, declined (with optional explanation).
- Admin actions must be checked server-side; never rely on hidden buttons as authorization.

## Audio player
- Use admin-managed `clinova_audio_tracks` and the existing `clinova-audio` bucket.
- Platform playlist and game audio are separate scopes.
- Browser autoplay may be blocked; a clear play control is mandatory.
- Respect pause/opt-out; provide volume and repeat controls. Advance to the next track and wrap to the first when the playlist ends.

## Release controls
- Draft changes remain in staging and are not student-visible.
- Content publishing is distinct from deploying application code.
- Application release requires CI pass, responsive review, owner approval and a rollback point.
- The admin interface must not contain a GitHub token or Supabase service-role key.


## Arabic visual reference
The approved section-by-section visual blueprint, including embedded repository images and acceptance criteria, is maintained in [`docs/CLINOVA_VISUAL_BLUEPRINT_AR.md`](CLINOVA_VISUAL_BLUEPRINT_AR.md). Keep this specification as the responsive and interaction contract; the visual blueprint supplements rather than replaces it.
