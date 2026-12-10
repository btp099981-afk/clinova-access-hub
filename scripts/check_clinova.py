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

# Stitch production homepage is the approved visual source.
if 'Clinova — Your Medical Learning Hub' not in source or 'id="sidebar"' not in source or 'id="mobile-menu-btn"' not in source:
    fail("approved Stitch homepage is not the active production document")

worker_source = worker_path.read_text(encoding="utf-8")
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

# The Stitch shell is the public landing page; app.html preserves the complete
# authenticated learning workspace and its Supabase-backed payment workflows.
app_path = Path("app.html")
if not app_path.exists():
    fail("Supabase-connected learning workspace app.html is missing")
app_source = app_path.read_text(encoding="utf-8")
for marker in ("createClient", "sb_publishable_", "signInWithPassword", "resetPasswordForEmail",
               "clinova_get_deck_catalog", "clinova_get_deck_cards",
               "clinova_payment_requests", "clinova_approve_payment",
               "clinova_reject_payment", "clinova_profiles", "function go(page)"):
    if marker not in app_source:
        fail(f"restored learning workspace is missing required integration: {marker}")

# The learning workspace is a separate route behind the approved Stitch landing page.
for marker in (
    'id="clinovaApprovedHomeFrame"',
    'src="./stitch-design/clinova-stitch.html"',
    'id="cvFlashcardVisualAdmin"',
    'id="cvFlashIntroTitle"',
    'id="cvTrainingHeading"',
    'id="cvAssessmentHeading"',
    'cvHealthNewsState',
    'cvGlobalAudioPlayer',
    'cvGlobalAudioShuffle',
    'cvCallMedicalMedia',
    'clinova-admin-release',
    'cvCommunityComposer',
):
    if marker not in app_source:
        fail(f"learning workspace feature is missing: {marker}")

app_parser = SiteParser()
app_parser.feed(app_source)
app_parser.close()
if app_parser.current_script is not None or app_parser.unclosed_scripts:
    fail("app.html contains an unclosed script element")
app_inline_count = 0
for index, item in enumerate(app_parser.scripts, 1):
    if item["src"]:
        continue
    code = "".join(item["parts"])
    if not code.strip():
        continue
    app_inline_count += 1
    with tempfile.NamedTemporaryFile("w", suffix=f"-app-script-{index}.js", encoding="utf-8") as tmp:
        tmp.write(code)
        tmp.flush()
        check_result = subprocess.run(
            ["node", "--check", tmp.name],
            text=True,
            stdout=subprocess.PIPE,
            stderr=subprocess.STDOUT,
        )
    if check_result.returncode:
        print(check_result.stdout)
        fail(f"app.html inline JavaScript block #{index} has a syntax error")
print(f"PASS: app.html parsed; {len(app_parser.scripts)} script elements, "
      f"{app_inline_count} inline JavaScript blocks syntax-checked; "
      "Supabase auth, recovery, flashcards and payment integrations are present.")
