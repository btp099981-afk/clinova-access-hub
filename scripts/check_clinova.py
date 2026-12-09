#!/usr/bin/env python3
"""Static safety checks for the Clinova single-page site.

This deliberately uses Python's HTMLParser raw-text handling so a literal
</script> accidentally inserted inside an inline JavaScript string is caught
when the extracted script is syntax-checked by Node.
"""
from html.parser import HTMLParser
from pathlib import Path
import subprocess
import json
import sys
import tempfile

SITE = Path("index.html")

class SiteParser(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=False)
        self.scripts = []
        self.current_script = None
        self.ids = []
        self.tags = []
        self.title = False
        self.viewport = False
        self.body = False
        self.body_closed = False
        self.unclosed_scripts = 0

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        self.tags.append(tag)
        if tag == "script":
            if self.current_script is not None:
                self.unclosed_scripts += 1
            self.current_script = {"src": attrs.get("src"), "parts": []}
        if "id" in attrs:
            self.ids.append(attrs["id"])
        if tag == "meta" and attrs.get("name", "").lower() == "viewport":
            self.viewport = True
        if tag == "body":
            self.body = True

    def handle_startendtag(self, tag, attrs):
        self.handle_starttag(tag, attrs)
        self.handle_endtag(tag)

    def handle_data(self, data):
        if self.current_script is not None:
            self.current_script["parts"].append(data)

    def handle_endtag(self, tag):
        if tag == "script" and self.current_script is not None:
            self.scripts.append(self.current_script)
            self.current_script = None
        elif tag == "title":
            self.title = True
        elif tag == "body":
            self.body_closed = True

def fail(message):
    print("FAIL:", message)
    sys.exit(1)

if not SITE.exists():
    fail("index.html is missing")

source = SITE.read_text(encoding="utf-8")

# PWA shell must be complete and connected to the published HTML.
manifest_path = Path("manifest.webmanifest")
worker_path = Path("sw.js")
icon_path = Path("clinova-icon.svg")
if not manifest_path.exists() or not worker_path.exists() or not icon_path.exists():
    fail("PWA manifest, service worker, or app icon is missing")
try:
    manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
except Exception as exc:
    fail(f"PWA manifest is not valid JSON: {exc}")
for key in ("name", "short_name", "start_url", "scope", "display", "icons"):
    if not manifest.get(key):
        fail(f"PWA manifest is missing required field: {key}")
if 'rel="manifest" href="./manifest.webmanifest"' not in source:
    fail("PWA manifest is not linked from index.html")
if 'serviceWorker.register("./sw.js"' not in source:
    fail("service worker is not registered by index.html")
if "beforeinstallprompt" not in source:
    fail("PWA install prompt handler is missing")

# Password recovery must provide a visible, session-backed path to update credentials.
for marker in (
    'event==="PASSWORD_RECOVERY"',
    "resetPasswordForEmail",
    "Authentication is still loading",
    "This recovery link is invalid or expired",
    "sb.auth.getSession()",
    "sb.auth.updateUser({password})",
):
    if marker not in source:
        fail(f"password recovery flow is missing required guard: {marker}")
worker_source = worker_path.read_text(encoding="utf-8")

# Flashcard reader: optional admin-provided HTTPS/local visuals and contained answer layout.
for marker in (
    'id="cardVisual"',
    'id="cardVisualImage"',
    'id="cardVisualCaption"',
    'c.metadata.image_url||c.metadata.illustration_url||c.metadata.visual_url',
    'visualImage.onerror=()=>{visualImage.classList.add("hidden")',
    'Illustration unavailable. Continue with the written explanation',
    'visualImage.onload=()=>visualImage.classList.remove("hidden")',
    'rawUrl=meta.image_url||meta.illustration_url||meta.visual_url||""',
    'parsed.protocol==="https:"||parsed.origin===location.origin',
    'meta.image_caption||labels[k]',
    'img.addEventListener("error"',
    'fallback schematic; supplied image could not be loaded.',
    '#page-flashcards .face .answer{max-height:100%;overflow-y:auto',
    '@media(max-width:600px){#page-flashcards .flashcard',
):
    if marker not in source:
        fail(f"Flashcard visual/readability regression: missing {marker}")

# Admin flashcard visual editor: metadata-only updates guarded by the existing admin role and Supabase RLS.
for marker in (
    'id="cvFlashcardVisualAdmin"',
    'id="cvVisualDeck"',
    'id="cvVisualCard"',
    'id="cvVisualUrl"',
    'id="cvVisualAlt"',
    'id="cvVisualCaption"',
    'id="cvVisualPrompt"',
    'id="cvVisualPreview"',
    "function cvVisualPreview()",
    "async function cvVisualRemoveImage()",
    "async function cvVisualLoadDecks()",
    "async function cvVisualLoadCards()",
    "async function cvVisualSaveCard()",
    "currentRole!=='admin'",
    "sb.from('clinova_flashcards').update({metadata})",
    "cv40ScrollTo('cvFlashcardVisualAdmin')",
):
    if marker not in source:
        fail(f"Flashcard visual admin editor regression: missing {marker}")
