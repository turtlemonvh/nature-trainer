"""Step 2: turn the picks in tools/picks.json into square game photos.

  python3 tools/build_photos.py WORKDIR [species-id ...]

Writes packs/flowers/photos/<id>/<observation>.webp and packs/flowers/photos.json (credits included).
The first pick is the flower's main picture.
"""
import colorsys, json, pathlib, sys, urllib.request
from concurrent.futures import ThreadPoolExecutor
from io import BytesIO
from PIL import Image, ImageOps

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / "packs/flowers"
SIZE = 560


def flowerish(p):
    h, s, v = colorsys.rgb_to_hsv(*(c / 255 for c in p))
    if s < .18:
        return v > .78
    return s > .4 and v > .45 and not .16 < h < .47


def square(im):
    """Crop to a square, sliding along the long side towards the flower."""
    w, h = im.size; n = min(w, h)
    s = im.resize((max(1, w * 48 // max(w, h)), max(1, h * 48 // max(w, h))))
    pts = [(x, y) for y in range(s.height) for x in range(s.width) if flowerish(s.getpixel((x, y)))]
    cx, cy = (sum(p[0] for p in pts) / len(pts) / s.width, sum(p[1] for p in pts) / len(pts) / s.height) if len(pts) > 15 else (.5, .5)
    x = min(max(cx * w - n / 2, 0), w - n); y = min(max(cy * h - n / 2, 0), h - n)
    return im.crop((int(x), int(y), int(x) + n, int(y) + n)).resize((SIZE, SIZE), Image.LANCZOS)


def one(sid, m):
    f = OUT / "photos" / sid / f"{m['obs']}.webp"
    if not f.exists():
        req = urllib.request.Request(m["url"].replace("/square.", "/large."), headers={"User-Agent": "nature-trainer-build/0.1"})
        im = ImageOps.exif_transpose(Image.open(BytesIO(urllib.request.urlopen(req, timeout=60).read()))).convert("RGB")
        f.parent.mkdir(parents=True, exist_ok=True)
        square(im).save(f, quality=76, method=6)
    return {"file": f"photos/{sid}/{f.name}", "by": m["by"], "license": {"cc0": "CC0", "cc-by": "CC BY 4.0"}.get(m["license"], m["license"]),
            "source": m.get("source") or f"https://www.inaturalist.org/observations/{m['obs']}"}


work = pathlib.Path(sys.argv[1]); picks = json.loads((ROOT / "tools/picks.json").read_text())
index = OUT / "photos.json"; res = json.loads(index.read_text()) if index.exists() else {}
with ThreadPoolExecutor(6) as ex:
    for sid in sys.argv[2:] or [s for s in picks if (work / s / "meta.json").exists()]:
        meta = json.loads((work / sid / "meta.json").read_text())
        res[sid] = list(ex.map(lambda i: one(sid, meta[i]), picks[sid]))
        keep = {pathlib.Path(p["file"]).name for p in res[sid]}
        for f in (OUT / "photos" / sid).glob("*.webp"):
            if f.name not in keep: f.unlink()
index.write_text(json.dumps(res, indent=1, ensure_ascii=False) + "\n")
print(sum(map(len, res.values())), "photos for", len(res), "species")
