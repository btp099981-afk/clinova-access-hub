# Clinova — Master Visual & Product Reference
> Canonical handoff document for future ChatGPT sessions and collaborators. Read this file before changing Clinova's interface or structure.

## 1. Source-of-truth visual reference

- Repository: https://github.com/btp099981-afk/clinova-access-hub
- Branch: `main`
- Reference image: [file_00000000378481f4aa42572e57b3cb21.png](https://github.com/btp099981-afk/clinova-access-hub/blob/main/file_00000000378481f4aa42572e57b3cb21.png)
- Raw image: https://raw.githubusercontent.com/btp099981-afk/clinova-access-hub/main/file_00000000378481f4aa42572e57b3cb21.png

The reference image was retrieved from the repository and visually inspected on 2026-12-09. It shows a premium Arabic-first medical learning hub: deep navy left sidebar, bright blue/white central workspace, large medical hero artwork, a Clinova AI assistant panel on the right, compact medical tools, health-news cards, free interactive learning content, a Clinova community panel, and a dark navy footer strip.

**Non-negotiable direction:** reproduce the composition, hierarchy, palette, depth, glow, rounded panels, and medical-learning atmosphere of the reference. Do not replace it with a generic LMS, generic social network, plain dashboard, or unrelated redesign. Responsive layouts may rearrange components on mobile but must preserve the same identity and priorities.

## 2. Visual system

- Primary navy: sidebar, footer, assistant surfaces, premium content panels.
- Primary blue/cyan: calls to action, active navigation, highlights, interactive states.
- White / very pale blue: main workspace and cards.
- Use soft gradients, restrained glass-like highlights, subtle shadows, luminous cyan edges, rounded cards, and layered depth.
- Medical imagery should look polished, credible, educational, and consistent; avoid childish cartoons and clutter.
- Arabic is the default interface language with correct RTL layout. English must remain supported with correct LTR layout. Keep medical terminology accurate.
- Keep text readable on mobile; avoid tiny labels and excessive animation.

## 3. Home page composition

1. **Persistent left navigation (desktop):** Clinova by Bilzavo logo; Home; Courses; Interactive Flashcards; Clinical Training; Assessments; Medical Tools; Health News; Store; Community; About. Highlight the active item in bright blue. On mobile, convert to a compact drawer/bottom navigation without losing access.
2. **Top utility bar:** global search, Arabic/English switch, notifications, account/profile.
3. **Hero zone:** large medical 3D/illustrative scene on the left (anatomy, heart, DNA, books, stethoscope); central Clinova title and concise value proposition; clear primary CTA and secondary demo CTA.
4. **Clinova AI assistant:** prominent right-side panel on desktop, friendly professional medical robot/assistant illustration, online/status indicator, welcome message, and useful quick prompts. It must be a functional assistant entry point, not decoration.
5. **Medical tools strip:** compact, visually distinct tiles for drug lookup and interaction checking, BMI/health indicators, interactive ECG, heart-rate calculator, and lab-result interpretation. Tool availability and medical safety notices must be clear.
6. **Health news:** right-side latest-news panel with thumbnail, headline, date, and open/read action. Show trustworthy, dated sources; distinguish news from educational content; never invent headlines or dates.
7. **Free learning content:** carousel/grid of free video lessons, interactive ECG, flashcards, anatomy atlas, and short learning experiences. Clearly mark free content and show a real preview.
8. **Interactive learning feature:** a larger visual promotional panel for a practical activity, clinical case, anatomy exploration, or quiz.
9. **Clinova community:** visible near the lower part of the home page, for learner questions, suggestions, and discussion. Keep it education-focused; do not let it turn the whole platform into a Facebook-like social feed.
10. **Footer:** Clinova by Bilzavo identity, concise mission, useful platform links, social/contact links, and app/install CTA where applicable.

## 4. Section visual direction and image briefs

Use one coherent visual family matching the source image. Each section should have a distinct hero/thumbnail image, not the same generic stock image reused everywhere. Images are illustrative direction; actual lesson/news/product content must be grounded in its real data.

| Section | Main image / visual scene | Supporting visuals |
|---|---|---|
| Courses | Premium 3D medical library: open medical book, glowing anatomical heart, digital learning screens | Course cover art by specialty: cardiology, respiratory, surgery, renal, neurology, etc. |
| Interactive Flashcards | Floating stack of luminous blue/white study cards with a medical icon and subtle 3D depth | Card fronts/backs, progress, locked/free states, subject-specific thumbnails |
| Clinical Training | Realistic clinical simulation room with clinician examining a patient and diagnostic monitor | Separate icons/scenes for history taking, physical examination, OSCE/OSPE stations, communication |
| Assessments | Digital exam workstation with MCQ sheet, timer, checklist, and clinical ECG monitor | MCQ, mock exam, progress, results and skill-assessment illustrations |
| Medical Tools | Clean medical workstation with calculator, ECG trace, medicine capsule and lab tubes | Individual tool icons; each tool tile must accurately represent its function |
| Health News | Professional medical newsroom visual with globe, hospital/medical research imagery | Real article thumbnails from the cited publisher; headline, source and publication date |
| Store | Premium medical learning product display: printed A6 flashcards, digital deck and course package | Actual product covers, codes, price, preview and purchase/access state |
| Community | Welcoming group of medical learners collaborating around a case in a modern study space | Discussion, question, poll and suggestion illustrations; restrained community UI |
| About Clinova | Medical knowledge connected by a luminous network/globe, book and caduceus-inspired mark | Mission, quality standards, learning approach and Bilzavo attribution |
| Student dashboard | Personalized learning cockpit with progress ring, current course and next task | Saved cards, recent lessons, achievements and subscription/access status |
| Instructor studio | Professional educator workspace with lesson builder, media preview and learner analytics | Course outline, upload/replace media, draft/publish states |
| Admin dashboard | Secure operations console with payment requests, products, prices, discounts and user access | Tables, status chips and charts; functional controls take priority over decorative imagery |

### Image production rules
- Prefer original generated medical illustrations or properly licensed assets; do not use random copyrighted textbook scans.
- Keep the same navy/blue/cyan/white palette and lighting language throughout.
- Use wide 16:9 art for hero banners, 4:3 or 1:1 for section cards, and small consistent icons for tools.
- Keep important anatomy accurate. Do not generate misleading clinical findings, drug packaging, or fabricated research/news.
- Images should be editable/replacable by an authorized admin. Store image paths/URLs in content data rather than hard-coding them throughout the UI.
- For news, use the publisher's real article thumbnail when permitted; never generate a fake thumbnail that implies a real report.

## 5. Functional and product requirements

- Clinova is a medical education platform, not a social network.
- Core modules: Home, Courses, Clinical Training (history taking, examination, OSCE/OSPE/OSCP), Digital Flashcards, Assessments, Medical Tools, Health News, Store, Community, About.
- Include student accounts, instructor studio, and a protected admin dashboard.
- Preserve existing working Supabase authentication, profiles, payment requests, subscriptions, product/deck access, and review/content structures. Inspect the current code and schema before changing them.
- Manual payment flow: admin-editable payment methods and instructions; proof upload; review/approve/reject workflow; clear student status. Never expose private payment proofs publicly.
- Product prices, subscription prices, discount codes/values/validity, and product availability must be admin-managed without editing or redeploying front-end HTML.
- Flashcard product codes are reusable identifiers, not one-time activation codes. Keep product identity, print batch/edition, and individual copy serial separate.
- Preview policy: show the first five cards free per product, then gate remaining cards according to access. A card front and back count as one card.
- Medical illustrations in lessons should be suggested/assigned by topic automatically where possible, but remain editable and replaceable by the admin.
- Maintain privacy of the founder; do not add personal founder details to public pages.
- Design for low-bandwidth users and mobile-first use: optimize/compress images, lazy-load below-fold media, avoid heavy animation, and provide clear loading/error states.

## 6. Implementation workflow for every future session

1. Read this document first.
2. Open and inspect the exact reference image linked above; do not rely only on a textual description.
3. Inspect the current repository tree and current deployed HTML/JS/CSS before editing. Do not assume prior code state.
4. Identify what is already implemented and working; preserve it.
5. Propose/perform coherent grouped changes rather than repeated tiny redesigns.
6. Validate links, responsive layout, RTL/LTR, authentication, and relevant Supabase flows before claiming completion.
7. Commit changes to the correct branch and report exact files changed and what remains unverified.
8. If a new session starts, the user can say: **“Use the Clinova GitHub master reference”** and the assistant should retrieve this file and the image before continuing.

## 7. Explicit design acceptance checklist

- [ ] Main page visibly matches the supplied reference image's layout and visual identity.
- [ ] Navy sidebar and blue/white 3D medical hero are present.
- [ ] Clinova AI assistant is visible on the right on desktop.
- [ ] Medical tools are visible as compact tiles.
- [ ] Latest health news is visible with real source/date information.
- [ ] Free interactive learning content and flashcard previews are visible.
- [ ] Clinova community appears near the lower home-page area without dominating the platform.
- [ ] Footer identity and useful links are present.
- [ ] Each major section has its own matching visual/illustration.
- [ ] Arabic RTL and English LTR both work.
- [ ] Mobile layout remains usable and visually consistent.
- [ ] Existing authentication, payments, subscriptions, and access controls remain functional.

---
Last verified reference inspection: 2026-12-09.

## 8. Release and administrator publication gate — mandatory

**No update may become visible to students or public visitors automatically.** Uploading code, saving content, committing to GitHub, merging a pull request, or completing a CI workflow is not permission to publish.

### Content and learning materials
- Lessons, courses, flashcard decks, illustrations, news items, recommendations, and instructor submissions must remain in draft/review state until an authorized Clinova administrator reviews them.
- The administrator must publish or unpublish these items from the protected Clinova Admin Dashboard. Student-facing queries must expose only published/approved records, subject to the existing access and subscription rules.
- Uploaded or generated medical images must remain unpublished drafts until administrator review, including source/license attribution where applicable.

### Platform/interface releases
- A new website build must first be committed to the staging branch and pass the HTML/JavaScript checks plus responsive/mobile interaction tests.
- Keep the current production site unchanged while staging is being reviewed. Do not auto-deploy staging or publish on ordinary pushes/merges.
- The production release must require an explicit administrator approval action from the protected Clinova Admin Dashboard. The approval must be authenticated, role-checked, auditable, and tied to the exact tested commit/release candidate. A failed check, missing approval, or changed candidate must block publication.
- The existing GitHub Actions manual release workflow is only a temporary/manual release mechanism; it is not a substitute for the requested in-platform administrator publishing control. Implement and verify the Admin Dashboard release control before claiming that platform releases can be published there.
- Never claim that a platform update was published until the administrator approval and production deployment are both confirmed. Report the candidate commit, test results, and release status clearly.

### Non-negotiable safeguards
- Preserve the currently working production site and all authentication, roles, subscriptions, payments, content access, and Supabase data flows.
- No automatic publication from instructor submissions, media generation/import, content saves, GitHub commits, or successful CI runs.
- If the admin release control is not yet implemented or cannot safely trigger a deployment, leave the candidate in staging and state that limitation honestly.

## 9. Administrator-controlled production publishing — implementation gate

- The staging build must remain unpublished until an authenticated Clinova administrator explicitly approves it from the protected Admin Dashboard.
- The dashboard release button calls the server-side Supabase Edge Function `clinova-admin-release`; no GitHub credential may appear in browser code.
- The Edge Function verifies the caller's Supabase session and `clinova_profiles.role = 'admin'`, reads the exact current staging commit, and dispatches the production workflow with that immutable commit SHA.
- GitHub Actions rejects the request if the staging branch has changed since approval, reruns the HTML/JavaScript and Playwright mobile tests against that exact SHA, and only then merges it to `main`.
- Required one-time server secret: `CLINOVA_GITHUB_RELEASE_TOKEN`, a fine-grained GitHub token restricted to this repository with Contents: read and Actions: write permissions. Store it only in Supabase Edge Function secrets. Never put it in HTML, GitHub public files, or client-side settings.
- If that secret is absent, the dashboard must report that publishing is not configured; do not imply that the update was published.
- Successful dispatch is not successful publication. Confirm the workflow completed and GitHub Pages deployed the new `main` commit before reporting release success.
- This release gate applies to website code. Learning materials, products, illustrations, announcements, news, and instructor submissions continue to require their separate administrator review/publication controls in Supabase.