visual_save_start = source.index("async function cvVisualSaveCard()")
visual_save_end = source.index("\n}", visual_save_start)
if "update({front_content" in source[visual_save_start:visual_save_end]:
    fail("Visual editor must not update or overwrite card question text")

# Flashcards active-recall guide: a short orientation without altering deck access or review controls.
for marker in (
    'id="cvFlashIntroTitle"',
    'class="cv-flash-steps"',
    'RECALL · REVEAL · REPEAT',
    'Think first',
    'Reveal & learn',
    'Rate recall',
    '@media(max-width:760px){.cv-flash-intro',
):
    if marker not in source:
        fail(f"Flashcards learning guide regression: missing {marker}")
if source.count('class="cv-flash-intro"') != 1:
    fail("Flashcards page must contain exactly one active-recall introduction")

# Clinical Training hub: distinct, accessible categories and responsive design.
for marker in (
    'id="cvTrainingHeading"',
    'class="cv-training-grid"',
    'class="cv-training-note"',
    'aria-label="Open OSCE learning collection"',
    'aria-label="Open OSPE learning collection"',
    'aria-label="Open OSCP learning collection"',
    'aria-label="Open history taking learning collection"',
    'aria-label="Open clinical examination learning collection"',
    'aria-label="Open clinical procedures learning collection"',
    'aria-label="Open communication skills learning collection"',
    'aria-label="Open clinical cases learning collection"',
    '@media(max-width:1050px){.cv-training-grid',
    '@media(max-width:480px){.cv-training-hub',
    'prefers-reduced-motion:reduce){.cv-training-card',
):
    if marker not in source:
        fail(f"Clinical Training experience regression: missing {marker}")
if source.count('class="cv-training-card"') != 8:
    fail("Clinical Training must contain exactly eight skill-area entry cards")

# Assessments hub: four accessible practice formats and responsive layout.
for marker in (
    'id="cvAssessmentHeading"',
    'class="cv-assessment-grid"',
    'aria-label="Open MCQ question bank"',
    'aria-label="Open clinical cases"',
    'aria-label="Open mock examinations"',
    'aria-label="Open interactive ECG studio"',
    '@media(max-width:900px){.cv-assessment-grid',
    'prefers-reduced-motion:reduce){.cv-assessment-card',
):
    if marker not in source:
        fail(f"Assessments experience regression: missing {marker}")
if source.count('class="cv-assessment-card"') != 4:
    fail("Assessments hub must contain exactly four practice-format cards")

# Administrator flashcard visual studio: editable illustration metadata is wired.
for marker in (
    'id="cvFlashcardVisualAdmin"',
    'id="cvVisualDeck"',
    'id="cvVisualCard"',
    'id="cvVisualUrl"',
    'id="cvVisualAlt"',
    'id="cvVisualCaption"',
    'id="cvVisualPrompt"',
    'function cvVisualLoadDecks()',
    'async function cvVisualLoadCards()',
    'function cvVisualLoadCard()',
    'async function cvVisualSaveCard()',
    "sb.from('clinova_flashcards').update({metadata})",
):
    if marker not in source:
        fail(f"Flashcard visual editor regression: missing {marker}")

# Administrator course authoring: verify the existing RLS-backed workflow stays wired.
for marker in (
    'id="clinovaContentStudio"',
    'function csAdmin(){return !!(sb&&currentUser&&currentRole===\'admin\')}',
    'async function csLoadProducts()',
    'async function csSaveModule()',
    'async function csLoadLessons(moduleId)',
    'async function csSaveLesson()',
    'async function csUploadLessonMedia()',
    'async function csToggleMedia(id,is_published)',
    'async function csToggleProductStatus()',
    'id="csLessonStatus"',
    'id="csMediaSource"',
):
    if marker not in source:
        fail(f"Administrator Content Studio regression: missing {marker}")

# Universal content studio must match the deployed Supabase schema (no phantom preview_content column).
for marker in (
    "from('clinova_content_items').select('id,slug,title,title_ar,content_type,access_level,status,sort_order,section_id,product_id,summary,content,estimated_minutes",
    "summary:document.getElementById('cuSummary').value.trim(),content,access_level",
    "document.getElementById('cuContent').value=JSON.stringify(x.content||{},null,2)",
    "document.getElementById('cuSummary').value=x.summary||''",
):
    if marker not in source:
        fail(f"Universal content studio schema mismatch: missing {marker}")
