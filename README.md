# MKS Hazırlık

Turist Rehberliği Mesleğe Kabul Sınavı (MKS) için açıklamalı soru bankası. **1.451 soru**: Mart ve Ağustos 2026 MKS kitapçıklarının 200 gerçek sorusu (resmi cevap anahtarıyla), bunlara dayanarak yazılmış çalışma soruları ve ayrı bir bölümde 219 AÖF sorusu. Her soru için açıklama var.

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

- **Harita** — 81 il, 153 yer (antik kent, UNESCO, müze, yapı). "Nerede?" oyunu ve haritayı gezme. İl sınırları: [cihadturhan/tr-geojson](https://github.com/cihadturhan/tr-geojson).
- **Karıştırdıkların** — Yanlış cevaplarda seçtiğin şık kaydedilir; en çok karıştırdığın ikililer ve 36 sık karıştırılan ikilinin farkları.
- **İstatistikler** — Son 30 gün, derslere göre doğruluk, sınav provası geçmişi, en çok yanlış yapılan sorular.
- **Yedekleme** — İlerlemeyi JSON dosyasına indir, başka cihazda ya da sitede geri yükle.

- **Zaman sıralaması** — 161 tarihli olay, 6 dönem. Her turda 5 olayı eskiden yeniye diz; yanlışta doğru sıra tarihleriyle gösterilir.
- **Eşleştirme** — 11 set (uygarlık-başkent, antik ad-bugünkü yer, eser-müze, yapı-yaptıran, yapı-mimar, UNESCO yılları, savaş-kazanan, antlaşma-sonuç, tanrılar, terimler).
- **Konu özetleri** — 9 bölüm tablo, aranabilir: uygarlık kartları, UNESCO, somut olmayan miras, müzeler, yapılar (5N1K), kronoloji, savaşlar, terimler, kaçırılan eserler.
- **Sesli dinle** — Kartları telefon Türkçe okur: önce ön yüz, kısa ara, sonra cevap. Android uygulamasında telefonun kendi metin okuma motoru kullanılır; "Ses" düğmesinden motor (Google önerilir), Türkçe ses ve ses tonu seçilir. Okumadan önce kısaltmalar, Roma rakamları, yıllar ve yabancı adlar düzeltilir (`js/speech.js`): "II. Mehmet" → ikinci Mehmet, "MÖ 7. yy" → milattan önce yedinci yüzyıl.

- **Ezber kartları** — 803 kart, 9 deste. 288'i elle yazılmış bilgi kartı (başkent, yıl, eser, yapı, terim), 515'i soru bankasından türetilmiş. Kartı çevir, “Bilmiyordum / Zorlandım / Bildim” seç ya da sağa-sola kaydır; aralıklı tekrarla geri gelir.

- **Eksiklerim** — Doğruluğu düşük konulardan ve yanlışlarından karma oturum.
- **Günün tekrarı** — Aralıklı tekrar: yanlışlar 10 dk sonra, doğrular 1, 3, 7, 16, 35 gün arayla geri gelir.
- **Çıkmış sınavlar**: Mart 2026 (D kitapçığı) ve Ağustos 2026 (A kitapçığı) kitapçıktaki sırayla, öğrenme modunda ya da 120 dakikalık sınav modunda. AÖF Sanat Tarihi (7 sınav) ve Turizm Coğrafyası (8 ünite) aynı ekranda; AÖF soruları diğer testlere karışmaz.
- Çalışma sorularının açıklamasında dayandığı gerçek soru yazar (ör. “Mart 2026 46. soruya dayanır”). Sınav provası ders dağılımını 200 gerçek sorudan alır.
- **Yanlışlarım**, **İşaretlediklerim**, **Karışık test**
- **Sınav provası** — 100 soru, ders dağılımı Ağustos 2026 sınavından; 90/120/150 dk ya da süresiz; süre bitince kapanır; 70 puan barajı (6326 sayılı Kanun yönetmeliği, md. 22/7).

İlerleme cihazda (`localStorage`) tutulur. Android geri tuşu desteklenir: testten çıkarken onay ister, kaldığın yerden devam edersin.

## Kullanım

- **Android:** [Son sürümü indir (APK)](https://github.com/aijeculate/mks-hazirlik/releases/latest/download/mks-hazirlik.apk). Dosyayı telefonda aç; “bilinmeyen kaynaklardan yükleme” izni istenirse ver. Yeni sürümler eskisinin üstüne kurulur, ilerleme silinmez.
- **Web:** https://aijeculate.github.io/mks-hazirlik/ — telefonda tarayıcı menüsünden “Ana ekrana ekle” ile uygulama gibi kurulur, çevrimdışı da çalışır.
- **Tek dosya:** `dist/mks-hazirlik.html` internet olmadan her tarayıcıda açılır.

İlerleme her cihazda o cihazın kendi hafızasında tutulur; hesap ya da sunucu yoktur.

`main` dalına her gönderimde GitHub Actions iki iş çalıştırır: `android.yml` APK'yı derleyip **Releases** sayfasına yeni sürüm olarak koyar, `pages.yml` siteyi `gh-pages` dalına yayınlar.

## Geliştirme

```
js/questions.js   soru bankası: [id, ders, kaynak, odak, soru, şıklar, doğru, şık notları, açıklama]
js/app.js         uygulama
css/app.css       tema
js/cards.js       ezber kartları (tools/build_cards.py data/bilgi-kartlari.json ile üretilir)
tools/build_single.py   dist/mks-hazirlik.html üretir
js/map.js         il haritası ve yerler (tools/build_map.py)
js/study.js       sıralama, eşleştirme, özet verisi (tools/build_study.py, data/*.json)
android/          APK için WebView kabuğu (web dosyaları derlemede assets/www içine kopyalanır)
```

Soru ekledikten veya kodu değiştirdikten sonra `python3 tools/build_single.py` çalıştır.

## İmza anahtarı

APK'lar `android/release.keystore` ile imzalanır. Anahtar herkese açık depoda durduğu için başkası da aynı imzayla APK üretebilir; kişisel kullanım için sorun değildir. Uygulamayı başkalarına dağıtacaksan yeni bir anahtar üretip şifresini depo sırrı (`MKS_KEYSTORE_PASSWORD`) olarak sakla ve dosyayı depodan kaldır.

## Lisanslar

Fontlar: Work Sans, IBM Plex Serif, IBM Plex Mono — SIL Open Font License (`fonts/` içinde).

> Sorular çalışma amaçlıdır. Yıl ve sayı gibi değişebilen bilgileri resmi kaynaklardan (Kültür ve Turizm Bakanlığı, UNESCO) kontrol et.
