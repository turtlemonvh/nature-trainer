"""A second source of candidates, for garden varieties few people log on iNaturalist: Wikimedia Commons.

  python3 tools/fetch_commons.py WORKDIR species-id "search words" ["more words" ...]

Words like "Category:Iris (cultivars)" list that category instead, which works when search is busy.
Same output as fetch_candidates.py. Keeps public domain, CC0, CC BY and CC BY-SA photos only.
"""
import json, pathlib, re, sys, time, urllib.parse, urllib.request
from io import BytesIO
from PIL import Image, ImageDraw, ImageFont

UA = {"User-Agent": "nature-trainer-build/0.1"}


def get(url, tries=6):
    for i in range(tries):
        try:
            body = urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=30).read()
            if body.startswith(b'{"error"'): raise RuntimeError(body[:200])  # "search is too busy" arrives as a 200
            return body
        except Exception:
            if i == tries - 1: raise
            time.sleep(4 * (i + 1))


work, sid, *queries = sys.argv[1:]
found, seen = [], set()
for q in queries:
    res = json.loads(get("https://commons.wikimedia.org/w/api.php?" + urllib.parse.urlencode(dict(
        action="query", format="json", **(dict(generator="categorymembers", gcmtitle=q, gcmtype="file", gcmlimit=50, gcmsort="timestamp", gcmdir="desc")
                                          if q.startswith("Category:") else dict(generator="search", gsrsearch=q, gsrnamespace=6, gsrlimit=50)),
        prop="imageinfo", iiprop="url|extmetadata|mime", iiurlwidth=960))))
    n = 0
    for p in res.get("query", {}).get("pages", {}).values():
        if "imageinfo" not in p: continue
        i = p["imageinfo"][0]; m = i["extmetadata"]; lic = m.get("LicenseShortName", {}).get("value", "")
        if n >= -(-30 // len(queries)) or p["title"] in seen or i["mime"] != "image/jpeg" or not re.match(r"CC0|CC BY|Public domain", lic): continue
        seen.add(p["title"]); n += 1
        by = re.sub(r"<[^>]+>|\s+", " ", m.get("Artist", {}).get("value", "")).strip()
        found.append({"url": i["thumburl"], "obs": f"commons-{p['pageid']}", "source": i["descriptionurl"], "license": lic, "by": re.sub(r"^Photo by ", "", by) or "Wikimedia Commons"})
d = pathlib.Path(work) / sid; d.mkdir(parents=True, exist_ok=True)
found = found[:30]; font = ImageFont.load_default(26)
sheet = Image.new("RGB", (6 * 230, -(-len(found) // 6) * 230), "white"); dr = ImageDraw.Draw(sheet)
for k, m in enumerate(found):
    im = Image.open(BytesIO(get(m["url"]))).convert("RGB"); im.thumbnail((226, 226)); x, y = k % 6 * 230, k // 6 * 230
    sheet.paste(im, (x, y)); dr.rectangle((x, y, x + 36, y + 30), fill="black"); dr.text((x + 3, y), str(k), fill="yellow", font=font); time.sleep(.3)
(d / "meta.json").write_text(json.dumps(found, indent=1, ensure_ascii=False)); sheet.save(pathlib.Path(work) / f"{sid}.jpg", quality=82)
print(sid, len(found))
