from PIL import Image, ImageChops, ImageEnhance
from skimage.metrics import structural_similarity
import numpy as np, json, os

reference_path = "file_00000000378481f4aa42572e57b3cb21.png"
candidate_path = "artifacts/clinova-desktop-reference.png"
out_dir = "artifacts"
os.makedirs(out_dir, exist_ok=True)
ref = Image.open(reference_path).convert("RGB")
cand = Image.open(candidate_path).convert("RGB")
if ref.size != cand.size:
    raise SystemExit(f"Dimension mismatch: reference={ref.size}, candidate={cand.size}")

# Visual diagnostics: blend, amplified absolute difference, and per-region metrics.
Image.blend(ref, cand, 0.5).save(os.path.join(out_dir, "reference-alpha-overlay.png"))
diff = ImageChops.difference(ref, cand)
ImageEnhance.Contrast(diff).enhance(3.0).save(os.path.join(out_dir, "reference-difference-heatmap.png"))

a, b = np.asarray(ref), np.asarray(cand)
mae = float(np.abs(a.astype(np.int16)-b.astype(np.int16)).mean())
ssim = float(structural_similarity(a, b, channel_axis=2, data_range=255))
# Region boundaries are taken from the documented reference layout (1672x941).
regions = {
  "sidebar": (0, 0, 185, 941),
  "topbar": (185, 0, 1672, 84),
  "hero": (185, 84, 1672, 408),
  "tools_news": (185, 408, 1672, 620),
  "interactive_content": (185, 620, 1672, 852),
  "footer": (185, 852, 1672, 941)
}
region_metrics = {}
for name, (x1, y1, x2, y2) in regions.items():
    ra, rb = a[y1:y2, x1:x2], b[y1:y2, x1:x2]
    region_metrics[name] = {
      "ssim": round(float(structural_similarity(ra, rb, channel_axis=2, data_range=255)), 6),
      "mae": round(float(np.abs(ra.astype(np.int16)-rb.astype(np.int16)).mean()), 3)
    }
result = {
  "reference": reference_path, "candidate": candidate_path,
  "width": ref.width, "height": ref.height,
  "ssim": round(ssim, 6),
  "mean_absolute_pixel_error_0_255": round(mae, 3),
  "mean_absolute_similarity_percent": round(100*(1-mae/255), 2),
  "region_metrics": region_metrics,
  "diagnostic_images": ["reference-alpha-overlay.png", "reference-difference-heatmap.png"]
}
with open(os.path.join(out_dir, "visual-parity-report.json"), "w") as f:
    json.dump(result, f, indent=2)
print(json.dumps(result, indent=2))
