"""Turn what fetch_ranges.py saved into the game's maps.

  python3 tools/build_maps.py WORKDIR

Writes js/maps.js (outlines) and packs/<pack>/homes.json: for each animal its kinds of places and time of day
(from tools/homes.json), and where it is seen most and seen sometimes. Counts are a share of everything people
report in a state, so busy states don't win just by having more people.
"""
import json, pathlib, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
work = pathlib.Path(sys.argv[1]); read = lambda n: json.loads((work / n).read_text())
NAMES = {"Papua New Guinea": "New Guinea", "Dominican Rep.": "Dominican Republic", "Czechia": "Czech Republic", "Trinidad and Tobago": "Trinidad"}


def simplify(pts, tol):
    if len(pts) < 3: return pts
    (ax, ay), (bx, by) = pts[0], pts[-1]; dx, dy = bx - ax, by - ay; n = (dx * dx + dy * dy) ** .5
    far, k = max(((abs(dy * (x - ax) - dx * (y - ay)) / n if n else ((x - ax) ** 2 + (y - ay) ** 2) ** .5), i) for i, (x, y) in enumerate(pts[1:-1], 1))
    return simplify(pts[:k + 1], tol)[:-1] + simplify(pts[k:], tol) if far > tol else [pts[0], pts[-1]]


def outlines(topo, layer, project, tol, smallest):
    sx, sy = topo["transform"]["scale"]; tx, ty = topo["transform"]["translate"]; arcs, raw = [], []
    for a in topo["arcs"]:  # borders are shared, so neighbors still meet after simplifying
        x = y = 0; pts = []
        for dx, dy in a: x += dx; y += dy; pts.append((x * sx + tx, y * sy + ty))
        raw.append(pts); arcs.append(simplify([project(*p) for p in pts], tol))
    join = lambda src, ring: [p for i, a in enumerate(ring) for p in (src[a] if a >= 0 else src[~a][::-1])[1 if i else 0:]]
    area = lambda r: sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(r, r[1:] + r[:1])) / 2
    def unwrap(r):  # a country across the date line (Russia, Fiji) stays in one piece instead of streaking over the map
        o = [r[0]]
        for x, y in r[1:]: o.append((x - 1008 if x - o[-1][0] > 504 else x + 1008 if o[-1][0] - x > 504 else x, y))
        return o
    out = {}
    for g in topo["objects"][layer]["geometries"]:
        polys = [g["arcs"]] if g["type"] == "Polygon" else g.get("arcs", [])
        rings = sorted((unwrap(join(arcs, p[0])) for p in polys), key=lambda r: -abs(area(r)))
        keep = [r for i, r in enumerate(rings) if i == 0 or abs(area(r)) > smallest]
        if not keep: continue
        big = keep[0]; A = area(big)
        c = [sum((a[k] + b[k]) * (a[0] * b[1] - b[0] * a[1]) for a, b in zip(big, big[1:] + big[:1])) / (6 * A) for k in (0, 1)] if A else big[0]
        out[g["properties"]["name"]] = {"d": "".join("M" + "L".join(f"{x:.1f} {y:.1f}".replace(".0", "") for x, y in r[:-1]) + "Z" for r in keep), "at": [round(v) for v in c], "raw": [join(raw, p[0]) for p in polys]}
    return out


us = outlines(read("us.json"), "states", lambda x, y: (x + 58, y - 12), .7, 6)
world = outlines(read("world.json"), "countries", lambda x, y: ((x + 170) * 2.8, (80 - y) * 2.8), .5, 3)
us.pop("District of Columbia", None); world.pop("Antarctica"); world.pop("Fr. S. Antarctic Lands", None)
us["Michigan"]["at"] = [691, 190]; us["Florida"]["at"] = [822, 520]; us["Louisiana"]["at"] = [560, 462]
inside = lambda x, y, ring: sum((a[1] > y) != (b[1] > y) and x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0] for a, b in zip(ring, ring[1:] + ring[:1])) % 2
name = lambda n: NAMES.get(n, n)
taxa, places = {a: set(t) for a, t in read("taxa.json").items()}, read("places.json"); places.pop("District of Columbia", None)
states = {n: read(f"state-{i}.json") for n, i in places.items()}; homes = json.loads((ROOT / "tools/homes.json").read_text())


# Sightings of pets, escapes and other forms that would teach the wrong thing, and homes few people report from.
DROP = {"green-vine-snake": ["France"], "pig-nosed-turtle": ["Malaysia", "Thailand"], "red-footed-tortoise": ["Fiji", "Florida"],
        "black-racer": ["Montana", "South Dakota", "North Dakota", "Idaho", "Colorado", "Wyoming", "Nebraska", "Kansas", "California", "Oregon", "Washington", "Utah", "Nevada", "New Mexico", "Arizona"]}
ADD = {"green-tree-python": ["New Guinea"], "pig-nosed-turtle": ["New Guinea"]}


def levels(share, most, some):
    top = max(share.values(), default=0); order = sorted(share, key=share.get, reverse=True)
    return [n for n in order if share[n] >= top * most], [n for n in order if top * some <= share[n] < top * most]


for pack in ("herps", "birds"):
    out = {}
    for a in (i["id"] for i in json.loads((ROOT / f"packs/{pack}/pack.json").read_text())["items"]):
        n = {s: sum(v["n"].get(str(t), 0) for t in taxa[a]) for s, v in states.items() if s not in DROP.get(a, [])}
        if (work / f"sample-{a}.json").exists(): n = {s: read(f"sample-{a}.json").get(str(i), 0) for s, i in places.items()}
        most, some = levels({s: c / states[s][pack] for s, c in n.items() if c >= 4}, .2, .03)
        e = out[a] = {**homes[a], "most": most, "some": some}
        if (work / f"far-{a}.json").exists():
            pts = [tuple(map(float, p.split(","))) for p in read(f"far-{a}.json")]; c = {}
            for lat, lon in pts:
                for k, v in world.items():
                    if any(inside(lon, lat, r) for r in v["raw"]): c[name(k)] = c.get(name(k), 0) + 1; break
            c.pop("United States of America", None)
            e["far"] = [k for k in sorted(c, key=c.get, reverse=True) if c[k] >= max(2, .02 * len(pts)) and k not in DROP.get(a, [])] + ADD.get(a, [])
        print(a, "|", ", ".join(e["most"][:14]), "|", len(some), "|", e.get("far", ""))
    (ROOT / f"packs/{pack}/homes.json").write_text("{\n" + ",\n".join(f" {json.dumps(k)}: {json.dumps(v)}" for k, v in out.items()) + "\n}\n")
js = lambda m: "{\n" + ",\n".join(f"  {json.dumps(name(k))}: [{json.dumps(v['d'])}, {v['at'][0]}, {v['at'][1]}]" for k, v in m.items()) + "\n}"
(ROOT / "js/maps.js").write_text("// Made by tools/build_maps.py. Outlines from the US Census and Natural Earth (public domain): name -> [path, middle x, middle y].\n"
    f"export const US = {js(us)};\nexport const WORLD = {js(world)};\n")
