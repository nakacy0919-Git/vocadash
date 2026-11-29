"""Render only visually verified, linked Factbook source pages as 16:9 WebP assets."""
import argparse
import json
from pathlib import Path

import fitz
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser()
parser.add_argument("pdf", type=Path)
parser.add_argument("--missing-only", action="store_true", help="Keep existing images and render only newly reviewed pages")
args = parser.parse_args()
data = json.loads((ROOT / "src/data/factbookExamples.json").read_text())
assert args.pdf.stat().st_size == 284293382, "Wrong source PDF"
doc = fitz.open(args.pdf)
assert len(doc) == data["sourcePages"] == 1851
# 1595 is a manually reviewed sequence-based reference for untitled No.265.
# It is not a confirmed video correspondence.
pages = sorted({p for e in data["examples"] if e.get("textVerification") == "visual" and e.get("videoIds") for p in e["pages"]} | {1595})
folder = ROOT / "public/images/factbook-slides"
folder.mkdir(parents=True, exist_ok=True)
for number in pages:
    if args.missing_only and (folder / f"{number}.webp").is_file():
        continue
    page = doc[number - 1]
    rect = page.rect
    height = rect.width * 9 / 16
    assert abs(rect.width / rect.height - 1.414) < .04, number
    clip = fitz.Rect(rect.x0, rect.y0 + (rect.height-height)/2, rect.x1, rect.y0 + (rect.height+height)/2)
    pix = page.get_pixmap(matrix=fitz.Matrix(1.5, 1.5), clip=clip, alpha=False)
    image = Image.frombytes("RGB", (pix.width, pix.height), pix.samples)
    image.save(folder / f"{number}.webp", quality=85, method=6)
manifest = {"sourcePages": len(doc), "pages": pages, "format": "webp", "crop": "centered 16:9 slide"}
(ROOT / "src/data/factbookSlideImages.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n")
print(f"Rendered {len(pages)} verified linked pages")
