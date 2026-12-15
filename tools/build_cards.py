"""Ezber kartları: elle yazılmış bilgi kartları + soru bankasından türetilen soru kartları.
Kullanım: python3 tools/build_cards.py <bilgi_kartlari.json>
Çıktı: js/cards.js  ->  window.KB = [[id, deste, ön, cevap, ayrıntı], ...]
"""
import json, re, sys, hashlib, pathlib
R = pathlib.Path(__file__).resolve().parent.parent
facts = json.load(open(sys.argv[1], encoding="utf-8"))
s = (R / "js/questions.js").read_text(encoding="utf-8")
Q = json.loads(s[s.index("=[") + 1:s.rindex("]") + 1])
out, seen = [], set()
for deck, front, back, detail in facts:
    cid = "f" + hashlib.md5((deck + front).encode()).hexdigest()[:8]
    assert cid not in seen, front; seen.add(cid)
    out.append([cid, deck, front, back, detail])
# Soru kartı yalnızca cevabı tek başına anlamlı olan sorulardan türetilir
skip = re.compile(r"değil|yanlış|doğru|hangisi|sırala|olmayan|olmadığı|bulunmadığı|girmediği|aşağıdaki|hangileri|eşleştirme", re.I)
nq = 0
for r in Q:
    qid, t, src, f, q, o, a, n, e = r[:9]
    if re.match(r"^(S\d|TC)", src): continue  # AÖF soruları kart olmaz
    ans = o[a]
    if skip.search(q) or len(ans) > 60 or len(q) > 200: continue
    out.append(["q%d" % qid, f or "diger", q, ans, e]); nq += 1
(R / "js/cards.js").write_text("/* Ezber kartları: [id, deste, ön yüz, cevap, ayrıntı] */\nwindow.KB=" + json.dumps(out, ensure_ascii=False, separators=(",", ":")) + ";\n", encoding="utf-8")
import collections
print(len(facts), "bilgi kartı +", nq, "soru kartı =", len(out)); print(collections.Counter(c[1] for c in out))
