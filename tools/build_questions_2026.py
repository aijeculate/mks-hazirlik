#!/usr/bin/env python3
"""Soru bankasını yeniden üretir: gerçek sınavlar + düzeltmeler + yeni sorular.
Not: v1.0.8 soru bankası (751ce07:js/questions.js) üzerinde bir kez çalıştırıldı; şimdiki dosya üzerinde yeniden çalıştırılmaz.
Satır biçimi: [id, ders, kaynak, odak, soru, şıklar, doğru, notlar, açıklama, sınavdaki no, dayanak]
"""
import json, re, sys, random, importlib.util
REPO = str(__import__('pathlib').Path(__file__).resolve().parent.parent)
P = str(__import__('pathlib').Path(__file__).resolve().parent / 'kaynak') + '/'
src = open(REPO + '/js/questions.js').read()
OLD = json.loads(src[src.index('window.QB=') + 10:src.rindex(']') + 1])
QB = {r[0]: r for r in OLD}
L = 'ABCDE'

# ---------- 1. Eski "A26" kaynaklıları ayıkla ----------
oldmap = {int(k): v for k, v in json.load(open(P + 'oldmap.json')).items()}
derived = [i for i, r in QB.items() if r[2] == 'A26' and i > 93]
for i in derived:
    del QB[i]
for i in range(1, 94):
    r = QB[i]
    r[2] = 'Y'
    r[8] = re.sub(r"\s*Bu soru Ağustos 2026 sınavında doğrudan sorulmuştur\.?", "", r[8])
    while len(r) < 11: r.append(None)
    if i in oldmap: r[10] = 'A26:%d' % oldmap[i]

# ---------- 3. Kontroldeki düzeltmeler ----------
def fix(i, **kw):
    r = QB[i]
    for k, v in kw.items():
        idx = {'q': 4, 'o': 5, 'a': 6, 'n': 7, 'e': 8}[k]
        r[idx] = v
r = QB[124]
r[5][4] = 'Yazılı Kanyon – Isparta'
r[7][4] = 'Bu eşleştirme doğrudur; Yazılı Kanyon Tabiat Parkı Isparta Sütçüler\'dedir.'
r[8] += ' Not: Tazı Kanyonu (Bilgelik Vadisi) da Antalya Manavgat\'tadır, Isparta\'da değildir.'
QB[449][4] = QB[449][4].replace('dört kağanına', 'üç kağanına')
QB[449][8] += ' Tonyukuk, İlteriş Kutluk, Kapgan ve Bilge Kağan dönemlerinde devlet adamı olarak görev yapmıştır.'
QB[677][8] = ("Antep işi 2025'te UNESCO Somut Olmayan Kültürel Miras Temsilî Listesi'ne girdi; kumaşın iplikleri çekilerek "
              "ajurlarla yapılan bir işlemedir. Aralık 2026'da baklava, geleneksel keçe yapımı, yoğurt yapımı ve yaylacılık da "
              "listeye eklendi; Türkiye'nin listedeki unsur sayısı 36'ya ulaştı.")
QB[680][8] = ("Kahramanmaraş dondurması coğrafi işaretlidir ama UNESCO listesinde değildir. Aralık 2026'da baklava, keçe, "
              "yoğurt ve yaylacılık listeye girdi.")
QB[936][8] = ("Yedigöller Milli Parkı (1965) ve Abant Gölü Milli Parkı (2022'de milli park ilan edildi) Bolu'dadır. "
              "Ağustos 2026 sınavında Bolu'daki milli parklar öncüllü soru olarak sorulmuştur.")
QB[686][8] = ("Evliya Çelebi Seyahatnamesi'nin Topkapı ve Süleymaniye'deki yazmaları 2013'te Dünya Belleği listesine girdi. "
              "UNESCO, Evliya Çelebi'nin 400. doğum yılı nedeniyle 2011'i Evliya Çelebi Yılı ilan etmişti.")
QB[383][8] = QB[383][8].replace('İznik yakınında', 'İzmit (Nikomedia) yakınında')
QB[627][8] = ("Troya Müzesi 2018'de, 'Troya Yılı'nda açıldı; 2020'de Avrupa Konseyi Müze Ödülü'nü aldı. "
              "Polyksena Lahdi ve ABD'den iade edilen 24 altın eser buradadır.")
QB[173][8] = QB[173][8].replace('18. yüzyılda', '19. yüzyılda')
fix(534,
    q="Ksanthos'tan 1840'larda Charles Fellows tarafından İngiltere'ye götürülen, cephesi bir İon tapınağı gibi tasarlanmış ve sütunları arasında deniz perisi heykelleri bulunan anıt mezar hangisidir?",
    o=['Amyntas Kaya Mezarı', 'Mausoleion', 'Aslanlı Mezar', 'Belevi Mozolesi', 'Nereidler Anıtı'], a=4,
    n=["Amyntas Kaya Mezarı Fethiye'de kayaya oyulmuştur ve yerindedir.",
       "Mausoleion Halikarnas'tadır (Bodrum); kalıntılarının bir kısmı da British Museum'dadır ama Ksanthos'ta değildir.",
       "Aslanlı Mezar Knidos'tadır.", "Belevi Mozolesi İzmir Torbalı'dadır.", ''],
    e="Nereidler Anıtı'nın (MÖ 390-380) sütunları arasında Nereid (deniz perisi) heykelleri vardır; British Museum'da sergilenir. Fellows Ksanthos'tan Payava Lahdi ve Harpiler Anıtı'nın kabartmalarını da götürmüştür. Mart 2026 sınavında anıtın bugün hangi ülkede olduğu sorulmuştur.")
