"""Step 2: turn the picks in tools/picks.json into square game photos.

  python3 tools/build_photos.py WORKDIR [species-id ...]

Writes packs/<pack>/photos/<id>/<observation>.webp and packs/<pack>/photos.json (credits included).
The first pick is the main picture. A pick is a photo's number on the contact sheet, or
[number, x, y, size] to choose the square: its center, and its side as a share of the short side.
"""
import colorsys, json, pathlib, sys, time, urllib.request
from concurrent.futures import ThreadPoolExecutor
from io import BytesIO
from PIL import Image, ImageOps

ROOT = pathlib.Path(__file__).resolve().parent.parent
PACKS = {i["id"]: f.parent for f in ROOT.glob("packs/*/pack.json") for i in json.loads(f.read_text())["items"]}
SIZE = 560


def flowerish(p):
    h, s, v = colorsys.rgb_to_hsv(*(c / 255 for c in p))
    if s < .18:
        return v > .78
    return s > .4 and v > .45 and not .16 < h < .47


def square(im, at, flower):
    """Crop to a square: where the pick says, or slid along the long side towards the flower."""
    w, h = im.size; n = min(w, h)
    if at or not flower:
        cx, cy, size = at or (.5, .5, 1); n = int(n * size)
        x = min(max(cx * w - n / 2, 0), w - n); y = min(max(cy * h - n / 2, 0), h - n)
        return im.crop((int(x), int(y), int(x) + n, int(y) + n)).resize((SIZE, SIZE), Image.LANCZOS)
    s = im.resize((max(1, w * 48 // max(w, h)), max(1, h * 48 // max(w, h))))
    pts = [(x, y) for y in range(s.height) for x in range(s.width) if flowerish(s.getpixel((x, y)))]
    cx, cy = (sum(p[0] for p in pts) / len(pts) / s.width, sum(p[1] for p in pts) / len(pts) / s.height) if len(pts) > 15 else (.5, .5)
    x = min(max(cx * w - n / 2, 0), w - n); y = min(max(cy * h - n / 2, 0), h - n)
    return im.crop((int(x), int(y), int(x) + n, int(y) + n)).resize((SIZE, SIZE), Image.LANCZOS)


def one(sid, m, at=None):
    f = PACKS[sid] / "photos" / sid / f"{m['obs']}.webp"
    if not f.exists():
        req = urllib.request.Request(m["url"].replace("/square.", "/large."), headers={"User-Agent": "nature-trainer-build/0.1"})
        for wait in (2, 5, 15, 0):
            try: data = urllib.request.urlopen(req, timeout=60).read(); break
            except OSError:
                if not wait: raise
                time.sleep(wait)
        im = ImageOps.exif_transpose(Image.open(BytesIO(data))).convert("RGB")
        f.parent.mkdir(parents=True, exist_ok=True)
        square(im, at, PACKS[sid].name == "flowers").save(f, quality=76, method=6)
    return {"file": f"photos/{sid}/{f.name}", "by": m["by"], "license": {"cc0": "CC0", "cc-by": "CC BY 4.0"}.get(m["license"], m["license"]),
            "source": m.get("source") or f"https://www.inaturalist.org/observations/{m['obs']}"}


work = pathlib.Path(sys.argv[1]); picks = json.loads((ROOT / "tools/picks.json").read_text())
res = {d: json.loads((d / "photos.json").read_text()) if (d / "photos.json").exists() else {} for d in set(PACKS.values())}
with ThreadPoolExecutor(6) as ex:
    for sid in sys.argv[2:] or [s for s in picks if (work / s / "meta.json").exists()]:
        meta = json.loads((work / sid / "meta.json").read_text()); d = PACKS[sid]
        res[d][sid] = list(ex.map(lambda p: one(sid, meta[p[0]], p[1:]) if isinstance(p, list) else one(sid, meta[p]), picks[sid]))
        keep = {pathlib.Path(p["file"]).name for p in res[d][sid]}
        for f in (d / "photos" / sid).glob("*.webp"):
            if f.name not in keep: f.unlink()
for d, r in res.items():
    if r: (d / "photos.json").write_text(json.dumps(r, indent=1, ensure_ascii=False) + "\n")
    print(d.name, sum(map(len, r.values())), "photos for", len(r), "species")
