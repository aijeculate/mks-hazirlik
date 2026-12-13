# MKS Hazırlık

Turist Rehberliği Mesleğe Kabul Sınavı (MKS) için açıklamalı soru bankası. **1017 soru**, her yanlış şık için “neden değil” notu ve her soru için açıklama.

## İçerik

| Bölüm | Soru |
| --- | --- |
| Uygarlıklar (başkent, kurucu, inanış, yıkılış) | 153 |
| Yapılar (cami, medrese, kervansaray, saray, köprü) | 155 |
| Kronolojiler (Anadolu, Yunan, Roma, Osmanlı) | 119 |
| UNESCO (Dünya Mirası, Somut Olmayan Miras, Yaratıcı Şehirler) | 92 |
| Sanat ve mimari | 88 |
| Savaşlar ve antlaşmalar | 75 |
| Müzeler | 67 |
| Kaçırılan ve iade edilen eserler | 39 |
| Diğer dersler (coğrafya, halk bilimi, dinler, mevzuat, iletişim, ilk yardım) | 229 |

132 soru Ağustos 2026 sınavından uyarlanmıştır.

## Çalışma modları

- **Eksiklerim** — Doğruluğu düşük konulardan ve yanlışlarından karma oturum.
- **Günün tekrarı** — Aralıklı tekrar: yanlışlar 10 dk sonra, doğrular 1, 3, 7, 16, 35 gün arayla geri gelir.
- **Yanlışlarım**, **İşaretlediklerim**, **Çıkmış sorular**, **Karışık test**
- **Deneme sınavı** — 100 soru, derslere oranlı dağılım, cevaplar sonda.

İlerleme cihazda (`localStorage`) tutulur. Android geri tuşu desteklenir: testten çıkarken onay ister, kaldığın yerden devam edersin.

## Kullanım

- **Telefonda uygulama olarak (APK):** `dist/mks-hazirlik.html` dosyasını indirip bir HTML→APK aracına (ör. WebToApp) ver. Bu dosya tek başına çalışır; fontlar ve sorular içindedir, internet gerekmez.
- **Web'de:** Depo ayarlarında *Settings → Pages → Deploy from branch → main / (root)* seç. Site açılınca tarayıcıdan “Ana ekrana ekle” ile kurulabilir, çevrimdışı da çalışır.
- **Bilgisayarda:** `index.html` dosyasını aç ya da `python3 -m http.server` ile sun.

## Geliştirme

```
js/questions.js   soru bankası: [id, ders, kaynak, odak, soru, şıklar, doğru, şık notları, açıklama]
js/app.js         uygulama
css/app.css       tema
tools/build_single.py   dist/mks-hazirlik.html üretir
```

Soru ekledikten veya kodu değiştirdikten sonra `python3 tools/build_single.py` çalıştır.

## Lisanslar

Fontlar: Work Sans, IBM Plex Serif, IBM Plex Mono — SIL Open Font License (`fonts/` içinde).

> Sorular çalışma amaçlıdır. Yıl ve sayı gibi değişebilen bilgileri resmi kaynaklardan (Kültür ve Turizm Bakanlığı, UNESCO) kontrol et.
