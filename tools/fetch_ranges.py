"""Where each animal is seen: how often people report it in each state, and for animals from far away, in which countries.

  python3 tools/fetch_ranges.py WORKDIR

Downloads public domain outlines (US Census and Natural Earth, through us-atlas and world-atlas) and research-grade
counts from iNaturalist into WORKDIR. Then run tools/build_maps.py.
"""
import json, pathlib, sys, time, urllib.parse, urllib.request

ROOT = pathlib.Path(__file__).resolve().parent.parent
work = pathlib.Path(sys.argv[1]); work.mkdir(parents=True, exist_ok=True)
UA = {"User-Agent": "nature-trainer-build/0.1"}
FAR = ["spectacled-caiman", "gharial", "green-vine-snake", "green-tree-python", "pig-nosed-turtle", "red-footed-tortoise",
       "green-iguana", "knight-anole", "slow-worm", "fire-salamander"]


def get(url):
    for wait in (3, 10, 30, 0):
        try: return json.loads(urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=60).read())
        except OSError:
            if not wait: raise
            time.sleep(wait)


def api(path, **q):
    time.sleep(1)  # iNaturalist asks for about one request a second
    return get("https://api.inaturalist.org/v1/" + path + ("?" + urllib.parse.urlencode(q) if q else ""))


def save(name, make):
    f = work / name
    if not f.exists(): f.write_text(json.dumps(make()))
    return json.loads(f.read_text())


species = json.loads((ROOT / "tools/species.json").read_text())
animals = [i["id"] for p in ("herps", "birds") for i in json.loads((ROOT / f"packs/{p}/pack.json").read_text())["items"]]
save("us.json", lambda: get("https://cdn.jsdelivr.net/npm/us-atlas@3/states-albers-10m.json"))
save("world.json", lambda: get("https://cdn.jsdelivr.net/npm/world-atlas@2/countries-110m.json"))


def taxon(name):  # an exact name, or the animal now known by it after scientists renamed it
    r = api("taxa", q=name, per_page=20)["results"]
    hit = next((t for t in r if t["name"].lower() == name.lower()), r[0] if r else None)
    if not hit or hit["name"].lower() != name.lower(): print(name, "->", hit and hit["name"], flush=True)
    return hit and hit["id"]


known = json.loads((work / "taxa.json").read_text()) if (work / "taxa.json").exists() else {}
for a in animals:
    if a not in known:
        known[a] = [t for t in map(taxon, species[a]) if t]; (work / "taxa.json").write_text(json.dumps(known))
# These names also stand for bigger groups with western species the game doesn't mean.
taxa = {**known, "fowlers-toad": [64977], "fence-lizard": [36142], "kingsnake": [29813, 29818, 60348]}
(work / "taxa.json").write_text(json.dumps(taxa))
places = save("places.json", lambda: {p["name"]: p["id"] for p in api("places/" + ",".join(map(str, range(2, 56))))["results"] if p["admin_level"] == 10})
print(len(taxa), "animals,", len(places), "states", flush=True)


def state(pid):  # {taxon: count}, and how many reptiles and amphibians or birds people report there at all
    ids = [t for ts in taxa.values() for t in ts]
    r = api("observations/species_counts", place_id=pid, taxon_id=",".join(map(str, ids)), quality_grade="research", per_page=500)["results"]
    return {"n": {x["taxon"]["id"]: x["count"] for x in r}, "herps": api("observations", place_id=pid, taxon_id="20978,26036", quality_grade="research", per_page=0)["total_results"],
            "birds": api("observations", place_id=pid, taxon_id=3, quality_grade="research", per_page=0)["total_results"]}


for name, pid in places.items(): save(f"state-{pid}.json", lambda: state(pid))
for a in FAR:
    save(f"far-{a}.json", lambda: [o["location"] for page in (1, 2) for o in api("observations", taxon_id=",".join(map(str, taxa[a])), quality_grade="research", introduced="false", geo="true", order_by="random", per_page=200, page=page)["results"] if o.get("location")])
# Counting by state skips subspecies and groups of species: for those, sample sightings and scale up.
ids = {i: n for n, i in places.items()}
counted = {t for i in ids for t in json.loads((work / f"state-{i}.json").read_text())["n"]}
for a in animals:
    if a in FAR or all(str(t) in counted for t in taxa[a]): continue
    def sample():
        n, total = {}, 0
        for page in (1, 2):
            r = api("observations", taxon_id=",".join(map(str, taxa[a])), place_id=1, quality_grade="research", order_by="random", per_page=200, page=page); total = r["total_results"]
            for o in r["results"]:
                for p in o["place_ids"]:
                    if p in ids: n[p] = n.get(p, 0) + 1
        k = max(1, total / max(1, sum(n.values()))); return {p: round(c * k) for p, c in n.items()}
    print(a, "sampled", len(save(f"sample-{a}.json", sample)), "states", flush=True)
print("done")
