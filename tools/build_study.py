"""Sıralama, eşleştirme ve özet verilerini js/study.js dosyasına toplar.
Kullanım: python3 tools/build_study.py
"""
import json, pathlib
R = pathlib.Path(__file__).resolve().parent.parent
ev = json.load(open(R / "data/olaylar.json", encoding="utf-8"))
pairs = json.load(open(R / "data/eslestirme.json", encoding="utf-8"))
summ = json.load(open(R / "data/ozetler.json", encoding="utf-8"))
conf = json.load(open(R / "data/karistirilanlar.json", encoding="utf-8"))
for s in pairs:
    assert len({l for l, _ in s["pairs"]}) == len(s["pairs"]), s["id"]
for s in summ:
    for r in s["rows"]: assert len(r) == len(s["cols"]) + 1, (s["id"], r[0])
js = "/* Sıralama olayları, eşleştirme setleri ve konu özetleri */\n"
js += "window.EVG=" + json.dumps(ev["groups"], ensure_ascii=False) + ";\n"
js += "window.EV=" + json.dumps(ev["events"], ensure_ascii=False, separators=(",", ":")) + ";\n"
js += "window.PAIRS=" + json.dumps(pairs, ensure_ascii=False, separators=(",", ":")) + ";\n"
js += "window.SUM=" + json.dumps(summ, ensure_ascii=False, separators=(",", ":")) + ";\n"
js += "window.CONF=" + json.dumps(conf, ensure_ascii=False, separators=(",", ":")) + ";\n"
(R / "js/study.js").write_text(js, encoding="utf-8")
print(len(ev["events"]), "olay,", sum(len(s["pairs"]) for s in pairs), "eşleşme,", sum(len(s["rows"]) for s in summ), "özet satırı")