while len(QB[534]) < 11: QB[534].append(None)
QB[534][10] = 'M26:29'
fix(224,
    q="İslamiyet'i devlet dini olarak kabul eden ilk Türk-İslam devleti olarak kabul edilen devlet ve İslamiyet'i ilk kabul eden hükümdarı hangi seçenekte doğru verilmiştir?",
    o=['Tolunoğulları – Ahmed bin Tolun', 'Uygurlar – Bögü Kağan', 'Karahanlılar – Satuk Buğra Han', 'Gazneliler – Mahmud', 'Büyük Selçuklular – Tuğrul Bey'],
    n=["Tolunoğulları Mısır'da kurulmuş bir Türk devletidir; Müslüman bir halifelik valisinin kurduğu devlettir.",
       "Bögü Kağan 762'de Maniheizmi kabul etmiştir, İslamiyet'i değil.", '',
       'Gazneliler Müslüman bir devlettir, ancak ilk değildir.', 'Büyük Selçuklular Karahanlılardan sonra kurulmuştur.'])
QB[224][8] += " Not: İdil Bulgarları 922'de İslamiyet'i kabul etmiştir; bazı kaynaklar onları ilk Müslüman Türk topluluğu sayar."

# ---------- 2. Tekrar eden sorular ----------
red = {int(k): v for k, v in json.load(open(P + 'redundant.json')).items()}
for i in red:
    QB.pop(i, None)
QB.pop(645, None)   # 363'ün tekrarı, kaynaksız iddia

# ---------- 4. Gerçek sınavlar ----------
def load_exp(fn):
    out = {}
    for l in open(fn):
        l = l.rstrip('\n')
        if not l: continue
        n, t, f, e = l.split('|', 3)
        out[int(n)] = (t, f, e)
    return out
def add_real(code, fn, expfn, base):
    data = json.load(open(fn)); exp = load_exp(expfn)
    for q in data:
        t, f, e = exp[q['n']]
        QB[base + q['n']] = [base + q['n'], t, code, f, q['q'], q['o'], q['a'], [''] * 5, e, q['n'], None]
add_real('A26', P + 'A26.json', P + 'A26_exp.txt', 2000)
add_real('M26', P + 'M26.json', P + 'M26_exp.txt', 3000)

# AÖF
codes = {'2018 ÜÇ DERS': 'S18U', '2018 BAHAR ARA': 'S18A', '2019 ÜÇ DERS': 'S19U', '2019 YAZ OKULU': 'S19Y',
         '2021 YAZ OKULU': 'S21Y', '2022 YAZ OKULU': 'S22Y', '2024 YAZ OKULU': 'S24Y'}
aofexp = {}
try:
    aofexp = {tuple(k.split('#')): v for k, v in json.load(open(P + 'aof_exp.json')).items()}
except FileNotFoundError:
    pass
nid = 4001
for q in json.load(open(P + 'AST.json')):
    c = codes[q['exam']]
    e = aofexp.get((c, str(q['n'])), "AÖF cevap anahtarına göre doğru cevap: " + q['o'][q['a']] + ".")
    QB[nid] = [nid, 'san', c, '', q['q'], q['o'], q['a'], [''] * 5, e, q['n'], None]; nid += 1
nid = 5001
for q in json.load(open(P + 'ATC.json')):
    c = 'TC' + q['exam'].split()[-1]
    e = aofexp.get((c, str(q['n'])), "AÖF cevap anahtarına göre doğru cevap: " + q['o'][q['a']] + ".")
    QB[nid] = [nid, 'cog', c, '', q['q'], q['o'], q['a'], [''] * 5, e, q['n'], None]; nid += 1

# ---------- 5. Gerçek sınavlara dayanan yeni sorular ----------
spec = importlib.util.spec_from_file_location('newq', P + 'newq.py')
m = importlib.util.module_from_spec(spec); spec.loader.exec_module(m)
nid = 6001
for row in m.NEW:
    t, f, ref, q, o, a, e = row[:7]
    notes = row[7] if len(row) > 7 else [''] * 5
    assert len(o) == 5 and len(set(o)) == 5, q
    ai = 'ABCDE'.index(a)
    if not re.match(r'^(I|II|III|IV|V|Yalnız)\b', o[0]) and not all(re.fullmatch(r'\d{4}', x) for x in o):
        rnd = random.Random(nid * 7919)
        perm = list(range(5)); rnd.shuffle(perm)
        o = [o[p] for p in perm]; ai = perm.index(ai)
    a = ai
    QB[nid] = [nid, t, 'Y', f, q, o, a, notes, e, None, ref]; nid += 1

# ---------- 6. Doğrula ve yaz ----------
rows = []
for i in sorted(QB):
    r = QB[i]
    while len(r) < 11: r.append(None)
    assert len(r[5]) == 5 and 0 <= r[6] < 5 and len(r[7]) == 5, r[:5]
    rows.append(r)
head = ("/* MKS Hazırlık soru bankası. Biçim: [id, ders, kaynak, odak, soru, şıklar, doğru, şık notları, açıklama, "
        "sınavdaki soru no, dayanak (ör. \"M26:46\" = Mart 2026 sınavının 46. sorusu)] */\n")
open(REPO + '/js/questions.js', 'w').write(head + 'window.QB=' + json.dumps(rows, ensure_ascii=False, separators=(',', ':')) + ';\n')
from collections import Counter
print('toplam', len(rows), Counter(r[2] for r in rows))
