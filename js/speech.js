/* Sesli okuma için metin düzeltici: kısaltmaları, sayıları, Roma rakamlarını ve
   yabancı adları Türkçe okuma motorunun doğru söyleyeceği biçime çevirir.
   Ekranda görünen metne dokunmaz; yalnızca okunacak metni hazırlar. */
(function (root) {
  "use strict";
  const ONES = ["", "bir", "iki", "üç", "dört", "beş", "altı", "yedi", "sekiz", "dokuz"];
  const TENS = ["", "on", "yirmi", "otuz", "kırk", "elli", "altmış", "yetmiş", "seksen", "doksan"];

  function under1000(n) {
    const h = Math.floor(n / 100), t = Math.floor(n % 100 / 10), o = n % 10, w = [];
    if (h) w.push(h === 1 ? "yüz" : ONES[h] + " yüz");
    if (t) w.push(TENS[t]);
    if (o) w.push(ONES[o]);
    return w.join(" ");
  }
  function num(n) {
    n = Math.floor(+n);
    if (!isFinite(n)) return "";
    if (n === 0) return "sıfır";
    const w = [];
    const mil = Math.floor(n / 1e6), th = Math.floor(n % 1e6 / 1000), r = n % 1000;
    if (mil) w.push(under1000(mil) + " milyon");
    if (th) w.push(th === 1 ? "bin" : under1000(th) + " bin");
    if (r) w.push(under1000(r));
    return w.join(" ");
  }
  const lastVowel = s => { const m = s.match(/[aeıioöuü](?=[^aeıioöuü]*$)/); return m ? m[0] : "e"; };
  const harm4 = v => ({ a: "ı", ı: "ı", e: "i", i: "i", o: "u", u: "u", ö: "ü", ü: "ü" }[v]);
  function ordinal(n) {
    let w = num(n);
    if (/dört$/.test(w)) w = w.replace(/dört$/, "dörd");
    const v = harm4(lastVowel(w));
    return /[aeıioöuü]$/.test(w) ? w + "nc" + v : w + v + "nc" + v;
  }
  // Sayının ardından gelen eki bağlar: 1453'te → bin dört yüz elli üçte, 4'ü → dördü
  function withSuffix(words, suf) {
    if (!suf) return words;
    if (/^[aeıioöuü]/.test(suf) && /dört$/.test(words)) words = words.replace(/dört$/, "dörd");
    return words + suf;
  }

  const ROMAN = { I: 1, V: 5, X: 10, L: 50, C: 100 };
  function roman(s) {
    let t = 0;
    for (let i = 0; i < s.length; i++) { const a = ROMAN[s[i]], b = ROMAN[s[i + 1]] || 0; t += a < b ? -a : a; }
    return t;
  }

  // Kısaltmalar ve okunuşu harf harf olanlar
  const ABBR = [
    [/\bM\.?Ö\.?(?=\s|$|['’,;)])/g, "milattan önce"],
    [/\bM\.?S\.?(?=\s|$|['’,;)])/g, "milattan sonra"],
    [/Bedřich Hrozný/g, "Bedrih Hrozni"],
    [/\bUN Tourism\b/g, "Birleşmiş Milletler Turizm"],
    [/\bUNWTO\b/g, "Dünya Turizm Örgütü"],
    [/\bUNESCO\b/g, "Unesko"],
    [/\bTBMM\b['’]?/g, "te be me me "],
    [/\bABD\b['’]?/g, "a be de "],
    [/\bBM\b['’]?/g, "be me "],
    [/ÖSYM['’]?/g, "ö se ye me "],
    [/\bKBK\b['’]?/g, "ka be ka "],
    [/\bTÜRSAB\b/g, "Türsab"],
    [/\bTUREB\b/g, "Tureb"],
    [/\bTATUTA\b/g, "Tatuta"],
    [/\bSOKÜM\b/g, "Sokum"],
    [/\bHz\.\s*/g, "Hazreti "],
    [/\bSt\.\s*Paul\b/g, "Sen Pol"],
    [/\bSt\.\s*/g, "Sent "],
    [/\bvb\./g, "ve benzeri"],
    [/\bvs\./g, "vesaire"],
    [/\börn\./g, "örneğin"],
    [/\bbkz\./gi, "bakınız"],
    [/\byak\./g, "yaklaşık"],
    [/\bkm²/g, "kilometrekare"],
    [/\bkm\b/g, "kilometre"],
    [/\bm²/g, "metrekare"],
  ];

  // Yabancı adların Türkçe okunuşu. Anahtar kelimenin başıyla eşleşir, Türkçe ek korunur
  // (bouleuterionları → buleuterionları).
  const LEX = {
    theodosius: "teodosius", athena: "atena", dionysos: "dionisos", antiokhos: "antiohos", antiokheia: "antioheia",
    ksanthos: "ksantos", wilhelm: "vilhelm", schliemann: "şliman", boubon: "bubon", mylasa: "milasa", cittaslow: "çittaslov",
    polyksena: "poliksena", anthemios: "antemios", didyma: "didima", bouleuterion: "buleuterion", boule: "bule",
    theodoros: "teodoros", theodora: "teodora", metokhites: "metohites", pytheos: "piteos", aeneas: "eneas", aeneis: "eneis",
    byzas: "bizas", byzantion: "bizantion", philetairos: "filetairos", kybele: "kibele", schisma: "şizma", orpheus: "orfeus",
    nymphaion: "nimfaion", nymphe: "nimfe", kouros: "kuros", hypocaust: "hipokaust", caementicium: "kementikium",
    charles: "şarl", lex: "leks", hephaistos: "hefaistos", khora: "hora", daphne: "dafne", persephone: "persefone",
    akhilleus: "ahilleus", mykale: "mikale", mithradates: "mitradates", mithridates: "mitridates", kyros: "kiros",
    pharnakes: "farnakes", lekythos: "lekitos", polykleitos: "polikleitos", newton: "nyutın", pax: "paks", gnaeus: "gneus",
    endymion: "endimion", arachne: "arahne", hermaphroditos: "hermafroditos", prometheus: "prometeus", thomas: "tomas",
    cook: "kuk", heinrich: "haynrih", siddhartha: "siddarta", olympos: "olimpos", ganymedes: "ganimedes", theseus: "teseus",
    kolkhis: "kolhis", thetis: "tetis", bakkhos: "bakkos", symposion: "simpozion", khimaira: "himaira",
    bellerophon: "bellerofon", hygieia: "higieia", luther: "luter", ankyra: "ankira", gestae: "geste", marathon: "maraton",
    thermopylai: "termopilai", opisthodomos: "opistodomos", prytaneion: "pritaneion", orkhestra: "orkestra",
    amphora: "amfora", kylix: "kiliks", apodyterium: "apoditeryum", fellows: "felos", parth: "part", ankhises: "anhises",
    sipylos: "sipilos", aegis: "egis", pythia: "pitia", myra: "mira", polemaeanus: "polemeanus", aquila: "akuila",
    demiourgos: "demiurgos", loughborough: "lafbıra", thales: "tales", granth: "grant", aquarius: "akuaryus",
    eurydike: "euridike", kerykeion: "kerikeion", tower: "tavır", odysseus: "odisseus", odysseia: "odisseia",
    styks: "stiks", delphoi: "delfoi", kalkhedon: "kalhedon", khalkedon: "halkedon", kolophon: "kolofon", phokaia: "fokaia",
    erythrai: "eritrai", khios: "hios", chelonia: "kelonia", mydas: "midas", tourism: "turizım", maslach: "maslak",
    helmuth: "helmut", lysimakhos: "lisimahos", dexiosis: "deksiosis", caesar: "sezar", thukydides: "tukidides",
    bowling: "bouling", green: "grin", thutmosis: "tutmosis", doryphoros: "dorifoross", pilae: "pile",
    geographika: "geografika", edward: "edvırd", wittenberg: "vitenberg", british: "britiş", museum: "müzium",
    leicester: "lestır", kate: "keyt", clow: "klau", aphrodisias: "afrodisias", phaselis: "faselis", aetius: "etius",
    philadelphia: "filadelfia", troya: "troya", deesis: "deesis", new: "nyu", york: "york", louvre: "luvr", louis: "lui", mithridat: "mitridat", kleisthenes: "kleistenes",
    pergamon: "pergamon", ephesos: "efesos", herakles: "herakles", kharon: "haron", sphinks: "sfenks",
  };
  const LKEYS = Object.keys(LEX).sort((a, b) => b.length - a.length);
  const TRL = "a-zçğıöşüâîûA-ZÇĞİÖŞÜÂÎÛ";
  const WORD = new RegExp(`[${TRL}]+`, "g");
  const lowerTr = s => s.replace(/I/g, "ı").replace(/İ/g, "i").toLowerCase();
  function lexWord(w) {
    const lw = lowerTr(w);
    if (LEX[lw]) return keepCase(w, LEX[lw]);
    // Uzun adlarda ek bitişik yazılmış olabilir: lekythoslar, bouleuterionları
    for (const k of LKEYS) if (k.length >= 6 && lw.startsWith(k) && lw.length - k.length <= 7 && /^[a-zçğıöşü]+$/.test(lw.slice(k.length))) return keepCase(w, LEX[k] + lw.slice(k.length));
    return w;
  }
  function keepCase(w, out) {
    if (!/^[A-ZÇĞİÖŞÜ]/.test(w)) return out;
    return (out.charAt(0) === "i" ? "İ" : out.charAt(0).toLocaleUpperCase("tr")) + out.slice(1);
  }

  const L = `[${TRL}]`;
  function prepare(text) {
    let s = " " + String(text || "") + " ";
    s = s.replace(/[“”«»"]/g, "").replace(/ /g, " ");
    // Yüzyıl kısaltması
    s = s.replace(/(\d+)\.\s*yy\.?(?=[\s,;)'’]|$)/g, "$1. yüzyıl").replace(/\byy\.?(?=[\s,;)'’]|$)/g, "yüzyıl");
    s = s.replace(/yüzyıl['’]/g, "yüzyıl");
    for (const [re, to] of ABBR) s = s.replace(re, to);
    // Yüzde
    s = s.replace(/%\s?(\d+)/g, (m, n) => "yüzde " + num(n));
    // Binlik ayraçlı sayılar: 13.574
    s = s.replace(/(\d{1,3})((?:\.\d{3})+)(?!\d)/g, (m, a, b) => a + b.replace(/\./g, ""));
    // Kısaltılmış aralık: 1228-29 → 1228-1229
    s = s.replace(/\b(\d{3,4})\s*[–-]\s*(\d{2})(?!\d)/g, (m, a, b) => +b > +a.slice(-2) ? a + "-" + a.slice(0, a.length - 2) + b : m);
    // Aralıklar: 1402-1413 → 1402 ile 1413
    s = s.replace(/(\d+)\s*[–-]\s*(\d+)/g, "$1 ile $2");
    // Roma rakamıyla sıra: II. Mehmet → İkinci Mehmet
    s = s.replace(new RegExp(`(^|[^${TRL}])([IVXLC]{1,6})\\.(?=\\s)`, "g"), (m, p, r) => p + ordinal(roman(r)));
    // Tek başına Roma rakamı: Troya II → Troya iki
    s = s.replace(new RegExp(`(^|[^${TRL}])([IVXLC]{2,6})(?![${TRL}])`, "g"), (m, p, r) => p + num(roman(r)));
    // Arap rakamıyla sıra: 16. yüzyıl, 4. Haçlı Seferi. Büyük sayılarda büyük harfle devam eden "1986. Yakınında" cümle sonudur.
    s = s.replace(/(\d+)\.(?=\s+(\S))/g, (m, n, nx) => {
      const lower = /^[a-zçğıöşü]/.test(nx);
      if (lower || (+n <= 40 && /^[A-ZÇĞİÖŞÜ]/.test(nx))) return ordinal(n);
      return m;
    });
    // Sayı + ek: 1453'te, 4'ü
    s = s.replace(/(\d+)['’]([a-zçğıöşü]+)/g, (m, n, suf) => withSuffix(num(n), suf));
    s = s.replace(/\d+/g, n => num(n));
    // Yabancı adlar
    s = s.replace(WORD, lexWord);
    // Kesme işareti: İstanbul'da → İstanbulda (okunuş aynı, motor duraksamaz)
    s = s.replace(new RegExp(`(${L})['’](${L})`, "g"), "$1$2");
    // Tamlama tirelisi: Kanun-i Esasi → Kanuni Esasi; diğer tireler boşluk
    s = s.replace(new RegExp(`(${L})-([ıiuü])(?![${TRL}])`, "g"), "$1$2");
    s = s.replace(new RegExp(`(${L})\\s*[-–—]\\s*(?=${L})`, "g"), "$1 ");
    // İşaretler
    s = s.replace(/\s*→\s*/g, ", ").replace(/\s*\+\s*/g, " ve ").replace(/\s*=\s*/g, ", yani, ");
    s = s.replace(new RegExp(`(${L})\\s*/\\s*(?=${L})`, "g"), "$1 ya da ").replace(/\s*\/\s*/g, ", ");
    s = s.replace(/\s*\(\s*/g, ", ").replace(/\s*\)\s*/g, ", ").replace(/\s*;\s*/g, ". ").replace(/\s*[–—]\s*/g, ", ");
    s = s.replace(/'/g, "").replace(/\s*,(\s*,)+/g, ",").replace(/,\s*\./g, ".").replace(/\.\s*,/g, ".").replace(/\s{2,}/g, " ");
    return s.trim().replace(/^,\s*/, "").replace(/,$/, "");
  }

  const api = { prepare, num, ordinal, lexWord };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.MKSSpeech = api;
})(typeof window !== "undefined" ? window : globalThis);
