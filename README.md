CLINOVA ACCESS HUB
=================

Purpose
-------
This folder contains the current data files and front-end script for the
Clinova Access Hub prototype. Keep the filenames exact because cards-ui.js
loads the JSON files by name.

CURRENT FILES
-------------
1. index.html
   Existing website interface. It is intentionally not changed in this update.

2. products.json
   Product registry. Each product entry currently includes:
   - section: existing website section identifier (legacy metadata)
   - title: English and Arabic product titles
   - productCode: permanent product code used to locate the product
   - contentType: content category, e.g. flashcards
   - dataFile: JSON file containing the product's content
   - freePreviewLimit: number of cards available for preview
   - ownerId / publisherId / licenseType: future-ready ownership metadata.
     These fields are metadata only; marketplace, licensing, and revenue
     sharing are not implemented yet.

3. cards.json
   Existing flashcard content file. Do not replace it with an empty file.
   The current cards-ui.js expects the top-level object to be keyed by the
   exact productCode, for example:

   {
     "CH-01-001": [
       {
         "id": "1",
         "title": {"en": "Card title", "ar": "عنوان البطاقة"},
         "description": {"en": "Short description", "ar": "وصف مختصر"},
         "front": "<p>Front content</p>",
         "back": "<p>Back content</p>"
       }
     ]
   }

   Cards can be supplied as an array or as an object keyed by card ID.
   The viewer accepts front/back or frontHtml/backHtml fields. HTML content
   is inserted into the page, so only trusted, reviewed content should be used.

4. cards-ui.js
   Loads products.json and the selected product's dataFile, finds a product
   by its exact productCode, renders cards, switches between front and back,
   and supports previous/next navigation.
   The product's freePreviewLimit is used; if missing or invalid, the
   fallback is 5 cards.

5. exams.json
   Reserved data file for future exam products. It currently contains an
   empty products object. Exam rendering, authoring, checkout, and access
   control are not implemented by the current cards-ui.js.

6. clinical-examinations.json
   Reserved data file for future clinical examination products. It currently
   contains an empty products object. Rendering and management are not yet
   implemented by the current cards-ui.js.

7. areas.json
   Existing area registry. Preserve it; it is not modified by this update.

ADDING A FLASHCARD PRODUCT
--------------------------
1. Add a new product entry in products.json.
2. Give it a unique, permanent productCode. Do not reuse existing codes.
3. Set contentType to "flashcards".
4. Set dataFile to "cards.json" unless a separate supported JSON file is
   deliberately configured.
5. Set freePreviewLimit to the intended preview count (currently 5).
6. Add the card collection to cards.json under the exact productCode.
7. Test the product code, title, language switching, front/back controls,
   card navigation, and preview boundary on the published site.

IMPORTANT ACCESS AND SECURITY LIMITATION
----------------------------------------
The current preview lock is a front-end display rule only. The browser
downloads the JSON file containing the product's cards. Therefore, hiding
cards after the preview limit does NOT protect paid card content; a visitor
may still inspect publicly delivered JSON data.

Do not place confidential or paid-only content in public JSON files and
assume it is protected. Before commercial paid access is launched, implement
a backend that authenticates users, verifies subscriptions or purchases,
and sends only the content each user is authorized to access. Never put
bank credentials, secret API keys, or private payment data in these files.

FUTURE-READY METADATA
--------------------
ownerId, publisherId, and licenseType are preparatory product metadata only.
They do not currently create author accounts, marketplace listings, contracts,
commission calculations, or revenue sharing. Those require a later backend
and explicit business rules.

SAFE UPDATE WORKFLOW
--------------------
- Keep a backup of the currently working website files before replacing them.
- Upload related, reviewed files together.
- Do not overwrite cards.json or areas.json with blank templates.
- Test the published GitHub Pages site after deployment.
- Do not print large batches of physical cards until QR access and the full
  purchase-to-access flow have been tested end to end.

END
 
