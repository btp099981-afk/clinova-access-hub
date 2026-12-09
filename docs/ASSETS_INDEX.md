# Clinova Asset Register

This file is the persistent index for visual/audio assets. Update it whenever an asset is added, replaced, removed or assigned to a section.

| Asset / location | Intended use | Source / rights | Status |
|---|---|---|---|
| `bilzavo-logo.svg` | Bilzavo brand mark | Existing repository asset | Existing |
| `clinova-icon.svg` | PWA/site icon | Existing repository asset | Existing |
| `clinova-audio` Supabase Storage bucket | Admin-managed audio tracks | Upload only music with documented usage rights | Existing workflow |
| Existing SVG/CSS medical illustrations in `index.html` | UI and educational decoration | Existing source; clinical accuracy varies | Review per use |
| Approved second Clinova dashboard reference | Visual design direction | User-approved conversation reference | Design reference only; not production asset |

## Asset rules
- Never assume an image generated in a chat is already present in GitHub. It must be uploaded to the repository or a managed storage bucket before production use.
- Record filename/path, purpose, alt text, source/creator, licence/permission, upload date, dimensions and sections using the asset.
- Prefer WebP/AVIF for photographs, SVG for simple diagrams/icons, and lazy loading for below-the-fold media.
- Do not use unlicensed commercial music. Keep a visible play/pause control and respect browser autoplay restrictions.
- Clinical illustrations and diagrams require review for anatomical/clinical correctness.

## Claude delivery assets added 9 December 2026

The following files were extracted from the user-uploaded `clinova-redesign.zip` and stored locally in the repository. These are decorative visual assets, not clinical reference material.

| Asset / location | Intended use | Source / rights | Status |
|---|---|---|---|
| `assets/claude/hero-body.png` | Main dashboard medical hero | Supplied in Claude delivery ZIP; creator/licence not documented | Integrated |
| `assets/claude/robot.png` | Clinova learning assistant visual | Supplied in Claude delivery ZIP; creator/licence not documented | Integrated |
| `assets/claude/n1.png`, `n2.png`, `n3.png` | Heart, brain and clinician feature imagery | Supplied in Claude delivery ZIP; creator/licence not documented | Integrated |
| `assets/claude/ic-ecg.png`, `ic-pill.png`, `ic-heart.png`, `ic-flask.png`, `ic-bmi.png` | Medical tool and training illustrations | Supplied in Claude delivery ZIP; creator/licence not documented | Available |
| `assets/claude/f-cards.png`, `f-ecg.png`, `f-skull.png`, `f-video.png` | Flashcard, ECG, anatomy and video feature tiles | Supplied in Claude delivery ZIP; creator/licence not documented | Available |
| `assets/claude/exp.png` | Clinical learning / training visual | Supplied in Claude delivery ZIP; creator/licence not documented | Integrated |
| `assets/claude/logo.png` | Alternate Clinova logo artwork | Supplied in Claude delivery ZIP; creator/licence not documented | Available; existing brand assets retained |
| `assets/claude/phone.png` | Mobile app promotional visual | Supplied in Claude delivery ZIP; creator/licence not documented | Available |
| `assets/claude/gplay.png` | Google Play badge artwork | Supplied in Claude delivery ZIP; brand asset use not reviewed | Available |

**Rights and clinical-use note:** The archive did not include a licence or provenance manifest. Confirm usage rights before commercial/public promotion. Do not use these decorative renders to teach anatomy, interpret investigations, or make clinical decisions; use reviewed medical references for educational accuracy.
