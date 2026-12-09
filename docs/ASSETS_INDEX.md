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
