"""Step 1 of adding a species: download freely licensed (CC0 / CC BY) candidate photos from
iNaturalist and lay them out on a numbered contact sheet, so a person can pick the good ones.

  python3 tools/fetch_candidates.py WORKDIR [species-id ...]

Reads tools/species.json. Writes WORKDIR/<id>/NN.jpg, WORKDIR/<id>/meta.json, WORKDIR/<id>.jpg (sheet).
Then record the picks in tools/picks.json and run tools/build_photos.py.
"""
import json, pathlib, sys, time, urllib.parse, urllib.request
from concurrent.futures import ThreadPoolExecutor
from io import BytesIO
from PIL import Image, ImageDraw, ImageFont

API = "https://api.inaturalist.org/v1/"
UA = {"User-Agent": "nature-trainer-build/0.1"}
ROOT = pathlib.Path(__file__).parent
WANT, COLS, CELL = 30, 6, 230
# Pass --random to sample at random instead of most-liked first, for more colors and settings.
ORDER = "random" if "--random" in sys.argv else "votes"
# Pass --animals to prefer photos marked as showing a live animal, in place of an open flower.
FIRST = {"term_id": 17, "term_value_id": 18} if "--animals" in sys.argv else {"term_id": 12, "term_value_id": 13}
sys.argv = [a for a in sys.argv if a not in ("--random", "--animals")]
# Pass --southeast to look in the Southeast US before looking everywhere: many animals change color from place to place.
BOX = {"swlat": 24.4, "swlng": -92, "nelat": 37, "nelng": -75.4} if "--southeast" in sys.argv else {}
sys.argv = [a for a in sys.argv if a != "--southeast"]


def get(url, tries=4):
    for i in range(tries):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=30) as r:
                return r.read()
        except Exception:
            if i == tries - 1:
                raise
            time.sleep(3 * (i + 1))


def api(path, **q):
    time.sleep(1.1)  # iNaturalist asks for about one request a second
    return json.loads(get(API + path + "?" + urllib.parse.urlencode(q)))


def taxon(name):
    want = name.lower().replace("× ", "").replace("×", "")
    for t in api("taxa", q=name, per_page=20)["results"]:
        if t["name"].lower().replace("× ", "").replace("×", "") == want:
            return t["id"]
    return None


def candidates(names):
    out, seen_obs, users = [], set(), {}
    ids = [(n, taxon(n)) for n in names]
    print("   taxa", ids, flush=True)
    ids = [i for i in ids if i[1]]
    # Annotated as flowering (or alive) first; then anything, as many photos are not annotated.
    for extra in ([{**FIRST, **BOX}, BOX] if BOX else []) + [FIRST, {}]:
        for name, tid in ids:
            if len(out) >= WANT:
                return out[:WANT]
            res = api("observations", taxon_id=tid, photo_license="cc0,cc-by", photos="true",
                      per_page=100, order_by=ORDER, **extra)["results"]
            quota = -(-WANT // len(ids)) if "term_id" in extra else WANT
            n = 0
            for o in res:
                u = o["user"]["login"]
                if o["id"] in seen_obs or users.get(u, 0) >= 3 or n >= quota:
                    continue
                p = next((p for p in o["photos"] if p.get("license_code") in ("cc0", "cc-by")), None)
                if not p:
                    continue
                seen_obs.add(o["id"]); users[u] = users.get(u, 0) + 1; n += 1
                out.append({"url": p["url"], "license": p["license_code"], "by": o["user"].get("name") or u,
                            "obs": o["id"], "taxon": (o.get("taxon") or {}).get("name")})
    return out[:WANT]


def main():
    work = pathlib.Path(sys.argv[1]); only = set(sys.argv[2:])
    font = ImageFont.load_default(26)
    for sid, names in json.loads((ROOT / "species.json").read_text()).items():
        if only and sid not in only or (not only and (work / f"{sid}.jpg").exists()):
            continue
        d = work / sid; d.mkdir(parents=True, exist_ok=True)
        print(sid, flush=True)
        c = candidates(names)
        with ThreadPoolExecutor(4) as ex:
            imgs = list(ex.map(lambda m: get(m["url"].replace("/square.", "/medium.")), c))
        sheet = Image.new("RGB", (COLS * CELL, -(-len(c) // COLS) * CELL), "white")
        dr = ImageDraw.Draw(sheet)
        for i, b in enumerate(imgs):
            (d / f"{i:02}.jpg").write_bytes(b)
            im = Image.open(BytesIO(b)).convert("RGB"); im.thumbnail((CELL - 4, CELL - 4))
            x, y = i % COLS * CELL, i // COLS * CELL
            sheet.paste(im, (x, y)); dr.rectangle((x, y, x + 36, y + 30), fill="black")
            dr.text((x + 3, y), str(i), fill="yellow", font=font)
        (d / "meta.json").write_text(json.dumps(c, indent=1, ensure_ascii=False))
        sheet.save(work / f"{sid}.jpg", quality=82)
        print("  ", len(c), "photos", flush=True)


main()
