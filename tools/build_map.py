"""Türkiye il haritasını SVG yollarına çevirir ve yer listesini ekler: js/map.js
Kaynak: data/tr-iller.geojson (github.com/cihadturhan/tr-geojson), data/yerler.json
"""
import json, math, pathlib
R = pathlib.Path(__file__).resolve().parent.parent
g = json.load(open(R / "data/tr-iller.geojson", encoding="utf-8"))
places = json.load(open(R / "data/yerler.json", encoding="utf-8"))
FIX = {"Afyon": "Afyonkarahisar"}
K, LON0, LAT0, C = 60, 25.6, 42.2, math.cos(math.radians(39))
P = lambda lon, lat: ((lon - LON0) * C * K, (LAT0 - lat) * K)
out, W, H = [], 0, 0
for f in g["features"]:
    name = FIX.get(f["properties"]["name"], f["properties"]["name"])
    polys = f["geometry"]["coordinates"] if f["geometry"]["type"] == "MultiPolygon" else [f["geometry"]["coordinates"]]
    d, best = [], None
    for poly in polys:
        ring = poly[0]
        if len(ring) < 6: continue
        pts = [P(*pt) for pt in ring]
        # yakın noktaları ele: 0.6 px altı
        keep = [pts[0]]
        for x, y in pts[1:]:
            if abs(x - keep[-1][0]) + abs(y - keep[-1][1]) > 0.6: keep.append((x, y))
        d.append("M" + "L".join(f"{x:.1f} {y:.1f}" for x, y in keep) + "Z")
        area = abs(sum(keep[i][0] * keep[i - 1][1] - keep[i - 1][0] * keep[i][1] for i in range(len(keep)))) / 2
        if not best or area > best[0]:
            cx = sum(p[0] for p in keep) / len(keep); cy = sum(p[1] for p in keep) / len(keep)
            best = (area, cx, cy)
        W = max(W, max(p[0] for p in keep)); H = max(H, max(p[1] for p in keep))
    out.append([name, "".join(d), round(best[1], 1), round(best[2], 1)])
names = {o[0] for o in out}
bad = [p for p in places if p[1] not in names]
assert not bad, bad
js = "/* Türkiye il sınırları (SVG yolları) ve haritadaki yerler. Kaynak: cihadturhan/tr-geojson */\n"
js += "window.TRMAP=" + json.dumps({"w": round(W + 2), "h": round(H + 2), "p": out}, ensure_ascii=False, separators=(",", ":")) + ";\n"
js += "window.PLACES=" + json.dumps(places, ensure_ascii=False, separators=(",", ":")) + ";\n"
(R / "js/map.js").write_text(js, encoding="utf-8")
print(len(out), "il,", len(places), "yer,", round(len(js) / 1024), "KB,", round(W), "x", round(H))