if "preview_content" in source or "cuPreviewContent" in source:
    fail("Universal content studio references a column/input absent from the deployed schema")

# Smart medical media must call the authenticated Edge Function and retain review-before-publish.
for marker in (
    'id="cvMediaQuery"',
    'async function cvCallMedicalMedia(body)',
    "sb.functions.invoke('clinova-medical-media',{body})",
    'async function cvSearchMedicalMedia()',
    'async function cvImportMedicalMedia(index)',
    'async function cvGenerateMedicalMedia()',
    'is_published:false',
    'source_attribution',
):
    if marker not in source:
        fail(f"Smart Medical Media regression: missing {marker}")

# Smart medical media Edge Function: administrator-only, licensed-source verification, private storage, draft-only inserts.
media_fn = Path("supabase/functions/clinova-medical-media/index.ts")
if not media_fn.exists():
    fail("Medical media Edge Function source is missing")
media_source = media_fn.read_text(encoding="utf-8")
for marker in (
    'from("clinova_profiles").select("role")',
    'profile?.role !== "admin"',
    'https://commons.wikimedia.org/w/api.php',
    'upload.wikimedia.org',
    'freeLicense',
    'from("clinova-learning-media")',
    'from("clinova_learning_media").insert',
    'is_published: false',
    'OPENAI_API_KEY',
    'model: "gpt-image-1"',
):
    if marker not in media_source:
        fail(f"Medical media Edge Function regression: missing {marker}")
if "SUPABASE_SERVICE_ROLE_KEY" in source:
    fail("Service role secret must never appear in browser HTML")

# Instructor Studio must remain draft-only and submit work for admin review.
for marker in (
    'async function tsCreateProduct()',
    'async function tsCreateDeck()',
    'async function tsAddCard()',
    'async function tsSubmitProduct(id)',
    'status:"review"',
):
    if marker not in source:
        fail(f"Instructor Studio regression: missing {marker}")

# PlayZone game controls and terminal states must remain wired, not merely styled.
for marker in (
    "function pzClear2048Input()",
    "document.addEventListener('keydown',pz2048KeyHandler)",
    "function pz2048HasMoves()",
    "pz2048Ended=true",
    "window.removeEventListener('resize',pzRunner.resize)",
    "g.resize=resize;window.addEventListener('resize',resize,{passive:true})",
    "data-run=",
    "Move one lane left",
):
    if marker not in source:
        fail(f"PlayZone interaction regression: missing {marker}")
if 'data-run="jump"' in source or 'data-run="slide"' in source:
    fail("Bloodstream Runner exposes vertical controls that do not affect collision logic")
for asset in ("./index.html", "./manifest.webmanifest", "./clinova-icon.svg"):
    if asset not in worker_source:
        fail(f"offline shell does not cache required asset: {asset}")
parser = SiteParser()
parser.feed(source)
parser.close()

if parser.current_script is not None:
    parser.unclosed_scripts += 1
if parser.unclosed_scripts:
    fail(f"{parser.unclosed_scripts} inline script element(s) were not closed correctly")
if not parser.viewport:
    fail("responsive viewport meta tag is missing")
if not parser.body or not parser.body_closed:
    fail("body element is missing or not closed")
if len(parser.scripts) == 0:
    fail("no script elements were found")

inline_count = 0
for index, item in enumerate(parser.scripts, 1):
    if item["src"]:
        continue
    code = "".join(item["parts"])
    if not code.strip():
        continue
    inline_count += 1
    with tempfile.NamedTemporaryFile("w", suffix=f"-script-{index}.js", encoding="utf-8") as tmp:
        tmp.write(code)
        tmp.flush()
        check = subprocess.run(
            ["node", "--check", tmp.name],
            text=True,
            stdout=subprocess.PIPE,
            stderr=subprocess.STDOUT,
        )
    if check.returncode:
        print(check.stdout)
        fail(f"inline JavaScript block #{index} has a syntax error")

# Detect the exact family of failure seen previously: JavaScript tail text
# rendered into the document after a prematurely terminated script element.
leak_markers = (
    "w.document.close();w.focus();w.print()}; function enhance()",
    "document.querySelectorAll('#page-dashboard .table-wrap')",
    "Administration data ·",
)
for marker in leak_markers:
    if marker in source and marker not in "".join(
        "".join(x["parts"]) for x in parser.scripts
    ):
        fail(f"possible leaked JavaScript text outside script elements: {marker[:45]}")

print(
    f"PASS: index.html parsed; {len(parser.scripts)} script elements, "
    f"{inline_count} inline JavaScript blocks syntax-checked; "
    "responsive viewport and body structure present."
)
