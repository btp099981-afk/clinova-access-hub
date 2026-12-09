from PIL import Image
from skimage.metrics import structural_similarity
import numpy as np, json, os
reference_path = "file_00000000378481f4aa42572e57b3cb21.png"
candidate_path = "artifacts/clinova-candidate-1672x941.png"
ref = Image.open(reference_path).convert("RGB")
cand = Image.open(candidate_path).convert("RGB")
if ref.size != cand.size:
    raise SystemExit(f"Dimension mismatch: reference={ref.size}, candidate={cand.size}")
a, b = np.asarray(ref), np.asarray(cand)
mae = float(np.abs(a.astype(np.int16)-b.astype(np.int16)).mean())
ssim = float(structural_similarity(a, b, channel_axis=2, data_range=255))
result = {
  "reference": reference_path, "candidate": candidate_path,
  "width": ref.width, "height": ref.height,
  "ssim": round(ssim, 6),
  "mean_absolute_pixel_error_0_255": round(mae, 3),
  "mean_absolute_similarity_percent": round(100*(1-mae/255), 2)
}
os.makedirs("artifacts", exist_ok=True)
with open("artifacts/visual-parity-report.json","w") as f: json.dump(result,f,indent=2)
print(json.dumps(result,indent=2))
