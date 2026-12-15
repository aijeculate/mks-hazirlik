/* MKS Hazırlık — uygulama */
(function () {
  "use strict";

  // ---------- Veri ----------
  const ALL = window.QB.map(r => ({ id: r[0], t: r[1], s: r[2], f: r[3], q: r[4], o: r[5], a: r[6], n: r[7], e: r[8], x: r[9], r: r[10] }));
  // Çıkmış sınavlar. AÖF soruları yalnızca kendi bölümünde çözülür; çalışma havuzuna (Q) girmez.
  const EXAMS = [
    { k: "A26", g: "MKS", name: "Ağustos 2026", sub: "A kitapçığı · resmi cevap anahtarı" },
    { k: "M26", g: "MKS", name: "Mart 2026", sub: "D kitapçığı · resmi cevap anahtarı" },
    { k: "S24Y", g: "AÖF Sanat Tarihi", name: "2024 Yaz Okulu" }, { k: "S22Y", g: "AÖF Sanat Tarihi", name: "2022 Yaz Okulu" },
    { k: "S21Y", g: "AÖF Sanat Tarihi", name: "2021 Yaz Okulu" }, { k: "S19Y", g: "AÖF Sanat Tarihi", name: "2019 Yaz Okulu" },
    { k: "S19U", g: "AÖF Sanat Tarihi", name: "2019 Üç Ders" }, { k: "S18A", g: "AÖF Sanat Tarihi", name: "2018 Bahar Ara" },
    { k: "S18U", g: "AÖF Sanat Tarihi", name: "2018 Üç Ders" },
    ...[1, 2, 3, 4, 5, 6, 7, 8].map(i => ({ k: "TC" + i, g: "AÖF Turizm Coğrafyası", name: i + ". ünite", sub: ["Turizm ve ulaşım", "Turizm şekilleri", "Mekân ve görünüm", "Sürdürülebilirlik", "Avrupa", "Amerika", "Asya-Pasifik", "Afrika-Ortadoğu"][i - 1] }))
  ];
  const EXN = Object.fromEntries(EXAMS.map(e => [e.k, e]));
  const REAL = new Set(["A26", "M26"]);
  const isAof = q => /^(S\d|TC)/.test(q.s);
  const Q = ALL.filter(q => !isAof(q));
  const examQs = k => ALL.filter(q => q.s === k).sort((a, b) => a.x - b.x);
  const refLabel = r => { const m = /^(\w+):(\d+)$/.exec(r || ""); return m && EXN[m[1]] ? `${EXN[m[1]].name} ${m[2]}. soruya dayanır` : ""; };
  const BY = new Map(ALL.map(q => [q.id, q]));
  const L = ["A", "B", "C", "D", "E"];

  const TOPICS = {
    ark: "Arkeoloji ve Anadolu uygarlıkları", ryb: "Roma, Yunan ve Bizans", san: "Sanat tarihi ve müzecilik",
    ost: "Osmanlı tarihi", tt: "Genel Türk tarihi", cog: "Turizm coğrafyası", hb: "Halk bilimi ve kültür",
    din: "Dinler tarihi", mit: "Mitoloji", tur: "Turizm ve mevzuat", ilt: "İletişim ve meslek etiği",
    ilk: "İlk yardım", flo: "Flora, fauna ve doğa"
  };
  const FOCUS = {
    uyg: ["Uygarlıklar", "Başkent, kurucu, inanış, yıkılış"],
    kro: ["Kronolojiler", "Anadolu, Yunan, Roma, Osmanlı"],
    yap: ["Yapılar", "Cami, medrese, kervansaray: kim, ne zaman, nerede"],
    muz: ["Müzeler", "Hangi eser hangi müzede"],
    une: ["UNESCO", "Alanlar, yıllar, ilkler, son eklenenler"],
    sav: ["Savaşlar ve antlaşmalar", "Taraflar, tarihler, sonuçlar"],
    snt: ["Sanat ve mimari", "Yunan, Roma, Bizans, Selçuklu, Osmanlı"],
    ese: ["Kaçırılan eserler", "Nerede, ne zaman iade edildi"]
  };
  const MIN = 60000, DAY = 86400000;
  const INT = [10 * MIN, DAY, 3 * DAY, 7 * DAY, 16 * DAY, 35 * DAY];

  // ---------- Kayıt ----------
  const KEY = "mks.v2";
  let S;
  try { S = JSON.parse(localStorage.getItem(KEY) || "null"); } catch (e) { S = null; }
  if (!S || typeof S !== "object") S = {};
  S.p = S.p || {}; S.flags = S.flags || []; S.set = Object.assign({ theme: "auto", n: 20 }, S.set || {});
  S.days = S.days || {}; S.dl = S.dl || {}; S.mix = S.mix || []; S.exams = S.exams || []; S.past = S.past || {};
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };

  const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
  function record(id, ok, chosen) {
    const r = S.p[id] || { s: 0, c: 0, b: 0, d: 0, l: 0 };
    r.s++; if (ok) { r.c++; r.b = Math.min(r.b + 1, INT.length - 1); } else r.b = 0;
    r.l = ok ? 1 : 0; r.d = Date.now() + INT[r.b];
    S.p[id] = r;
    const day = today();
    S.days[day] = (S.days[day] || 0) + 1;
    const dl = S.dl[day] = S.dl[day] || { n: 0, c: 0 }; dl.n++; if (ok) dl.c++;
    if (!ok && chosen != null) { S.mix.push([id, chosen, Date.now()]); if (S.mix.length > 600) S.mix.splice(0, S.mix.length - 600); }
  }

  // ---------- Hesaplar ----------
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const pr = id => S.p[id];
  const isWrong = q => pr(q.id) && pr(q.id).l === 0;
  const isDue = q => pr(q.id) && pr(q.id).d <= Date.now();
  // Şık sırası: her oturumda her soru için yeniden karıştırılır. Cevaplar hep asıl şık numarasıyla saklanır.
  // Çıkmış sınav kitapçıkları asıl sırada kalır; öncüllü (I, II…), eşleştirmeli (1-a…), sayı/yıl sıralı
  // ve "hepsi/hiçbiri" gibi başka şıklara gönderme yapan sorular karıştırılmaz.
  const keepOrder = q => q.o.some(o => /^(I|II|III|IV|V|Yalnız)\b|^\d+\s*-\s*[a-e]\b|hepsi|hiçbiri|ikisi de/i.test(o.trim())) || q.o.every(o => /^[\d.,\s%–-]+$/.test(o.trim()));
  function ordOf(ss, i) {
    const q = BY.get(ss.ids[i]); if (!q) return [0, 1, 2, 3, 4];
    if (ss.pk || keepOrder(q)) return q.o.map((_, k) => k);
    ss.ord = ss.ord || {};
    if (!ss.ord[i] || ss.ord[i].length !== q.o.length) { ss.ord[i] = shuffle(q.o.map((_, k) => k)); save(); }
    return ss.ord[i];
  }
  const letter = (ss, i, k) => L[ordOf(ss, i).indexOf(k)];

  function groupStat(list) {
    let seen = 0, right = 0, c = 0, s = 0;
    for (const q of list) { const r = pr(q.id); if (!r) continue; seen++; if (r.l) right++; c += r.c; s += r.s; }
    return { total: list.length, seen, right, acc: s ? c / s : null, score: (c + 1) / (s + 2) };
  }
  function totals() {
    const g = groupStat(Q);
    const due = Q.filter(isDue).length, wrong = Q.filter(isWrong).length;
    return Object.assign(g, { due, wrong });
  }
  function streak() {
    let n = 0; const d = new Date();
    const key = x => `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`;
    for (;;) { const k = key(d); if (S.days[k]) { n++; d.setDate(d.getDate() - 1); } else break; }
    if (!n) { d.setDate(d.getDate() - 1); /* dün çalıştıysa seri sürer */ let m = 0; for (;;) { const k = key(d); if (S.days[k]) { m++; d.setDate(d.getDate() - 1); } else break; } return m; }
    return n;
  }

  // Öncelik: yanlış > tekrar zamanı gelmiş > hiç görülmemiş > diğerleri
  function prioritized(list, n, share = 0.3) {
    const w = [], d = [], u = [], r = [];
    for (const q of shuffle(list)) {
      const p = pr(q.id);
      if (!p) u.push(q); else if (p.l === 0) w.push(q); else if (p.d <= Date.now()) d.push(q); else r.push(q);
    }
    r.sort((a, b) => pr(a.id).d - pr(b.id).d);
    // Tekrar (yanlış + zamanı gelen) en fazla "share" kadar; geri kalanı görülmemiş sorular.
    // Görülmemiş soru biterse boşluk tekrarla, o da biterse diğer görülmüşlerle dolar. Sonuç karıştırılır.
    const rev = [...w, ...d], k = Math.min(rev.length, Math.round(n * share));
    const out = [...rev.slice(0, k), ...u.slice(0, n - k)];
    if (out.length < n) out.push(...rev.slice(k, k + n - out.length));
    if (out.length < n) out.push(...r.slice(0, n - out.length));
    return shuffle(out);
  }

  function weakPlan(n) {
    const areas = Object.keys(FOCUS).map(k => {
      const list = Q.filter(q => q.f === k), st = groupStat(list);
      const cover = st.seen / st.total;
      return { k, list, w: (1 - st.score) * 1.6 + (1 - cover) * 0.6 + 0.05 };
    });
    const sum = areas.reduce((a, b) => a + b.w, 0);
    const picked = new Set();
    const wrongs = shuffle(Q.filter(q => q.f && (isWrong(q) || isDue(q)))).slice(0, Math.round(n * 0.3));
    wrongs.forEach(q => picked.add(q.id));
    for (const a of areas) {
      const take = Math.max(1, Math.round((n - wrongs.length) * a.w / sum));
      prioritized(a.list.filter(q => !picked.has(q.id)), take, 0).forEach(q => picked.add(q.id));
    }
    return shuffle([...picked].map(id => BY.get(id))).slice(0, n);
  }

  // Ders dağılımı Mart ve Ağustos 2026 sınavlarının 200 gerçek sorusuna göre; her dersten önce görülmemiş ve yanlış yapılan sorular
  function examPlan() {
    const past = Q.filter(q => REAL.has(q.s)), cnt = {};
    past.forEach(q => cnt[q.t] = (cnt[q.t] || 0) + 1);
    const keys = Object.keys(TOPICS), quota = {};
    let total = 0;
    keys.forEach(k => { quota[k] = Math.max(1, Math.round(100 * (cnt[k] || 0) / past.length)); total += quota[k]; });
    while (total > 100) { const k = keys.reduce((a, b) => quota[a] >= quota[b] ? a : b); quota[k]--; total--; }
    while (total < 100) { const k = keys.reduce((a, b) => quota[a] >= quota[b] ? a : b); quota[k]++; total++; }
    const out = [];
    keys.forEach(k => out.push(...prioritized(Q.filter(q => q.t === k), quota[k])));
    return shuffle(out).slice(0, 100);
  }
  function examSetup() {
    const el = sheet(`<h3>Sınav provası</h3>
      <p>100 soru, ders dağılımı Mart ve Ağustos 2026 sınavlarındaki gibi. Her doğru 1 puan; resmi yönetmeliğe göre 70 puan alan başarılı sayılır. Süre bitince sınav kendiliğinden kapanır.</p>
      <div class="field"><label>Süre</label><div class="seg" data-k="dur">
        <button data-v="90">90 dk</button><button data-v="120">120 dk</button><button data-v="150">150 dk</button><button data-v="0">Süresiz</button></div></div>
      <p class="mute" style="font-size:13px;margin-top:10px">Gerçek sınavın süresini sınav duyurusundan kontrol et.</p>
      <div class="acts"><button class="btn ghost" data-a="c">Vazgeç</button><button class="btn" data-a="go">Başla</button></div>`);
    let dur = S.set.dur != null ? S.set.dur : 120;
    const sync = () => el.querySelectorAll(".seg button").forEach(b => b.setAttribute("aria-pressed", String(dur) === b.dataset.v));
    sync();
    el.querySelectorAll(".seg button").forEach(b => b.onclick = () => { dur = +b.dataset.v; S.set.dur = dur; save(); sync(); });
    el.querySelector('[data-a="c"]').onclick = () => closeSheet();
    el.querySelector('[data-a="go"]').onclick = () => { closeSheet(); start("Sınav provası", examPlan(), true, dur * MIN); };
  }

  // ---------- Görünüm yardımcıları ----------
  const app = document.getElementById("app");
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const ICON = {
    arr: '<svg class="arr" viewBox="0 0 16 16"><path d="M6 3l5 5-5 5"/></svg>',
    close: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    gear: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1"/></svg>',
    flag: '<svg viewBox="0 0 24 24"><path d="M6 21V4h11l-2 4.5L17 13H6"/></svg>',
    flagOn: '<svg viewBox="0 0 24 24"><path d="M6 21V4h11l-2 4.5L17 13H6" fill="currentColor"/></svg>',
    ok: '<svg viewBox="0 0 20 20"><path d="M4 10.5l4 4 8-9"/></svg>',
    no: '<svg viewBox="0 0 20 20"><path d="M5 5l10 10M15 5L5 15"/></svg>',
    left: '<svg class="ic" viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>',
    grid: '<svg class="ic" viewBox="0 0 24 24"><path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z"/></svg>'
  };
  const vib = ms => { try { navigator.vibrate && navigator.vibrate(ms); } catch (e) {} };
  function toast(msg) {
    document.querySelectorAll(".toast").forEach(t => t.remove());
    const t = document.createElement("div"); t.className = "toast"; t.textContent = msg;
    document.body.appendChild(t); setTimeout(() => t.remove(), 2300);
  }
  function countUp(el, to, fmt) {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) { el.textContent = fmt(to); return; }
    const t0 = performance.now(), dur = 700;
    const step = now => { const k = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - k, 3); el.textContent = fmt(Math.round(to * e)); if (k < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  }
  const pct = x => x == null ? "–" : "%" + Math.round(x * 100);
  function applyTheme() {
    const t = S.set.theme;
    if (t === "auto") document.documentElement.removeAttribute("data-theme"); else document.documentElement.setAttribute("data-theme", t);
    const dark = t === "dark" || (t === "auto" && matchMedia("(prefers-color-scheme: dark)").matches);
    const m = document.querySelector('meta[name="theme-color"]'); if (m) m.content = dark ? "#0e0e0e" : "#f7f7f5";
  }

  // ---------- Gezinme ----------
  let cur = "home", leaving = false, sheetState = null, armedExit = false, tick = null;

  function show(html, back, still) {
    clearInterval(tick); tick = null;
    const y = window.scrollY;
    app.innerHTML = `<main class="screen${back ? " back" : ""}${still ? " still" : ""}">${html}</main>`;
    window.scrollTo(0, still ? y : 0);
  }

  window.addEventListener("popstate", e => {
    const st = e.state && e.state.s;
    if (!sheetState) leaveHook();
    if (sheetState) { const s = sheetState; closeSheet(true); if (!s.pushed) history.pushState({ s: cur }, ""); return; }
    if (cur === "quiz" && !leaving && st !== "quiz") { history.pushState({ s: "quiz" }, ""); askExit(); return; }
    leaving = false;
    if (st === "root") {
      if (cur !== "home") home(true);
      toast("Çıkmak için tekrar geri bas");
      armedExit = true;
      setTimeout(() => { if (armedExit && history.state && history.state.s === "root") history.pushState({ s: "home" }, ""); armedExit = false; }, 2000);
      return;
    }
    if (st === "decks") return decks(true);
    if (st === "sum") return sumList(true);
    if (st === "conf") return confView(true);
    if (st === "stats") return statsView(true);
    if (st === "past") return pastList(true);
    if (st === "sumsec" && e.state.i != null) return sumSection(e.state.i);
    if (st === "cards" && ks) return card();
    if (st === "home" || !st) home(true);
  });

  function enter(screen) {
    if (history.state && (history.state.s === "quiz" || history.state.s === "result")) history.replaceState({ s: screen }, "");
    else history.pushState({ s: screen }, "");
  }

  // ---------- Alt sayfa ----------
  function sheet(html, push) {
    closeSheet(true);
    const scrim = document.createElement("div"); scrim.className = "scrim";
    const el = document.createElement("div"); el.className = "sheet"; el.setAttribute("role", "dialog"); el.innerHTML = html;
    document.body.append(scrim, el);
    scrim.onclick = () => dismissSheet();
    sheetState = { el, scrim, pushed: !!push };
    if (push) history.pushState({ s: "sheet" }, "");
    return el;
  }
  function closeSheet() {
    if (!sheetState) return;
    sheetState.el.remove(); sheetState.scrim.remove(); sheetState = null;
  }
  function dismissSheet() {
    if (!sheetState) return;
    if (sheetState.pushed) history.back(); else closeSheet();
  }

  function askExit() {
    const el = sheet(`<h3>Testten çıkılsın mı?</h3><p>Cevapların kaydedildi. Ana sayfadan aynı yerden devam edebilirsin.</p>
      <div class="acts"><button class="btn ghost" data-a="stay">Devam et</button><button class="btn" data-a="go">Çık</button></div>`);
    el.querySelector('[data-a="stay"]').onclick = () => closeSheet();
    el.querySelector('[data-a="go"]').onclick = () => { closeSheet(); leaving = true; history.back(); };
  }

  function settings() {
    const el = sheet(`<h3>Ayarlar</h3>
      <div class="field"><label>Tema</label><div class="seg" data-k="theme">
        <button data-v="auto">Sistem</button><button data-v="light">Açık</button><button data-v="dark">Koyu</button></div></div>
      <div class="field"><label>Bir oturumda soru sayısı</label><div class="seg" data-k="n">
        <button data-v="10">10</button><button data-v="20">20</button><button data-v="40">40</button></div></div>
      <div class="field"><label>Yedek</label><div class="acts" style="margin-top:10px"><button class="btn ghost" data-a="exp">Yedeği indir</button><button class="btn ghost" data-a="imp">Yedeği yükle</button></div></div>
      <div class="acts"><button class="btn ghost" data-a="reset">İlerlemeyi sıfırla</button><button class="btn" data-a="ok">Tamam</button></div>`, true);
    el.querySelector('[data-a="exp"]').onclick = () => backupExport();
    el.querySelector('[data-a="imp"]').onclick = () => backupImport();
    const sync = () => el.querySelectorAll(".seg").forEach(g => g.querySelectorAll("button").forEach(b => b.setAttribute("aria-pressed", String(S.set[g.dataset.k]) === b.dataset.v)));
    sync();
    el.querySelectorAll(".seg button").forEach(b => b.onclick = () => {
      const k = b.parentNode.dataset.k; S.set[k] = k === "n" ? +b.dataset.v : b.dataset.v; save(); applyTheme(); sync();
      if (k === "n" && cur === "home") { const h = app.querySelector(".sec h2 span:last-child"); if (h) h.textContent = S.set.n + " soruluk oturum"; }
    });
    el.querySelector('[data-a="ok"]').onclick = () => dismissSheet();
    el.querySelector('[data-a="reset"]').onclick = () => {
      el.innerHTML = `<h3>Tüm ilerleme silinsin mi?</h3><p>Çözdüğün soruların kaydı, yanlışların ve işaretlediklerin silinir. Bu geri alınamaz.</p>
        <div class="acts"><button class="btn ghost" data-a="no">Vazgeç</button><button class="btn" data-a="yes">Sil</button></div>`;
      el.querySelector('[data-a="no"]').onclick = () => dismissSheet();
      el.querySelector('[data-a="yes"]').onclick = () => { S.p = {}; S.k = {}; S.flags = []; S.sess = null; S.days = {}; S.dl = {}; S.mix = []; S.exams = []; S.past = {}; save(); dismissSheet(); home(); toast("İlerleme sıfırlandı"); };
    };
  }

  // ---------- Ana sayfa ----------
  function home(back) {
    cur = "home";
    const T = totals(), n = S.set.n, ss = S.sess;
    const fRows = Object.keys(FOCUS).map(k => {
      const list = Q.filter(q => q.f === k), g = groupStat(list);
      return { k, g, weak: g.seen >= 6 && g.acc != null && g.acc < 0.6 };
    });
    const tRows = Object.keys(TOPICS).map(k => ({ k, g: groupStat(Q.filter(q => q.t === k)) }));
    const dateStr = new Date().toLocaleDateString("tr-TR", { day: "numeric", month: "long" });
    const st = streak();

    show(`
      <div class="bar"><div class="brand">MKS Hazırlık<span>${esc(dateStr)}</span></div><div class="grow"></div>
        <button class="icon-btn" data-a="set" aria-label="Ayarlar">${ICON.gear}</button></div>
      <section class="hero">
        <div class="k">Çözülen soru</div>
        <div class="big"><div class="num mono" data-count="${T.seen}">0</div><div class="of">/ ${Q.length}<br>soru bankası</div></div>
        <div class="meter"><i data-w="${(T.seen / Q.length * 100).toFixed(1)}"></i></div>
        <div class="stats">
          <div><b class="mono">${pct(T.acc)}</b><small>doğruluk</small></div>
          <div><b class="mono">${T.wrong}</b><small>bekleyen yanlış</small></div>
          <div><b class="mono">${st}</b><small>gün seri</small></div>
        </div>
      </section>

      <section class="sec">
        <h2><span>Çalış</span><span>${n} soruluk oturum</span></h2>
        ${ss ? `<button class="row primary" data-a="resume"><div class="t"><b>Kaldığın yerden devam et</b><small>${esc(ss.title)} · ${ss.i + 1}. soru / ${ss.ids.length}</small></div>${ICON.arr}</button>` : ""}
        <button class="row${ss ? "" : " primary"}" data-a="weak"><div class="t"><b>Eksiklerim</b><small>Zayıf olduğun konulardan ve yanlışlarından karışık</small></div>${ICON.arr}</button>
        <button class="row" data-a="due" ${T.due ? "" : "disabled"}><div class="t"><b>Günün tekrarı</b><small>Tekrar zamanı gelen sorular</small></div><span class="n">${T.due}</span>${ICON.arr}</button>
        <button class="row" data-a="wrong" ${T.wrong ? "" : "disabled"}><div class="t"><b>Yanlışlarım</b><small>Son cevabı yanlış olan sorular</small></div><span class="n">${T.wrong}</span>${ICON.arr}</button>
        <button class="row" data-a="past"><div class="t"><b>Çıkmış sınavlar</b><small>Mart ve Ağustos 2026 kitapçıkları, AÖF sınavları</small></div><span class="n">${EXAMS.length}</span>${ICON.arr}</button>
        <button class="row" data-a="exam"><div class="t"><b>Sınav provası</b><small>100 soru, gerçek dağılım, süreli, 70 puan barajı</small></div><span class="n">100</span>${ICON.arr}</button>
        <button class="row" data-a="mix"><div class="t"><b>Karışık test</b><small>Tüm derslerden, önce görmediklerin</small></div>${ICON.arr}</button>
        <button class="row" data-a="flags" ${S.flags.length ? "" : "disabled"}><div class="t"><b>İşaretlediklerim</b><small>Soru ekranında bayrakla işaretlediklerin</small></div><span class="n">${S.flags.length}</span>${ICON.arr}</button>
      </section>

      <section class="sec">
        <h2><span>Ezberle</span><span>kart, oyun, özet</span></h2>
        <button class="row" data-a="cards"><div class="t"><b>Ezber kartları</b><small>${kStat(K).due ? kStat(K).due + " kart tekrar bekliyor" : "Başkentler, yıllar, eserler, terimler"}</small></div><span class="n">${K.length}</span>${ICON.arr}</button>
        <button class="row" data-a="listen"><div class="t"><b>Sesli dinle</b><small>Kartları telefon okusun, sen yürürken dinle</small></div>${ICON.arr}</button>
        <button class="row" data-a="order"><div class="t"><b>Zaman sıralaması</b><small>Olayları eskiden yeniye diz</small></div><span class="n">${EV.length}</span>${ICON.arr}</button>
        <button class="row" data-a="match"><div class="t"><b>Eşleştirme</b><small>Başkent, müze, yapı, yıl eşleştir</small></div><span class="n">${PAIRS.length}</span>${ICON.arr}</button>
        <button class="row" data-a="sum"><div class="t"><b>Konu özetleri</b><small>Tablolar, aranabilir, internetsiz</small></div><span class="n">${SUMS.length}</span>${ICON.arr}</button>
        <button class="row" data-a="map"><div class="t"><b>Harita</b><small>Antik kent, müze, UNESCO alanı hangi ilde</small></div><span class="n">${PLACES.length}</span>${ICON.arr}</button>
        <button class="row" data-a="conf"><div class="t"><b>Karıştırdıkların</b><small>En çok karıştırdığın ikililer ve farkları</small></div><span class="n">${myMixes().length || CONF.length}</span>${ICON.arr}</button>
      </section>

      <section class="sec">
        <h2><span>İlerleme</span><span></span></h2>
        <button class="row" data-a="stats"><div class="t"><b>İstatistikler</b><small>Günlük çalışma, derslere göre doğruluk, provalar</small></div>${ICON.arr}</button>
        <button class="row" data-a="backup"><div class="t"><b>Yedekle ve geri yükle</b><small>İlerlemeni dosyaya kaydet, başka cihaza taşı</small></div>${ICON.arr}</button>
      </section>

      <section class="sec">
        <h2><span>Öncelikli konular</span><span>doğru / toplam</span></h2>
        ${fRows.map(r => topicRow("f", r.k, FOCUS[r.k][0], r.g, r.weak)).join("")}
      </section>

      <section class="sec">
        <h2><span>Dersler</span><span>doğru / toplam</span></h2>
        ${tRows.map(r => topicRow("t", r.k, TOPICS[r.k], r.g, r.g.seen >= 6 && r.g.acc != null && r.g.acc < 0.6)).join("")}
      </section>

      ${/MKSApp/.test(navigator.userAgent) ? "" : `<section class="sec"><h2><span>Telefonda</span><span>Android</span></h2>
        <a class="row" href="https://github.com/aijeculate/mks-hazirlik/releases/latest/download/mks-hazirlik.apk" style="color:inherit;text-decoration:none"><div class="t"><b>Android uygulamasını indir</b><small>APK dosyası. İlerleme her cihazda ayrı tutulur.</small></div>${ICON.arr}</a></section>`}

      <p class="foot">Çubuğun açık kısmı gördüğün, koyu kısmı son denemede doğru bildiğin sorulardır. Yanlış yaptığın sorular 10 dakika sonra, doğru bildiklerin 1, 3, 7, 16 ve 35 gün arayla tekrar karşına çıkar.</p>
    `, back);

    requestAnimationFrame(() => {
      app.querySelectorAll("[data-w]").forEach(i => i.style.width = i.dataset.w + "%");
      app.querySelectorAll("[data-count]").forEach(el => countUp(el, +el.dataset.count, v => v.toLocaleString("tr-TR")));
    });

    app.querySelectorAll("[data-a]").forEach(b => b.onclick = () => {
      const a = b.dataset.a, n = S.set.n;
      if (a === "set") return settings();
      if (a === "resume") return quiz();
      if (a === "weak") return start("Eksiklerim", weakPlan(n));
      if (a === "cards") return decks();
      if (a === "listen") return listenMenu();
      if (a === "order") return orderMenu();
      if (a === "match") return matchMenu();
      if (a === "sum") return sumList();
      if (a === "map") return mapMenu();
      if (a === "conf") return confView();
      if (a === "stats") return statsView();
      if (a === "backup") return backupSheet();
      if (a === "due") return start("Günün tekrarı", shuffle(Q.filter(isDue)).slice(0, n));
      if (a === "wrong") return start("Yanlışlarım", shuffle(Q.filter(isWrong)).slice(0, n));
      if (a === "past") return pastList();
      if (a === "exam") return examSetup();
      if (a === "mix") return start("Karışık test", prioritized(Q, n));
      if (a === "flags") return start("İşaretlediklerim", shuffle(S.flags.map(id => BY.get(id)).filter(Boolean)).slice(0, n));
    });
    app.querySelectorAll("[data-g]").forEach(b => b.onclick = () => {
      const [kind, k] = b.dataset.g.split(":"), n = S.set.n;
      const list = Q.filter(q => (kind === "f" ? q.f : q.t) === k);
      start(kind === "f" ? FOCUS[k][0] : TOPICS[k], prioritized(list, n));
    });
  }
  function topicRow(kind, k, name, g, weak) {
    return `<button class="topic${weak ? " weak" : ""}" data-g="${kind}:${k}"><b>${esc(name)}</b>
      <span class="n">${g.right} / ${g.total}</span>
      <span class="m"><em data-w="${(g.seen / g.total * 100).toFixed(1)}"></em><i data-w="${(g.right / g.total * 100).toFixed(1)}"></i></span></button>`;
  }

  // ---------- Oturum ----------
  function start(title, list, exam, limit, pk) {
    if (!list.length) { toast("Bu bölümde soru yok"); return; }
    const begin = () => { S.sess = { title, ids: list.map(q => q.id), i: 0, ans: {}, exam: !!exam, t0: Date.now(), limit: limit || 0, pk: pk || null }; save(); quiz(); };
    const ss = S.sess;
    if (ss && Object.keys(ss.ans).length && (cur === "home" || cur === "past")) {
      const el = sheet(`<h3>Yarım kalan oturum var</h3><p>“${esc(ss.title)}” oturumunda ${Object.keys(ss.ans).length} soru cevapladın. Yeni oturum başlatırsan bu oturum kapanır.</p>
        <div class="acts"><button class="btn ghost" data-a="old">Ona devam et</button><button class="btn" data-a="new">Yeni başlat</button></div>`);
      el.querySelector('[data-a="old"]').onclick = () => { closeSheet(); quiz(); };
      el.querySelector('[data-a="new"]').onclick = () => { closeSheet(); begin(); };
      return;
    }
    begin();
  }

  const fmtTime = ms => { const s = Math.floor(ms / 1000); return `${Math.floor(s / 3600)}:${String(Math.floor(s / 60) % 60).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`; };
  const answeredCount = ss => Object.keys(ss.ans).filter(k => ss.ans[k] != null).length;

  function quiz() {
    const ss = S.sess; if (!ss) return home();
    if (cur !== "quiz") enter("quiz");
    cur = "quiz";
    const q = BY.get(ss.ids[ss.i]);
    if (!q) { S.sess = null; save(); return home(); }
    const chosen = ss.ans[ss.i];
    const answered = chosen != null && !ss.exam;
    const flagged = S.flags.includes(q.id);
    const last = ss.i === ss.ids.length - 1;
    const progOf = () => ss.exam ? answeredCount(ss) / ss.ids.length : (ss.i + (ss.ans[ss.i] != null ? 1 : 0)) / ss.ids.length;
    const nextLabel = () => ss.exam ? (last ? "Sınavı bitir" : ss.ans[ss.i] == null ? "Boş geç" : "Sonraki") : (last ? "Sonucu gör" : "Sonraki");

    show(`
      <div class="qbar">
        <div class="bar"><button class="icon-btn" data-a="x" aria-label="Kapat">${ICON.close}</button>
          ${ss.exam
            ? `<button class="grow mono qcount" data-a="list" aria-label="Soru listesi">${ss.i + 1} <span class="mute">/ ${ss.ids.length}</span>${ICON.grid}</button>`
            : `<div class="grow mono qcount">${ss.i + 1} <span class="mute">/ ${ss.ids.length}</span></div>`}
          <button class="icon-btn" data-a="flag" aria-label="İşaretle" aria-pressed="${flagged}">${flagged ? ICON.flagOn : ICON.flag}</button></div>
        <div class="prog"><i style="width:${(ss.i / ss.ids.length * 100).toFixed(2)}%"></i></div>
      </div>
      <div class="qmeta"><span>${esc(ss.title)}</span><span>·</span><span>${esc(TOPICS[q.t] || "")}</span>${EXN[q.s] ? `<span class="tag past">${esc((REAL.has(q.s) ? "" : "AÖF ") + EXN[q.s].name + (q.x ? " · " + q.x : ""))}</span>` : ""}${ss.exam ? `<span class="grow"></span><span class="timer" id="tm"></span>` : ""}</div>
      <h1 class="qtext">${esc(q.q)}</h1>
      <div class="opts" role="list">
        ${ordOf(ss, ss.i).map((i, pos) => `<button class="opt" data-i="${i}"><span class="l">${L[pos]}</span><span class="x">${esc(q.o[i])}</span><span class="mk"></span></button>`).join("")}
      </div>
      ${ss.exam ? `<p class="hint mute">Cevabını değiştirmek için başka şıkka dokun, silmek için aynı şıkka tekrar dokun.</p>` : ""}
      <div id="fb"></div>
      <div class="dock"><div class="in">
        ${ss.exam ? `<button class="btn ghost" data-a="prev" ${ss.i ? "" : "disabled"}>${ICON.left}<span>Önceki</span></button>` : ""}
        <button class="btn" data-a="next" ${(ss.exam || answered) ? "" : "disabled"}>${nextLabel()} <kbd>↵</kbd></button>
      </div></div>
    `);
    requestAnimationFrame(() => { const p = app.querySelector(".prog i"); if (p) p.style.width = (progOf() * 100).toFixed(2) + "%"; });

    const opts = app.querySelectorAll(".opt");
    const markPicked = i => opts.forEach(o => o.classList.toggle("picked", +o.dataset.i === i));

    if (ss.exam) {
      const tm = document.getElementById("tm");
      const upd = () => {
        if (ss.limit) {
          const left = ss.t0 + ss.limit - Date.now();
          if (left <= 0) { clearInterval(tick); toast("Süre doldu"); return finish(); }
          tm.textContent = fmtTime(left); tm.classList.toggle("low", left < 10 * MIN);
        } else tm.textContent = fmtTime(Date.now() - ss.t0);
      };
      upd(); tick = setInterval(upd, 1000);
      if (chosen != null) markPicked(chosen);
    } else if (answered) paint(q, chosen, false);

    opts.forEach(b => b.onclick = () => pick(+b.dataset.i));
    app.querySelector('[data-a="x"]').onclick = () => history.back();
    app.querySelector('[data-a="flag"]').onclick = e => {
      const k = S.flags.indexOf(q.id); if (k >= 0) S.flags.splice(k, 1); else S.flags.push(q.id); save();
      const on = k < 0; e.currentTarget.innerHTML = on ? ICON.flagOn : ICON.flag; e.currentTarget.setAttribute("aria-pressed", on);
      toast(on ? "İşaretlendi" : "İşaret kaldırıldı");
    };
    app.querySelector('[data-a="next"]').onclick = next;
    const pv = app.querySelector('[data-a="prev"]'); if (pv) pv.onclick = () => go(ss.i - 1);
    const ls = app.querySelector('[data-a="list"]'); if (ls) ls.onclick = examList;

    function pick(i) {
      if (ss.exam) {
        if (ss.ans[ss.i] === i) { delete ss.ans[ss.i]; markPicked(-1); }
        else { ss.ans[ss.i] = i; markPicked(i); vib(8); }
        save();
        app.querySelector('[data-a="next"]').innerHTML = `${nextLabel()} <kbd>↵</kbd>`;
        app.querySelector(".prog i").style.width = (progOf() * 100).toFixed(2) + "%";
        return;
      }
      if (ss.ans[ss.i] != null) return;
      ss.ans[ss.i] = i; record(q.id, i === q.a, i); save();
      paint(q, i, true);
      app.querySelector(".prog i").style.width = (progOf() * 100).toFixed(2) + "%";
      app.querySelector('[data-a="next"]').disabled = false;
    }
  }

  function go(i) {
    const ss = S.sess; if (!ss || i < 0 || i >= ss.ids.length) return;
    ss.i = i; save(); quiz();
  }

  // Deneme sınavında tüm sorular: cevaplananlar dolu, boşlar çizgili, işaretliler köşe işaretli
  function examList() {
    const ss = S.sess; if (!ss) return;
    const n = answeredCount(ss), blank = ss.ids.length - n;
    const el = sheet(`<h3>Sorular</h3>
      <p>${n} cevaplandı · ${blank} boş · <span class="mono">${ss.limit ? fmtTime(Math.max(0, ss.t0 + ss.limit - Date.now())) + " kaldı" : fmtTime(Date.now() - ss.t0)}</span></p>
      <div class="legend mute"><span><i class="sw ans"></i>Cevaplandı</span><span><i class="sw"></i>Boş</span><span><i class="sw fl"></i>İşaretli</span></div>
      <div class="qgrid">${ss.ids.map((id, i) => {
        const c = ["qn"]; if (ss.ans[i] != null) c.push("ans"); if (i === ss.i) c.push("cur"); if (S.flags.includes(id)) c.push("fl");
        return `<button class="${c.join(" ")}" data-j="${i}" aria-label="${i + 1}. soru${ss.ans[i] != null ? ", cevap " + letter(ss, i, ss.ans[i]) : ", boş"}">${i + 1}${ss.ans[i] != null ? `<small>${letter(ss, i, ss.ans[i])}</small>` : ""}</button>`;
      }).join("")}</div>
      <div class="acts"><button class="btn ghost" data-a="close">Kapat</button><button class="btn" data-a="end">Sınavı bitir</button></div>`);
    el.classList.add("tall");
    el.querySelectorAll("[data-j]").forEach(b => b.onclick = () => { closeSheet(); go(+b.dataset.j); });
    el.querySelector('[data-a="close"]').onclick = () => closeSheet();
    el.querySelector('[data-a="end"]').onclick = () => { closeSheet(); confirmFinish(); };
    const curBtn = el.querySelector(".qn.cur"); if (curBtn) curBtn.scrollIntoView({ block: "center" });
  }

  function confirmFinish() {
    const ss = S.sess; if (!ss) return;
    const blank = ss.ids.length - answeredCount(ss);
    const el = sheet(`<h3>Sınav bitirilsin mi?</h3>
      <p>${blank ? `${blank} soru boş kaldı. Boş sorular yanlış sayılmaz ama puana da eklenmez.` : "Bütün soruları cevapladın."} Bitirince cevaplar ve açıklamalar gösterilir.</p>
      <div class="acts">${blank ? `<button class="btn ghost" data-a="first">İlk boş soruya git</button>` : `<button class="btn ghost" data-a="back">Geri dön</button>`}<button class="btn" data-a="end">Bitir</button></div>`);
    const fb = el.querySelector('[data-a="first"]');
    if (fb) fb.onclick = () => { closeSheet(); go(ss.ids.findIndex((_, i) => ss.ans[i] == null)); };
    const bk = el.querySelector('[data-a="back"]'); if (bk) bk.onclick = () => closeSheet();
    el.querySelector('[data-a="end"]').onclick = () => { closeSheet(); finish(); };
  }

  function paint(q, i, live) {
    const ss = S.sess || {};
    const ok = i === q.a, opts = app.querySelectorAll(".opt");
    opts.forEach(o => {
      const k = +o.dataset.i; o.disabled = true;
      if (k === q.a) { o.classList.add("right"); o.querySelector(".mk").innerHTML = ICON.ok; }
      else if (k === i) { o.classList.add("wrong"); o.querySelector(".mk").innerHTML = ICON.no; }
      else o.classList.add("dim");
    });
    if (live) { vib(ok ? 12 : [20, 40, 20]); if (!ok) { const w = app.querySelector(".opt.wrong"); w.classList.add("shake"); } }
    const yours = !ok && q.n[i] ? `<div class="why yours"><h4>Neden ${letter(ss, ss.i, i)} değil</h4><p>${esc(q.n[i])}</p></div>` : "";
    document.getElementById("fb").innerHTML = `<section class="fb">
      <div class="verdict">${ok ? "Doğru." : "Yanlış."} <small>${ok ? "" : "Doğru cevap " + letter(ss, ss.i, q.a)}</small></div>
      ${yours}
      <div class="why"><h4>Açıklama</h4><p>${esc(q.e)}</p>${q.r && refLabel(q.r) ? `<p class="mute ref">${esc(refLabel(q.r))}</p>` : ""}</div></section>`;
    if (live && !ok) setTimeout(() => { const f = document.getElementById("fb"); if (f && f.getBoundingClientRect().top > innerHeight * 0.7) f.scrollIntoView({ behavior: "smooth", block: "start" }); }, 260);
  }

  function next() {
    const ss = S.sess; if (!ss) return;
    if (!ss.exam && ss.ans[ss.i] == null) return;
    if (ss.i < ss.ids.length - 1) go(ss.i + 1);
    else if (ss.exam) confirmFinish();
    else finish();
  }

  function finish() {
    const ss = S.sess; if (!ss) return; clearInterval(tick);
    if (ss.exam) ss.ids.forEach((id, i) => { if (ss.ans[i] != null) record(id, ss.ans[i] === BY.get(id).a, ss.ans[i]); });
    const items = ss.ids.map((id, i) => ({ q: BY.get(id), a: ss.ans[i], L: ordOf(ss, i).reduce((m, k, pos) => (m[k] = L[pos], m), {}) }));
    S.sess = null; save();
    result(ss, items);
  }

  // ---------- Sonuç ----------
  function result(ss, items) {
    cur = "result";
    history.replaceState({ s: "result" }, "");
    const right = items.filter(x => x.a === x.q.a).length, blank = items.filter(x => x.a == null).length;
    const wrong = items.length - right - blank;
    const mins = Math.round((Date.now() - ss.t0) / 60000);
    const byT = {};
    items.forEach(x => { const t = byT[x.q.t] = byT[x.q.t] || { r: 0, n: 0 }; t.n++; if (x.a === x.q.a) t.r++; });
    const tRows = Object.entries(byT).sort((a, b) => a[1].r / a[1].n - b[1].r / b[1].n);
    const bad = items.filter(x => x.a !== x.q.a);
    const score = Math.round(right / items.length * 100);
    if (ss.pk && !ss.saved) (S.past[ss.pk] = S.past[ss.pk] || []).push([Date.now(), right, items.length]);
    if (ss.exam && !ss.saved && !ss.pk) S.exams.push([Date.now(), score, items.length, mins, ss.limit ? Math.round(ss.limit / MIN) : 0]);
    if (!ss.saved) { ss.saved = 1; save(); }
    const verdict = ss.exam ? `<p class="verdict-big">${score >= 70 ? "Geçtin." : "Baraj 70, " + (70 - score) + " puan eksik."}</p>` : "";
    const line = right === items.length ? "Hepsi doğru." : wrong + blank === 1 ? "Tek bir hata var." : `${wrong} yanlış${blank ? `, ${blank} boş` : ""}. Yanlışlar aşağıda, açıklamalarıyla.`;

    show(`
      <div class="bar"><button class="icon-btn" data-a="home" aria-label="Ana sayfa">${ICON.close}</button><div class="grow"></div></div>
      <section class="res-head">
        <div class="k mono mute" style="font-size:12px;text-transform:uppercase;letter-spacing:.06em">${esc(ss.title)} · ${mins || 1} dk</div>
        <div class="num mono" style="margin-top:14px"><span data-count="${ss.exam ? score : right}">0</span><small> ${ss.exam ? "puan" : "/ " + items.length}</small></div>
        ${verdict}<p>${line}</p>
      </section>
      ${tRows.length > 1 ? `<section class="sec"><h2><span>Derslere göre</span><span>doğru</span></h2>
        ${tRows.map(([k, v]) => `<div class="topic" style="cursor:default"><b>${esc(TOPICS[k])}</b><span class="n">${v.r} / ${v.n}</span><span class="m"><i data-w="${(v.r / v.n * 100).toFixed(1)}"></i></span></div>`).join("")}</section>` : ""}
      ${bad.length ? `<section class="sec"><h2><span>Gözden geçir</span><span>${bad.length}</span></h2>
        ${bad.map((x, k) => `<div class="rev bad"><button data-r="${k}"><span class="s">${x.a == null ? "–" : (x.L || L)[x.a]}</span><span class="q">${esc(x.q.q)}</span></button>
          <div class="body"><p>Doğru cevap: <b>${(x.L || L)[x.q.a]}) ${esc(x.q.o[x.q.a])}</b></p>
          ${x.a != null ? `<p style="margin-top:8px">Senin cevabın: ${(x.L || L)[x.a]}) ${esc(x.q.o[x.a])}${x.q.n[x.a] ? ` — ${esc(x.q.n[x.a])}` : ""}</p>` : ""}
          <p style="margin-top:8px">${esc(x.q.e)}</p></div></div>`).join("")}</section>` : ""}
      <div class="dock"><div class="in">
        <button class="btn ghost" data-a="home">Ana sayfa</button>
        ${bad.length ? `<button class="btn" data-a="redo">Yanlışları tekrar çöz</button>` : `<button class="btn" data-a="more">Yeni oturum</button>`}
      </div></div>
    `);
    requestAnimationFrame(() => {
      app.querySelectorAll("[data-w]").forEach(i => i.style.width = i.dataset.w + "%");
      app.querySelectorAll("[data-count]").forEach(el => countUp(el, +el.dataset.count, v => v));
    });
    app.querySelectorAll("[data-r]").forEach(b => b.onclick = () => b.parentNode.classList.toggle("open"));
    app.querySelectorAll('[data-a="home"]').forEach(b => b.onclick = () => history.back());
    const rd = app.querySelector('[data-a="redo"]'); if (rd) rd.onclick = () => start(ss.title + " · tekrar", shuffle(bad.map(x => x.q)));
    const mo = app.querySelector('[data-a="more"]'); if (mo) mo.onclick = () => start("Eksiklerim", weakPlan(S.set.n));
  }

  // ---------- Ezber kartları ----------
  const K = (window.KB || []).map(r => ({ id: r[0], d: r[1], f: r[2], b: r[3], x: r[4] }));
  const DECKS = Object.assign({}, Object.fromEntries(Object.entries(FOCUS).map(([k, v]) => [k, v[0]])), { diger: "Diğer dersler" });
  const KINT = [MIN, DAY, 3 * DAY, 7 * DAY, 16 * DAY, 35 * DAY, 90 * DAY];
  S.k = S.k || {};
  const kr = id => S.k[id];
  const kDue = c => kr(c.id) && kr(c.id).d <= Date.now();
  function kStat(list) {
    let due = 0, fresh = 0, learned = 0;
    for (const c of list) { const r = kr(c.id); if (!r) fresh++; else { if (r.d <= Date.now()) due++; if (r.b >= 2) learned++; } }
    return { due, fresh, learned, total: list.length };
  }
  function kRate(id, g) {        // g: 0 bilmiyordum, 1 zorlandım, 2 bildim
    const r = S.k[id] || { b: 0, d: 0, s: 0 };
    r.s++;
    if (g === 0) r.b = 0; else if (g === 1) r.b = Math.max(1, Math.min(r.b, 2)); else r.b = Math.min(r.b + 1, KINT.length - 1);
    r.d = Date.now() + (g === 1 ? DAY : KINT[r.b]);
    S.k[id] = r;
    const day = today(); S.days[day] = (S.days[day] || 0) + 1;
  }
  // Önce zamanı gelenler, sonra yeni kartlar (bilgi kartları soru kartlarından önce)
  function kPlan(list, n) {
    const due = shuffle(list.filter(kDue)).sort((a, b) => kr(a.id).d - kr(b.id).d);
    const fresh = list.filter(c => !kr(c.id));
    const fr = [...shuffle(fresh.filter(c => c.id[0] === "f")), ...shuffle(fresh.filter(c => c.id[0] !== "f"))];
    return [...due.slice(0, n), ...fr].slice(0, n);
  }

  function decks(back) {
    if (cur !== "decks") { if (history.state && history.state.s === "cards") history.replaceState({ s: "decks" }, ""); else if (!back) history.pushState({ s: "decks" }, ""); }
    cur = "decks";
    const all = kStat(K);
    const rows = Object.keys(DECKS).map(k => {
      const list = K.filter(c => c.d === k), st = kStat(list);
      return `<button class="topic" data-k="${k}"><b>${esc(DECKS[k])}</b>
        <span class="n">${st.due ? `<span class="kdue">${st.due} tekrar</span> · ` : ""}${st.learned} / ${st.total}</span>
        <span class="m"><em data-w="${((st.total - st.fresh) / st.total * 100).toFixed(1)}"></em><i data-w="${(st.learned / st.total * 100).toFixed(1)}"></i></span></button>`;
    }).join("");
    show(`
      <div class="bar"><button class="icon-btn" data-a="back" aria-label="Geri">${ICON.left}</button><div class="grow brand" style="text-align:center">Ezber kartları</div><span style="width:40px"></span></div>
      <section class="hero">
        <div class="k">Öğrenilen kart</div>
        <div class="big"><div class="num mono" data-count="${all.learned}">0</div><div class="of">/ ${all.total}<br>kart</div></div>
        <div class="meter"><i data-w="${(all.learned / all.total * 100).toFixed(1)}"></i></div>
      </section>
      <section class="sec">
        <button class="row primary" data-a="mixk"><div class="t"><b>Bugünün kartları</b><small>${all.due ? `${all.due} tekrar, ardından yeni kartlar` : "Yeni kartlar, önce senin çalışma listendeki bilgiler"}</small></div><span class="n">${Math.min(S.set.n, all.due + all.fresh)}</span>${ICON.arr}</button>
      </section>
      <section class="sec"><h2><span>Desteler</span><span>öğrenilen / toplam</span></h2>${rows}</section>
      <p class="foot">Kartı çevir, sonra ne kadar bildiğini seç. "Bilmiyordum" dediğin kart bu oturumda tekrar gelir; "Bildim" dediklerin 1, 3, 7, 16, 35 ve 90 gün arayla döner. Kartta sağa kaydırmak "Bildim", sola kaydırmak "Bilmiyordum" demektir.</p>
    `, back);
    requestAnimationFrame(() => {
      app.querySelectorAll("[data-w]").forEach(i => i.style.width = i.dataset.w + "%");
      app.querySelectorAll("[data-count]").forEach(el => countUp(el, +el.dataset.count, v => v.toLocaleString("tr-TR")));
    });
    app.querySelector('[data-a="back"]').onclick = () => history.back();
    app.querySelector('[data-a="mixk"]').onclick = () => cardRun("Bugünün kartları", kPlan(K, S.set.n));
    app.querySelectorAll("[data-k]").forEach(b => b.onclick = () => cardRun(DECKS[b.dataset.k], kPlan(K.filter(c => c.d === b.dataset.k), S.set.n)));
  }

  let ks = null; // { title, q:[ids], i, flipped, tally:[0,0,0], seen:{} }
  function cardRun(title, list, replace) {
    if (!list.length) { toast("Bu destede şimdilik kart yok"); return; }
    ks = { title, q: list.map(c => c.id), i: 0, flipped: false, tally: [0, 0, 0], done: 0 };
    if (replace) history.replaceState({ s: "cards" }, ""); else history.pushState({ s: "cards" }, "");
    card();
  }
  const KBY = new Map(K.map(c => [c.id, c]));

  function card() {
    cur = "cards";
    if (!ks || ks.i >= ks.q.length) return cardsDone();
    const c = KBY.get(ks.q[ks.i]);
    const left = ks.q.length - ks.i;
    const isQ = c.id[0] === "q";
    show(`
      <div class="qbar">
        <div class="bar"><button class="icon-btn" data-a="x" aria-label="Kapat">${ICON.close}</button>
          <div class="grow mono qcount">${left} <span class="mute">kart kaldı</span></div><span style="width:40px"></span></div>
        <div class="prog"><i style="width:${(ks.done / (ks.done + left) * 100).toFixed(2)}%"></i></div>
      </div>
      <div class="qmeta"><span>${esc(ks.title)}</span>${ks.title !== DECKS[c.d] ? `<span>·</span><span>${esc(DECKS[c.d] || "")}</span>` : ""}${kr(c.id) ? "" : '<span class="tag">yeni</span>'}</div>
      <div class="fc${ks.flipped ? " flipped" : ""}" role="button" tabindex="0" aria-label="Kartı çevir">
        <div class="fc-in">
          <div class="fc-face fc-front"><p class="${isQ ? "fq" : "ff"}">${esc(c.f)}</p><span class="fc-hint mono">çevirmek için dokun</span></div>
          <div class="fc-face fc-back"><p class="fq-small">${esc(c.f)}</p><p class="fb-ans">${esc(c.b)}</p>${c.x ? `<p class="fb-x">${esc(c.x)}</p>` : ""}</div>
        </div>
      </div>
      <div class="dock"><div class="in kbtns">
        ${ks.flipped
          ? `<button class="btn ghost" data-g="0">Bilmiyordum</button><button class="btn ghost" data-g="1">Zorlandım</button><button class="btn" data-g="2">Bildim</button>`
          : `<button class="btn" data-a="flip">Cevabı göster <kbd>␣</kbd></button>`}
      </div></div>
    `);
    const fc = app.querySelector(".fc");
    const flip = () => { if (ks.flipped) return; ks.flipped = true; fc.classList.add("flipped"); vib(6); renderDock(); };
    const renderDock = () => {
      app.querySelector(".kbtns").innerHTML = `<button class="btn ghost" data-g="0">Bilmiyordum</button><button class="btn ghost" data-g="1">Zorlandım</button><button class="btn" data-g="2">Bildim</button>`;
      app.querySelectorAll("[data-g]").forEach(b => b.onclick = () => grade(+b.dataset.g));
    };
    fc.onclick = () => flip();
    fc.onkeydown = e => { if (e.key === "Enter") flip(); };
    const fb = app.querySelector('[data-a="flip"]'); if (fb) fb.onclick = flip;
    app.querySelectorAll("[data-g]").forEach(b => b.onclick = () => grade(+b.dataset.g));
    app.querySelector('[data-a="x"]').onclick = () => history.back();

    // Kaydırma: çevrildikten sonra sağa = bildim, sola = bilmiyordum
    let x0 = null, dx = 0;
    fc.addEventListener("pointerdown", e => { if (!ks.flipped) return; x0 = e.clientX; dx = 0; fc.style.transition = "none"; });
    fc.addEventListener("pointermove", e => { if (x0 == null) return; dx = e.clientX - x0; fc.style.transform = `translateX(${dx}px) rotate(${dx / 30}deg)`; fc.dataset.sw = dx > 60 ? "r" : dx < -60 ? "l" : ""; });
    const end = () => {
      if (x0 == null) return; x0 = null; fc.style.transition = "";
      if (Math.abs(dx) > 90) { fc.style.transform = `translateX(${dx > 0 ? 500 : -500}px) rotate(${dx / 15}deg)`; fc.style.opacity = "0"; setTimeout(() => grade(dx > 0 ? 2 : 0), 160); }
      else { fc.style.transform = ""; fc.dataset.sw = ""; }
    };
    fc.addEventListener("pointerup", end); fc.addEventListener("pointercancel", end);
  }

  function grade(g) {
    if (!ks || !ks.flipped) return;
    const id = ks.q[ks.i];
    kRate(id, g); save();
    ks.tally[g]++;
    if (g === 0) { const pos = Math.min(ks.q.length, ks.i + 4); ks.q.splice(pos, 0, id); }
    else ks.done++;
    vib(g === 2 ? 10 : g === 0 ? [15, 30, 15] : 8);
    ks.i++; ks.flipped = false;
    card();
  }

  function cardsDone() {
    cur = "cardsdone";
    history.replaceState({ s: "cardsdone" }, "");
    const t = ks ? ks.tally : [0, 0, 0];
    const all = kStat(K);
    show(`
      <div class="bar"><button class="icon-btn" data-a="back" aria-label="Kapat">${ICON.close}</button><div class="grow"></div></div>
      <section class="res-head">
        <div class="k mono mute" style="font-size:12px;text-transform:uppercase;letter-spacing:.06em">${esc(ks ? ks.title : "")}</div>
        <div class="num mono" style="margin-top:14px"><span data-count="${t[2]}">0</span><small> bildim</small></div>
        <p>${t[1]} zorlandım · ${t[0]} kez bilmiyordum. Bugün tekrarı gelen ${all.due} kart daha var.</p>
      </section>
      <div class="dock"><div class="in">
        <button class="btn ghost" data-a="back">Desteler</button>
        <button class="btn" data-a="again" ${all.due + all.fresh ? "" : "disabled"}>${S.set.n} kart daha</button>
      </div></div>
    `);
    requestAnimationFrame(() => app.querySelectorAll("[data-count]").forEach(el => countUp(el, +el.dataset.count, v => v)));
    app.querySelectorAll('[data-a="back"]').forEach(b => b.onclick = () => history.back());
    app.querySelector('[data-a="again"]').onclick = () => cardRun("Bugünün kartları", kPlan(K, S.set.n), true);
  }

  // ---------- Ortak: seçim listesi (alt sayfa) ----------
  function pickSheet(title, items, onPick) {
    const el = sheet(`<h3>${esc(title)}</h3><div class="picklist">${items.map((it, i) =>
      `<button class="row" data-i="${i}"><div class="t"><b>${esc(it.t)}</b>${it.s ? `<small>${esc(it.s)}</small>` : ""}</div>${ICON.arr}</button>`).join("")}</div>
      <div class="acts"><button class="btn ghost" data-a="c">Vazgeç</button></div>`);
    el.classList.add("tall");
    el.querySelectorAll("[data-i]").forEach(b => b.onclick = () => { closeSheet(); onPick(items[+b.dataset.i]); });
    el.querySelector('[data-a="c"]').onclick = () => closeSheet();
  }
  function goScreen(name) {
    if (history.state && history.state.s === name) history.replaceState({ s: name }, "");
    else history.pushState({ s: name }, "");
    cur = name;
  }
  let onLeave = null;
  function leaveHook() { if (onLeave) { const f = onLeave; onLeave = null; f(); } }

  // ---------- Zaman sıralaması ----------
  const EV = (window.EV || []).map(r => ({ g: r[0], t: r[1], y: r[2], d: r[3] }));
  const EVG = window.EVG || {};
  let og = null; // { title, rounds:[[ev..]], r, placed:[], checked, score }
  function orderMenu() {
    const items = [{ t: "Karışık", s: "Bütün dönemlerden", g: null }].concat(Object.keys(EVG).map(g => ({ t: EVG[g], s: EV.filter(e => e.g === g).length + " olay", g })));
    pickSheet("Hangi dönem?", items, it => orderStart(it.t, it.g));
  }
  function orderRound(pool) {
    for (let tries = 0; tries < 50; tries++) {
      const pick = []; const years = new Set();
      for (const e of shuffle(pool)) { if (!years.has(e.y)) { pick.push(e); years.add(e.y); } if (pick.length === 5) break; }
      if (pick.length === 5) return pick;
    }
    return shuffle(pool).slice(0, 5);
  }
  function orderStart(title, g) {
    const pool = g ? EV.filter(e => e.g === g) : EV;
    og = { title, g, rounds: Array.from({ length: 8 }, () => orderRound(pool)), r: 0, placed: [], checked: false, score: 0, mx: 0 };
    goScreen("order"); orderView();
  }
  function orderView() {
    const still = cur === "order";
    cur = "order";
    if (og.r >= og.rounds.length) return gameDone("Zaman sıralaması", `${og.score} / ${og.mx}`, "olay doğru yerde", () => orderStart(og.title, og.g));
    const set = og.rounds[og.r], placed = og.placed.map(i => set[i]);
    const correct = set.slice().sort((a, b) => a.y - b.y);
    const slots = [0, 1, 2, 3, 4].map(k => {
      const e = placed[k];
      if (!e) return `<div class="slot empty"><span class="sn mono">${k + 1}</span><span class="mute">${k === placed.length ? "buraya" : ""}</span></div>`;
      const ok = og.checked ? correct[k] === e : null;
      return `<button class="slot${ok === true ? " ok" : ok === false ? " bad" : ""}" data-s="${k}" ${og.checked ? "disabled" : ""}><span class="sn mono">${k + 1}</span><span class="st">${esc(e.t)}</span>${og.checked ? `<span class="sd mono">${esc(e.d)}</span>` : ""}</button>`;
    }).join("");
    const pool = set.map((e, i) => og.placed.includes(i) ? "" : `<button class="chip" data-p="${i}">${esc(e.t)}</button>`).join("");
    const okCount = og.checked ? placed.filter((e, k) => correct[k] === e).length : 0;
    show(`
      <div class="qbar"><div class="bar"><button class="icon-btn" data-a="x" aria-label="Kapat">${ICON.close}</button>
        <div class="grow mono qcount">${og.r + 1} <span class="mute">/ ${og.rounds.length}</span></div><span class="mono" style="width:40px;text-align:right">${og.score}</span></div>
        <div class="prog"><i style="width:${(og.r / og.rounds.length * 100).toFixed(1)}%"></i></div></div>
      <div class="qmeta"><span>Zaman sıralaması</span><span>·</span><span>${esc(og.title)}</span></div>
      <h1 class="qtext" style="font-size:19px">En eskiden en yeniye sırala.<span class="mute" style="display:block;font-size:14.5px;font-family:var(--sans);margin-top:4px">Olaylara sırayla dokun. Yanlış koyduğuna dokunursan geri alır.</span></h1>
      <div class="slots">${slots}</div>
      ${og.checked ? `<section class="fb"><div class="verdict">${okCount === 5 ? "Hepsi doğru." : okCount + " / 5 doğru yerde."}</div>
        ${okCount < 5 ? `<div class="why"><h4>Doğru sıra</h4><p>${correct.map(e => `<span class="mono">${esc(e.d)}</span> ${esc(e.t)}`).join("<br>")}</p></div>` : ""}</section>`
        : `<div class="pool">${pool}</div>`}
      <div class="dock"><div class="in">
        ${og.checked ? `<button class="btn" data-a="next">${og.r === og.rounds.length - 1 ? "Sonucu gör" : "Sonraki tur"}</button>`
          : `<button class="btn ghost" data-a="clear" ${og.placed.length ? "" : "disabled"}>Temizle</button><button class="btn" data-a="check" ${og.placed.length === 5 ? "" : "disabled"}>Kontrol et</button>`}
      </div></div>`, false, still);
    app.querySelector('[data-a="x"]').onclick = () => history.back();
    app.querySelectorAll("[data-p]").forEach(b => b.onclick = () => { og.placed.push(+b.dataset.p); vib(6); orderView(); });
    app.querySelectorAll("[data-s]").forEach(b => b.onclick = () => { og.placed.splice(+b.dataset.s, 1); orderView(); });
    const ck = app.querySelector('[data-a="check"]'); if (ck) ck.onclick = () => {
      og.checked = true; const n = og.placed.map(i => set[i]).filter((e, k) => correct[k] === e).length;
      og.score += n; og.mx += 5; vib(n === 5 ? 12 : [15, 30, 15]); orderView();
    };
    const cl = app.querySelector('[data-a="clear"]'); if (cl) cl.onclick = () => { og.placed = []; orderView(); };
    const nx = app.querySelector('[data-a="next"]'); if (nx) nx.onclick = () => { og.r++; og.placed = []; og.checked = false; orderView(); };
  }

  function gameDone(title, big, sub, again) {
    cur = "gamedone";
    show(`
      <div class="bar"><button class="icon-btn" data-a="x" aria-label="Kapat">${ICON.close}</button><div class="grow"></div></div>
      <section class="res-head"><div class="k mono mute" style="font-size:12px;text-transform:uppercase;letter-spacing:.06em">${esc(title)}</div>
        <div class="num mono" style="margin-top:14px">${esc(big)}</div><p>${esc(sub)}</p></section>
      <div class="dock"><div class="in"><button class="btn ghost" data-a="x">Ana sayfa</button><button class="btn" data-a="again">Yeniden oyna</button></div></div>`);
    app.querySelectorAll('[data-a="x"]').forEach(b => b.onclick = () => history.back());
    app.querySelector('[data-a="again"]').onclick = again;
  }

  // ---------- Eşleştirme ----------
  const PAIRS = window.PAIRS || [];
  let mg = null;
  function matchMenu() {
    const items = [{ t: "Karışık", s: "Bütün setlerden", id: null }].concat(PAIRS.map(p => ({ t: p.title, s: p.pairs.length + " eşleşme", id: p.id })));
    pickSheet("Ne eşleştirelim?", items, it => matchStart(it.id));
  }
  function matchRound(set) {
    const used = new Set(), out = [];
    for (const pr of shuffle(set.pairs)) { if (used.has(pr[1])) continue; used.add(pr[1]); out.push(pr); if (out.length === 5) break; }
    return { set, pairs: out };
  }
  function matchStart(id) {
    const sets = id ? PAIRS.filter(p => p.id === id) : PAIRS;
    mg = { id, rounds: Array.from({ length: 6 }, () => matchRound(sets[Math.random() * sets.length | 0])), r: 0, t0: Date.now(), miss: 0, sel: null, done: new Set(), L: null, R: null };
    goScreen("match"); matchView();
  }
  function matchView() {
    const still = cur === "match";
    cur = "match";
    if (mg.r >= mg.rounds.length) {
      const sec = Math.round((Date.now() - mg.t0) / 1000);
      return gameDone("Eşleştirme", `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}`, `${mg.rounds.length * 5} eşleşme, ${mg.miss} hata`, () => matchStart(mg.id));
    }
    const rd = mg.rounds[mg.r];
    if (!mg.L) { mg.L = shuffle(rd.pairs.map((p, i) => i)); mg.R = shuffle(rd.pairs.map((p, i) => i)); }
    const cell = (side, i) => {
      const on = mg.done.has(i), sel = mg.sel && mg.sel.side === side && mg.sel.i === i;
      return `<button class="mt${on ? " done" : ""}${sel ? " sel" : ""}" data-side="${side}" data-i="${i}" ${on ? "disabled" : ""}>${esc(rd.pairs[i][side === "l" ? 0 : 1])}</button>`;
    };
    show(`
      <div class="qbar"><div class="bar"><button class="icon-btn" data-a="x" aria-label="Kapat">${ICON.close}</button>
        <div class="grow mono qcount">${mg.r + 1} <span class="mute">/ ${mg.rounds.length}</span></div><span class="mono mute" style="width:40px;text-align:right" id="mtime"></span></div>
        <div class="prog"><i style="width:${((mg.r * 5 + mg.done.size) / (mg.rounds.length * 5) * 100).toFixed(1)}%"></i></div></div>
      <div class="qmeta"><span>Eşleştirme</span><span>·</span><span>${esc(rd.set.title)}</span>${mg.miss ? `<span>·</span><span>${mg.miss} hata</span>` : ""}</div>
      <div class="mgrid"><div class="mcol"><h4>${esc(rd.set.l)}</h4>${mg.L.map(i => cell("l", i)).join("")}</div>
        <div class="mcol"><h4>${esc(rd.set.r)}</h4>${mg.R.map(i => cell("r", i)).join("")}</div></div>`, false, still);
    const tm = document.getElementById("mtime");
    const upd = () => { const s = Math.round((Date.now() - mg.t0) / 1000); tm.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; };
    upd(); tick = setInterval(upd, 1000);
    app.querySelector('[data-a="x"]').onclick = () => history.back();
    app.querySelectorAll(".mt:not([disabled])").forEach(b => b.onclick = () => {
      const side = b.dataset.side, i = +b.dataset.i;
      if (!mg.sel || mg.sel.side === side) { mg.sel = { side, i }; return matchView(); }
      if (mg.sel.i === i) {
        mg.done.add(i); mg.sel = null; vib(8);
        if (mg.done.size === rd.pairs.length) { setTimeout(() => { mg.r++; mg.done = new Set(); mg.L = mg.R = null; matchView(); }, 450); }
        return matchView();
      }
      mg.miss++; vib([15, 30, 15]);
      const other = app.querySelector(`.mt[data-side="${mg.sel.side}"][data-i="${mg.sel.i}"]`);
      [b, other].forEach(x => x && x.classList.add("shake", "miss"));
      mg.sel = null;
      setTimeout(() => { if (cur === "match") matchView(); }, 380);
    });
  }

  // ---------- Konu özetleri ----------
  const SUMS = (window.SUM || []).concat([
    { id: "kro", title: "Kronolojiler", note: "Dönemlere göre önemli olaylar ve tarihleri.", cols: ["Tarih", "Dönem"],
      rows: EV.slice().sort((a, b) => a.y - b.y).map(e => [e.t, e.d, EVG[e.g] || ""]) },
    { id: "sav", title: "Savaşlar ve antlaşmalar", note: "Taraflar, tarihler ve sonuçlar.", cols: ["Kim / ne", "Ayrıntı"],
      rows: K.filter(c => c.d === "sav" && c.id[0] === "f").map(c => [c.f, c.b, c.x]) },
    { id: "snt", title: "Sanat ve mimari terimleri", note: "Yunan, Roma, Bizans, Selçuklu ve Osmanlı terimleri.", cols: ["Anlamı", "Not"],
      rows: K.filter(c => c.d === "snt" && c.id[0] === "f").map(c => [c.f, c.b, c.x]) },
    { id: "ese", title: "Kaçırılan ve iade edilen eserler", note: "Nerede, ne zaman geri geldi.", cols: ["Nerede / ne zaman", "Not"],
      rows: K.filter(c => c.d === "ese" && c.id[0] === "f").map(c => [c.f, c.b, c.x]) }
  ]);
  function sumList(back) {
    if (!back) goScreen("sum"); cur = "sum";
    show(`
      <div class="bar"><button class="icon-btn" data-a="x" aria-label="Geri">${ICON.left}</button><div class="grow brand" style="text-align:center">Konu özetleri</div><span style="width:40px"></span></div>
      <section class="sec" style="margin-top:12px">${SUMS.map((s, i) => `<button class="row" data-i="${i}"><div class="t"><b>${esc(s.title)}</b><small>${esc(s.note)}</small></div><span class="n">${s.rows.length}</span>${ICON.arr}</button>`).join("")}</section>`, back);
    app.querySelector('[data-a="x"]').onclick = () => history.back();
    app.querySelectorAll("[data-i]").forEach(b => b.onclick = () => { history.pushState({ s: "sumsec", i: +b.dataset.i }, ""); sumSection(+b.dataset.i); });
  }
  function sumSection(i, q0) {
    cur = "sumsec";
    const s = SUMS[i], q = q0 || "";
    const norm = x => String(x).toLocaleLowerCase("tr");
    const rows = s.rows.filter(r => !q || norm(r.join(" ")).includes(norm(q)));
    show(`
      <div class="bar"><button class="icon-btn" data-a="x" aria-label="Geri">${ICON.left}</button><div class="grow brand" style="text-align:center">${esc(s.title)}</div><span style="width:40px"></span></div>
      <p class="mute" style="font-size:14px;margin:6px 0 12px">${esc(s.note)}</p>
      <label class="search"><span class="sr">Ara</span><input type="search" id="sq" placeholder="Bu bölümde ara" value="${esc(q)}" autocomplete="off"></label>
      <div class="sumrows">${rows.map(r => `<article class="sumrow"><h3>${esc(r[0])}</h3><dl>${s.cols.map((c, k) => r[k + 1] ? `<dt>${esc(c)}</dt><dd>${esc(r[k + 1])}</dd>` : "").join("")}</dl></article>`).join("") || `<p class="empty">Eşleşen satır yok.</p>`}</div>`, true, q0 !== undefined);
    app.querySelector('[data-a="x"]').onclick = () => history.back();
    const inp = document.getElementById("sq");
    let t = null;
    inp.oninput = () => { clearTimeout(t); t = setTimeout(() => { const v = inp.value, pos = inp.selectionStart; sumSection(i, v); const n = document.getElementById("sq"); n.focus(); n.setSelectionRange(pos, pos); }, 180); };
  }

  // ---------- Sesli dinleme ----------
  const SAY = t => (window.MKSSpeech ? window.MKSSpeech.prepare(t) : t);
  const SAMPLE = "II. Mehmet 1453'te İstanbul'u fethetti. MÖ 7. yy'da Lidyalılar ilk parayı bastı.";
  const TTS = {
    native: () => window.MKSNative && typeof window.MKSNative.speak === "function",
    rich: () => window.MKSNative && typeof window.MKSNative.ttsInfo === "function",
    ok() {
      if (this.native()) { try { return window.MKSNative.ttsAvailable(); } catch (e) { return false; } }
      return "speechSynthesis" in window;
    },
    webVoices() {
      if (!("speechSynthesis" in window)) return Promise.resolve([]);
      const get = () => speechSynthesis.getVoices().filter(v => /^tr/i.test(v.lang));
      if (speechSynthesis.getVoices().length) return Promise.resolve(get());
      return new Promise(res => { const t = setTimeout(() => res(get()), 1200); speechSynthesis.onvoiceschanged = () => { clearTimeout(t); res(get()); }; });
    },
    // Tarayıcıda en doğal sesi öne al: Edge'in "Natural/Online" sesleri, Google ve Apple'ın gelişmiş sesleri
    webRank: v => (/natural|neural|online/i.test(v.name) ? 0 : /google|premium|enhanced|yelda|emel|ahmet/i.test(v.name) ? 1 : v.localService === false ? 2 : 3),
    // Ayar ekranı için: { engine, engines, google, voices:[{id,label,sub,missing}] }
    async info() {
      if (this.rich()) {
        let o = {}; try { o = JSON.parse(window.MKSNative.ttsInfo()); } catch (e) {}
        const vs = (o.voices || []).sort((a, b) => (a.missing - b.missing) || (b.q - a.q) || (a.net - b.net) || a.name.localeCompare(b.name));
        let n = 0;
        return { native: true, ready: o.ready, engine: o.engine, engines: o.engines || [], google: o.google, voices: vs.map(v => ({ id: v.name, label: "Ses " + (++n), sub: [v.q >= 500 ? "çok yüksek kalite" : v.q >= 400 ? "yüksek kalite" : "normal kalite", v.net ? "internetle" : "cihazda", v.missing ? "indirilmemiş" : ""].filter(Boolean).join(" · "), missing: v.missing, code: v.name })) };
      }
      if (this.native()) return { native: true, ready: this.ok(), engines: [], voices: [], old: true };
      const vs = (await this.webVoices()).sort((a, b) => this.webRank(a) - this.webRank(b));
      return { native: false, ready: vs.length > 0, voices: vs.map(v => ({ id: v.voiceURI || v.name, label: v.name.replace(/^Microsoft |^Google /, "").replace(/ - Turkish.*| \(Turkey\)|Turkish|Türkçe/gi, "").trim() || v.name, sub: [this.webRank(v) < 2 ? "doğal ses" : "", v.localService === false ? "internetle" : "cihazda"].filter(Boolean).join(" · ") })) };
    },
    speak(text, rate, opt) {
      opt = opt || {};
      const voice = opt.voice != null ? opt.voice : (S.set.voice || ""), pitch = opt.pitch || S.set.pitch || 1;
      text = SAY(text);
      return new Promise(res => {
        const id = "u" + Date.now() + Math.random().toString(36).slice(2, 6);
        if (this.native()) {
          window.__ttsWait = window.__ttsWait || {};
          window.__ttsWait[id] = res;
          window.__ttsDone = window.__ttsDone || (k => { const f = window.__ttsWait[k]; if (f) { delete window.__ttsWait[k]; f(); } });
          if (typeof window.MKSNative.speak2 === "function") window.MKSNative.speak2(id, text, rate, pitch, voice);
          else window.MKSNative.speak(id, text, rate);
          return;
        }
        const u = new SpeechSynthesisUtterance(text);
        u.lang = "tr-TR"; u.rate = rate; u.pitch = pitch;
        const all = speechSynthesis.getVoices().filter(v => /^tr/i.test(v.lang));
        const v = all.find(v => (v.voiceURI || v.name) === voice) || all.sort((a, b) => this.webRank(a) - this.webRank(b))[0];
        if (v) u.voice = v;
        u.onend = u.onerror = () => res();
        speechSynthesis.cancel(); speechSynthesis.speak(u);
      });
    },
    stop() {
      if (this.native()) { try { window.MKSNative.stop(); } catch (e) {} const w = window.__ttsWait || {}; Object.keys(w).forEach(k => { const f = w[k]; delete w[k]; f(); }); }
      else if ("speechSynthesis" in window) speechSynthesis.cancel();
    },
    awake(on) {
      try { if (this.native() && window.MKSNative.keepAwake) window.MKSNative.keepAwake(on); } catch (e) {}
      try { if (on && navigator.wakeLock) navigator.wakeLock.request("screen").then(l => { TTS.lock = l; }).catch(() => {}); else if (TTS.lock) { TTS.lock.release(); TTS.lock = null; } } catch (e) {}
    }
  };
  const sleep = ms => new Promise(r => setTimeout(r, ms));

  async function voiceSheet() {
    if (lp && lp.playing) listenPause();
    const el = sheet(`<h3>Okuyan ses</h3><p class="mute">Sesler yükleniyor…</p>`, true);
    el.classList.add("tall");
    let inf = await TTS.info();
    if (!sheetState || sheetState.el !== el) return;
    const draw = () => {
      const isGoogle = inf.engine === "com.google.android.tts";
      const engRows = inf.native && inf.engines.length ? `<div class="field"><label>Ses motoru</label><div class="picklist vlist">${inf.engines.map(e => `
          <button class="row" data-eng="${esc(e.name)}" aria-pressed="${e.name === inf.engine}"><div class="t"><b>${esc(e.label)}</b><small>${e.name === "com.google.android.tts" ? "Önerilen. Türkçe sinir ağı sesleri" : esc(e.name)}</small></div><span class="tick">${e.name === inf.engine ? "Seçili" : ""}</span></button>`).join("")}
          ${!inf.google ? `<button class="row" data-a="gtts"><div class="t"><b>Google ses motorunu yükle</b><small>Play Store'da "Speech Services by Google". Türkçe için en doğal sesler bunda.</small></div>${ICON.arr}</button>` : ""}</div></div>` : "";
      const vRows = inf.voices.length ? inf.voices.map(v => `
          <div class="vrow${(S.set.voice || "") === v.id ? " on" : ""}"><button class="t" data-v="${esc(v.id)}"><b>${esc(v.label)}</b><small>${esc(v.sub)}</small></button><button class="btn ghost small" data-p="${esc(v.id)}">Dinle</button></div>`).join("")
        : `<p class="mute">${inf.old ? "Ses listesi için uygulamanın yeni sürümünü kur." : inf.native ? "Bu motorda Türkçe ses bulunamadı. Aşağıdan ses verisini indir ya da Google motorunu seç." : "Bu tarayıcıda Türkçe ses bulunamadı. Microsoft Edge ya da Chrome'da daha doğal sesler var."}</p>`;
      el.innerHTML = `<h3>Okuyan ses</h3>
        <div class="vscroll">
        ${engRows}
        <div class="field"><label>Türkçe sesler</label>
          <div class="vrow${!S.set.voice ? " on" : ""}"><button class="t" data-v=""><b>Otomatik</b><small>${inf.native ? "Motorun varsayılan Türkçe sesi" : "En doğal görünen ses seçilir"}</small></button><button class="btn ghost small" data-p="">Dinle</button></div>
          ${vRows}</div>
        <div class="field"><label>Ses tonu</label><div class="seg" data-k="pitch"><button data-v="0.85">Kalın</button><button data-v="1">Normal</button><button data-v="1.15">İnce</button></div></div>
        ${inf.native && !inf.old ? `<div class="acts wrap"><button class="btn ghost" data-a="dl">Ses verisi indir</button><button class="btn ghost" data-a="os">Telefon ayarları</button></div>` : ""}
        <p class="foot">Kısaltmalar, Roma rakamları, yıllar ve yabancı adlar okunmadan önce düzeltilir: "II. Mehmet" İkinci Mehmet, "MÖ 7. yy" milattan önce yedinci yüzyıl diye okunur.${inf.native && !isGoogle && inf.google ? " Daha doğal bir ses için yukarıdan Google motorunu seç." : ""}</p>
        </div>
        <div class="acts"><button class="btn" data-a="ok">Tamam</button></div>`;
      el.querySelectorAll("[data-eng]").forEach(b => b.onclick = async () => {
        if (b.dataset.eng === inf.engine) return;
        S.set.voice = ""; save();
        window.MKSNative.setEngine(b.dataset.eng);
        el.querySelector(".vscroll").style.opacity = ".4";
        for (let w = 0; w < 40; w++) { await sleep(150); if (TTS.ok()) break; }
        inf = await TTS.info(); inf.engine = b.dataset.eng; draw();
      });
      el.querySelectorAll("[data-v]").forEach(b => b.onclick = () => { S.set.voice = b.dataset.v; save(); draw(); });
      el.querySelectorAll("[data-p]").forEach(b => b.onclick = () => {
        const v = inf.voices.find(x => x.id === b.dataset.p);
        if (v && v.missing) toast("Bu ses ilk kullanımda indirilir, biraz bekle");
        TTS.stop(); TTS.speak(SAMPLE, (lp && lp.rate) || S.set.rate || 1, { voice: b.dataset.p });
      });
      el.querySelectorAll('.seg[data-k="pitch"] button').forEach(b => { b.setAttribute("aria-pressed", String(S.set.pitch || 1) === b.dataset.v); b.onclick = () => { S.set.pitch = +b.dataset.v; save(); draw(); TTS.stop(); TTS.speak(SAMPLE, S.set.rate || 1); }; });
      const g = el.querySelector('[data-a="gtts"]'); if (g) g.onclick = () => window.MKSNative.getGoogleTts();
      const d = el.querySelector('[data-a="dl"]'); if (d) d.onclick = () => window.MKSNative.installVoices();
      const o = el.querySelector('[data-a="os"]'); if (o) o.onclick = () => window.MKSNative.openTtsSettings();
      el.querySelector('[data-a="ok"]').onclick = () => { TTS.stop(); dismissSheet(); };
    };
    draw();
  }
  let lp = null; // { title, ids, i, playing, rate, run }
  function listenMenu() {
    const items = [{ t: "Bugünün kartları", s: "Tekrarı gelenler ve yeni kartlar", d: null }].concat(Object.keys(DECKS).map(k => ({ t: DECKS[k], s: K.filter(c => c.d === k).length + " kart", d: k })));
    pickSheet("Hangi desteyi dinleyelim?", items, it => listenStart(it.t, it.d));
  }
  function listenStart(title, d) {
    const list = d ? K.filter(c => c.d === d) : K;
    const plan = kPlan(list, 60); const rest = shuffle(list.filter(c => !plan.includes(c)));
    const ids = plan.concat(rest).slice(0, 60).map(c => c.id);
    lp = { title, ids, i: 0, playing: false, rate: S.set.rate || 1, run: 0 };
    goScreen("listen");
    onLeave = () => { if (lp) { lp.playing = false; lp.run++; } TTS.stop(); TTS.awake(false); };
    listenView();
    setTimeout(() => listenPlay(), 300);
  }
  function listenView() {
    const still = cur === "listen";
    cur = "listen";
    const c = KBY.get(lp.ids[lp.i]);
    show(`
      <div class="qbar"><div class="bar"><button class="icon-btn" data-a="x" aria-label="Kapat">${ICON.close}</button>
        <div class="grow mono qcount">${lp.i + 1} <span class="mute">/ ${lp.ids.length}</span></div><button class="btn ghost small" data-a="voice">Ses</button></div>
        <div class="prog"><i style="width:${(lp.i / lp.ids.length * 100).toFixed(1)}%"></i></div></div>
      <div class="qmeta"><span>Sesli dinle</span><span>·</span><span>${esc(lp.title)}</span></div>
      <div class="lcard"><p class="lf" id="lf">${esc(c.f)}</p><div class="lb" id="lb"><p class="fb-ans">${esc(c.b)}</p>${c.x ? `<p class="fb-x">${esc(c.x)}</p>` : ""}</div></div>
      <div class="field"><label>Hız</label><div class="seg" data-k="rate"><button data-v="0.8">Yavaş</button><button data-v="1">Normal</button><button data-v="1.25">Hızlı</button></div></div>
      <p class="foot">Önce kartın ön yüzü okunur, kısa bir duraklamadan sonra cevap. Bu sırada kendi cevabını içinden söyle. Dinlerken ekran açık kalır.</p>
      <div class="dock"><div class="in lctl">
        <button class="btn ghost" data-a="prev" aria-label="Önceki" ${lp.i ? "" : "disabled"}>${ICON.left}</button>
        <button class="btn" data-a="play">${lp.playing ? "Duraklat" : "Oynat"}</button>
        <button class="btn ghost" data-a="nextc" aria-label="Sonraki"><svg class="ic" viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg></button>
      </div></div>`, false, still);
    app.querySelectorAll('.seg button').forEach(b => { b.setAttribute("aria-pressed", String(lp.rate) === b.dataset.v); b.onclick = () => { lp.rate = +b.dataset.v; S.set.rate = lp.rate; save(); app.querySelectorAll('.seg button').forEach(x => x.setAttribute("aria-pressed", x === b)); }; });
    app.querySelector('[data-a="x"]').onclick = () => history.back();
    app.querySelector('[data-a="play"]').onclick = () => lp.playing ? listenPause() : listenPlay();
    app.querySelector('[data-a="voice"]').onclick = () => voiceSheet();
    app.querySelector('[data-a="prev"]').onclick = () => listenJump(lp.i - 1);
    app.querySelector('[data-a="nextc"]').onclick = () => listenJump(lp.i + 1);
  }
  function listenPause() { lp.playing = false; lp.run++; TTS.stop(); TTS.awake(false); listenView(); }
  function listenJump(i) {
    if (i < 0 || i >= lp.ids.length) return;
    const was = lp.playing; lp.run++; TTS.stop(); lp.i = i; lp.playing = false; listenView(); if (was) listenPlay();
  }
  async function listenPlay() {
    if (!lp || cur !== "listen") return;
    for (let w = 0; w < 15 && !TTS.ok(); w++) await sleep(100);
    if (!TTS.ok()) { toast("Bu cihazda sesli okuma bulunamadı"); return; }
    lp.playing = true; const run = ++lp.run; TTS.awake(true); listenView();
    while (lp && lp.run === run && lp.i < lp.ids.length) {
      const c = KBY.get(lp.ids[lp.i]);
      const lb = document.getElementById("lb"); if (lb) lb.classList.remove("show");
      await TTS.speak(c.f, lp.rate); if (lp.run !== run) return;
      await sleep(2600 / lp.rate); if (lp.run !== run) return;
      const lb2 = document.getElementById("lb"); if (lb2) lb2.classList.add("show");
      await TTS.speak(c.b + (c.x ? ". " + c.x : ""), lp.rate); if (lp.run !== run) return;
      await sleep(1400); if (lp.run !== run) return;
      if (lp.i < lp.ids.length - 1) { lp.i++; listenView(); } else { lp.playing = false; TTS.awake(false); listenView(); toast("Deste bitti"); return; }
    }
  }

  // ---------- Harita ----------
  const TRMAP = window.TRMAP || { w: 900, h: 400, p: [] };
  const PLACES = (window.PLACES || []).map(r => ({ n: r[0].replace(/ \(UNESCO\)$/, ""), il: r[1], t: r[2], x: r[3], dup: / \(UNESCO\)$/.test(r[0]) }));
  const PTYPE = { antik: "Antik kentler ve yerleşimler", unesco: "UNESCO", muze: "Müzeler", yapi: "Yapılar" };
  let mp = null;
  function mapMenu() {
    const items = [{ t: "Nerede? Karışık", s: "Yeri haritada bul, 10 tur", m: "quiz", ty: null }]
      .concat(Object.keys(PTYPE).map(k => ({ t: "Nerede? " + PTYPE[k], s: PLACES.filter(p => p.t === k).length + " yer", m: "quiz", ty: k })))
      .concat([{ t: "Haritayı gez", s: "Bir ile dokun, oradakileri gör", m: "explore" }]);
    pickSheet("Harita", items, it => mapStart(it.m, it.ty));
  }
  function mapStart(mode, ty) {
    const pool = shuffle(ty ? PLACES.filter(p => p.t === ty) : PLACES.filter(p => !p.dup));
    mp = { mode, ty, rounds: pool.slice(0, 10), r: 0, score: 0, pick: null, zoom: S.set.zoom || 2, sel: null };
    goScreen("map"); mapView();
  }
  function mapSvg() {
    const cls = name => {
      if (mp.mode === "explore") return name === mp.sel ? "pv on" : PLACES.some(p => p.il === name) ? "pv has" : "pv";
      if (mp.pick == null) return "pv";
      const target = mp.rounds[mp.r].il;
      if (name === target) return "pv on";
      if (name === mp.pick) return "pv bad";
      return "pv";
    };
    return `<svg class="trmap" viewBox="0 0 ${TRMAP.w} ${TRMAP.h}" style="width:${mp.zoom * 100}%" role="img" aria-label="Türkiye il haritası">
      ${TRMAP.p.map(p => `<path class="${cls(p[0])}" data-il="${esc(p[0])}" d="${p[1]}"><title>${esc(p[0])}</title></path>`).join("")}
      ${mp.zoom >= 2 ? TRMAP.p.map(p => `<text x="${p[2]}" y="${p[3]}" class="pl${(mp.pick && (p[0] === mp.rounds[mp.r].il || p[0] === mp.pick)) || p[0] === mp.sel ? " show" : ""}">${esc(p[0])}</text>`).join("") : ""}
    </svg>`;
  }
  function mapView() {
    const still = cur === "map"; cur = "map";
    const wrap0 = app.querySelector(".mapwrap"); const sx = wrap0 ? wrap0.scrollLeft : null, sy = wrap0 ? wrap0.scrollTop : null;
    if (mp.mode === "quiz" && mp.r >= mp.rounds.length) return gameDone("Harita", `${mp.score} / ${mp.rounds.length}`, "yeri doğru buldun", () => mapStart("quiz", mp.ty));
    const P0 = mp.mode === "quiz" ? mp.rounds[mp.r] : null;
    let panel = "";
    if (mp.mode === "quiz") {
      panel = mp.pick == null
        ? `<h1 class="qtext" style="margin:10px 0 4px">${esc(P0.n)} hangi ilde?</h1><p class="mute" style="font-size:14px">Haritada ile dokun. Küçük iller için yakınlaştır.</p>`
        : `<h1 class="qtext" style="margin:10px 0 4px">${esc(P0.n)}</h1><section class="fb" style="margin-top:8px"><div class="verdict">${mp.pick === P0.il ? "Doğru." : "Yanlış."} <small>${esc(P0.il)}${mp.pick !== P0.il ? " · sen " + esc(mp.pick) + " dedin" : ""}</small></div><div class="why"><p>${esc(P0.x)}</p></div></section>`;
    } else {
      const here = PLACES.filter(p => p.il === mp.sel);
      panel = mp.sel ? `<h1 class="qtext" style="margin:10px 0 6px">${esc(mp.sel)}</h1>${here.length ? Object.keys(PTYPE).map(k => {
        const l = here.filter(p => p.t === k); return l.length ? `<div class="ilgrp"><h4>${PTYPE[k]}</h4>${l.map(p => `<p><b>${esc(p.n)}</b> <span class="mute">${esc(p.x)}</span></p>`).join("")}</div>` : "";
      }).join("") : `<p class="mute">Bu il için listede kayıt yok.</p>`}` : `<p class="mute" style="margin-top:10px">Bir ile dokun. Çizgili iller listede yeri olan illerdir.</p>`;
    }
    show(`
      <div class="qbar"><div class="bar"><button class="icon-btn" data-a="x" aria-label="Kapat">${ICON.close}</button>
        <div class="grow mono qcount">${mp.mode === "quiz" ? `${mp.r + 1} <span class="mute">/ ${mp.rounds.length}</span>` : "Haritayı gez"}</div><span class="mono" style="width:40px;text-align:right">${mp.mode === "quiz" ? mp.score : ""}</span></div></div>
      <div class="mapbox"><div class="mapwrap">${mapSvg()}</div>
        <div class="zoom"><button class="icon-btn" data-z="-1" aria-label="Uzaklaştır"><svg viewBox="0 0 24 24"><path d="M6 12h12"/></svg></button><button class="icon-btn" data-z="1" aria-label="Yakınlaştır"><svg viewBox="0 0 24 24"><path d="M6 12h12M12 6v12"/></svg></button></div></div>
      ${panel}
      ${mp.mode === "quiz" ? `<div class="dock"><div class="in"><button class="btn" data-a="next" ${mp.pick == null ? "disabled" : ""}>${mp.r === mp.rounds.length - 1 ? "Sonucu gör" : "Sonraki yer"}</button></div></div>` : ""}`, false, still);
    const wrap = app.querySelector(".mapwrap");
    if (sx != null) { wrap.scrollLeft = sx; wrap.scrollTop = sy; }
    else wrap.scrollLeft = (wrap.scrollWidth - wrap.clientWidth) * 0.35;
    if (mp.pick != null && mp.pick !== P0.il) {
      const el = wrap.querySelector(`path[data-il="${CSS.escape(P0.il)}"]`);
      if (el) { const b = el.getBBox(), k = wrap.scrollWidth / TRMAP.w; wrap.scrollTo({ left: b.x * k - wrap.clientWidth / 2, top: b.y * k - wrap.clientHeight / 2, behavior: "smooth" }); }
    }
    app.querySelector('[data-a="x"]').onclick = () => history.back();
    app.querySelectorAll("[data-z]").forEach(b => b.onclick = () => {
      const z = Math.max(1, Math.min(4, mp.zoom + +b.dataset.z)); if (z === mp.zoom) return;
      const cx = (wrap.scrollLeft + wrap.clientWidth / 2) / wrap.scrollWidth, cy = (wrap.scrollTop + wrap.clientHeight / 2) / wrap.scrollHeight;
      mp.zoom = z; S.set.zoom = z; save(); mapView();
      const w2 = app.querySelector(".mapwrap"); w2.scrollLeft = cx * w2.scrollWidth - w2.clientWidth / 2; w2.scrollTop = cy * w2.scrollHeight - w2.clientHeight / 2;
    });
    wrap.querySelectorAll("path").forEach(pth => pth.onclick = () => {
      const il = pth.dataset.il;
      if (mp.mode === "explore") { mp.sel = il; vib(6); return mapView(); }
      if (mp.pick != null) return;
      mp.pick = il; if (il === P0.il) { mp.score++; vib(10); } else vib([15, 30, 15]);
      mapView();
    });
    const nx = app.querySelector('[data-a="next"]'); if (nx) nx.onclick = () => { mp.r++; mp.pick = null; mapView(); };
  }

  // ---------- Karıştırdıkların ----------
  const CONF = window.CONF || [];
  const normT = x => String(x).toLocaleLowerCase("tr").replace(/[^a-zçğıöşü0-9 ]/g, " ").replace(/\s+/g, " ").trim();
  function myMixes() {
    const m = new Map();
    for (const [id, ch, t] of S.mix) {
      const q = BY.get(id); if (!q || ch == null || !q.o[ch]) continue;
      const a = q.o[q.a], b = q.o[ch], key = id + "|" + ch;
      const e = m.get(key) || { q, a, b, ch, n: 0, t: 0 }; e.n++; e.t = Math.max(e.t, t); m.set(key, e);
    }
    return [...m.values()].sort((x, y) => y.n - x.n || y.t - x.t);
  }
  function confQuestions(a, b) {
    const words = [a, b].map(x => normT(x).split(" ").filter(w => w.length >= 4).slice(0, 2).join(" ")).filter(Boolean);
    return Q.filter(q => { const t = normT(q.q + " " + q.o.join(" ")); return words.some(w => t.includes(w)); });
  }
  function confView(back) {
    if (!back) goScreen("conf"); cur = "conf";
    const mine = myMixes().slice(0, 25);
    show(`
      <div class="bar"><button class="icon-btn" data-a="x" aria-label="Geri">${ICON.left}</button><div class="grow brand" style="text-align:center">Karıştırdıkların</div><span style="width:40px"></span></div>
      <section class="sec" style="margin-top:12px"><h2><span>Senin karıştırdıkların</span><span>${mine.length}</span></h2>
        ${mine.length ? mine.map((e, k) => `<div class="rev bad cf"><button data-m="${k}"><span class="s mono">${e.n}×</span><span class="q"><b>${esc(e.b)}</b> <span class="mute">yerine</span> <b>${esc(e.a)}</b></span></button>
          <div class="body"><p class="mute">${esc(e.q.q)}</p>${e.q.n[e.ch] ? `<p style="margin-top:8px"><b>${esc(e.b)} neden değil:</b> ${esc(e.q.n[e.ch])}</p>` : ""}<p style="margin-top:8px">${esc(e.q.e)}</p></div></div>`).join("")
          : `<p class="empty">Henüz yok. Soru çözdükçe, hangi yanlış şıkkı seçtiğin buraya birikir ve en çok karıştırdıkların üstte görünür.</p>`}
        ${mine.length ? `<button class="row" data-a="redo"><div class="t"><b>Bu soruları yeniden çöz</b><small>Karıştırdığın soruların hepsi</small></div>${ICON.arr}</button>` : ""}
      </section>
      <section class="sec"><h2><span>Sık karıştırılanlar</span><span>${CONF.length}</span></h2>
        ${CONF.map((c, k) => `<div class="rev cf"><button data-c="${k}"><span class="s">≠</span><span class="q"><b>${esc(c[0])}</b> <span class="mute">/</span> <b>${esc(c[1])}</b></span></button>
          <div class="body"><p>${esc(c[2])}</p><p style="margin-top:10px"><button class="btn ghost smallall" data-cs="${k}">Bu ikiliyle ilgili soruları çöz</button></p></div></div>`).join("")}
      </section>`, back);
    app.querySelector('[data-a="x"]').onclick = () => history.back();
    app.querySelectorAll("[data-m],[data-c]").forEach(b => b.onclick = () => b.parentNode.classList.toggle("open"));
    const rd = app.querySelector('[data-a="redo"]'); if (rd) rd.onclick = () => start("Karıştırdıkların", shuffle([...new Set(mine.map(e => e.q))]).slice(0, S.set.n));
    app.querySelectorAll("[data-cs]").forEach(b => b.onclick = e => {
      e.stopPropagation(); const c = CONF[+b.dataset.cs]; const list = confQuestions(c[0], c[1]);
      if (!list.length) return toast("Bu ikiliyle ilgili soru bulunamadı");
      start(c[0] + " / " + c[1], prioritized(list, S.set.n));
    });
  }

  // ---------- Çıkmış sınavlar ----------
  function pastList(back) {
    if (!back) goScreen("past"); cur = "past";
    const groups = [...new Set(EXAMS.map(e => e.g))];
    const last = k => { const h = S.past[k]; return h && h.length ? h[h.length - 1] : null; };
    const row = e => {
      const n = ALL.filter(q => q.s === e.k).length, l = last(e.k);
      const info = l ? `Son: ${l[1]} / ${l[2]} doğru · ${new Date(l[0]).toLocaleDateString("tr-TR", { day: "numeric", month: "short" })}` : (e.sub || "Henüz çözülmedi");
      return `<button class="row" data-k="${e.k}"><div class="t"><b>${esc(e.name)}</b><small>${esc(info)}</small></div><span class="n">${n}</span>${ICON.arr}</button>`;
    };
    show(`
      <div class="bar"><button class="icon-btn" data-a="x" aria-label="Geri">${ICON.left}</button><div class="grow brand" style="text-align:center">Çıkmış sınavlar</div><span style="width:40px"></span></div>
      <p class="mute" style="font-size:14px;margin:6px 0 4px">MKS kitapçıkları resmi soru sırası ve cevap anahtarıyla. AÖF soruları yalnızca bu bölümde çıkar, diğer testlere karışmaz.</p>
      ${groups.map(g => `<section class="sec"><h2><span>${esc(g)}</span><span>${EXAMS.filter(e => e.g === g).length} sınav</span></h2>${EXAMS.filter(e => e.g === g).map(row).join("")}</section>`).join("")}`, back);
    app.querySelector('[data-a="x"]').onclick = () => history.back();
    app.querySelectorAll("[data-k]").forEach(b => b.onclick = () => pastSheet(b.dataset.k));
  }
  function pastSheet(k) {
    const e = EXN[k], list = examQs(k), real = REAL.has(k), title = (real ? "" : "AÖF ") + e.name;
    const hist = (S.past[k] || []).slice(-3).reverse(), wrongs = list.filter(isWrong);
    const el = sheet(`<h3>${esc(title)}</h3>
      <p>${list.length} soru, kitapçıktaki sırayla.${real ? " Gerçek sınavda baraj 70 puan." : ""}</p>
      ${hist.length ? `<p class="mute" style="font-size:13px;margin-top:6px">${hist.map(h => `${new Date(h[0]).toLocaleDateString("tr-TR", { day: "numeric", month: "short" })}: ${h[1]} / ${h[2]}`).join(" · ")}</p>` : ""}
      <div class="acts wrap">
        <button class="btn ghost" data-m="learn">Öğrenme modu</button>
        <button class="btn" data-m="exam">Sınav gibi çöz</button>
        ${wrongs.length ? `<button class="btn ghost" data-m="wrong">Yanlışlarım (${wrongs.length})</button>` : ""}
      </div>
      <p class="mute" style="font-size:13px;margin-top:10px">Öğrenme modunda her sorudan sonra cevap ve açıklama gelir. Sınav modunda ${real ? "120 dakika süre işler, " : ""}sonuçlar sonda görünür.</p>`);
    el.querySelectorAll("[data-m]").forEach(b => b.onclick = () => {
      const m = b.dataset.m; closeSheet();
      if (m === "learn") start(title, list, false, 0, k);
      else if (m === "exam") start(title, list, true, real ? 120 * MIN : 0, k);
      else start(title + " · yanlışlar", wrongs);
    });
  }

  // ---------- İstatistik ----------
  function statsView(back) {
    if (!back) goScreen("stats"); cur = "stats";
    const T = totals(), ks = kStat(K);
    const key = x => `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`;
    const days = []; const d = new Date(); d.setDate(d.getDate() - 29);
    for (let i = 0; i < 30; i++) { const k = key(d); const dl = S.dl[k]; days.push({ k, n: dl ? dl.n : (S.days[k] || 0), c: dl ? dl.c : null, wd: d.getDay() }); d.setDate(d.getDate() + 1); }
    const mx = Math.max(10, ...days.map(x => x.n)), total30 = days.reduce((a, b) => a + b.n, 0), active = days.filter(x => x.n).length;
    let best = 0, run = 0; Object.keys(S.days).sort().forEach((k, i, arr) => { const prev = arr[i - 1]; const dd = prev ? (new Date(k) - new Date(prev)) / DAY : 1; run = dd === 1 ? run + 1 : 1; best = Math.max(best, run); });
    const W = 340, H = 120, bw = W / 30;
    const bars = days.map((x, i) => {
      const h = x.n / mx * (H - 14), hc = x.c != null ? x.c / mx * (H - 14) : null;
      return `<rect x="${(i * bw + 1).toFixed(1)}" y="${(H - h).toFixed(1)}" width="${(bw - 2).toFixed(1)}" height="${h.toFixed(1)}" class="b0"><title>${x.k}: ${x.n} soru${x.c != null ? ", " + x.c + " doğru" : ""}</title></rect>${hc != null ? `<rect x="${(i * bw + 1).toFixed(1)}" y="${(H - hc).toFixed(1)}" width="${(bw - 2).toFixed(1)}" height="${hc.toFixed(1)}" class="b1"></rect>` : ""}`;
    }).join("");
    const tRows = Object.keys(TOPICS).map(k => ({ k, g: groupStat(Q.filter(q => q.t === k)) })).filter(r => r.g.seen).sort((a, b) => a.g.acc - b.g.acc);
    const worst = Q.filter(q => pr(q.id) && pr(q.id).s - pr(q.id).c > 0).sort((a, b) => (pr(b.id).s - pr(b.id).c) - (pr(a.id).s - pr(a.id).c) || pr(a.id).c / pr(a.id).s - pr(b.id).c / pr(b.id).s).slice(0, 20);
    const ex = S.exams.slice(-8).reverse();
    show(`
      <div class="bar"><button class="icon-btn" data-a="x" aria-label="Geri">${ICON.left}</button><div class="grow brand" style="text-align:center">İstatistikler</div><span style="width:40px"></span></div>
      <section class="hero" style="padding-top:12px">
        <div class="stats" style="margin-top:0;grid-template-columns:repeat(3,1fr);row-gap:16px">
          <div><b class="mono">${Object.values(S.p).reduce((a, r) => a + r.s, 0)}</b><small>toplam cevap</small></div>
          <div><b class="mono">${pct(T.acc)}</b><small>doğruluk</small></div>
          <div><b class="mono">${T.seen}</b><small>farklı soru</small></div>
          <div><b class="mono">${ks.learned}</b><small>öğrenilen kart</small></div>
          <div><b class="mono">${streak()}</b><small>gün seri</small></div>
          <div><b class="mono">${best}</b><small>en uzun seri</small></div>
        </div>
      </section>
      <section class="sec"><h2><span>Son 30 gün</span><span>${total30} soru · ${active} gün</span></h2>
        <svg class="chart" viewBox="0 0 ${W} ${H + 16}" role="img" aria-label="Son 30 günde çözülen soru sayısı">${bars}
          <line x1="0" y1="${H}" x2="${W}" y2="${H}" class="ax"></line>
          <text x="0" y="${H + 13}" class="tl">${days[0].k.slice(5).split("-").reverse().join(".")}</text><text x="${W}" y="${H + 13}" class="tl" text-anchor="end">bugün</text></svg>
        <p class="legend mute"><span><i class="sw"></i>çözülen</span><span><i class="sw ans"></i>doğru</span></p>
      </section>
      ${ex.length ? `<section class="sec"><h2><span>Sınav provaları</span><span>baraj 70</span></h2>
        ${ex.map(e => `<div class="topic" style="cursor:default"><b>${new Date(e[0]).toLocaleDateString("tr-TR", { day: "numeric", month: "long" })}${e[4] ? ` · ${e[4]} dk` : ""}</b><span class="n">${e[1]} puan ${e[1] >= 70 ? "✓" : ""}</span><span class="m"><em style="left:70%;width:1px;background:var(--ink)"></em><i data-w="${e[1]}"></i></span></div>`).join("")}</section>` : ""}
      <section class="sec"><h2><span>Derslere göre doğruluk</span><span>en zayıf üstte</span></h2>
        ${tRows.length ? tRows.map(r => `<div class="topic" style="cursor:default"><b>${esc(TOPICS[r.k])}</b><span class="n">${pct(r.g.acc)} · ${r.g.seen} soru</span><span class="m"><i data-w="${(r.g.acc * 100).toFixed(1)}"></i></span></div>`).join("") : `<p class="empty">Henüz soru çözmedin.</p>`}</section>
      <section class="sec"><h2><span>En çok yanlış yaptıkların</span><span>${worst.length}</span></h2>
        ${worst.length ? worst.map((q, k) => `<div class="rev bad"><button data-r="${k}"><span class="s mono">${pr(q.id).s - pr(q.id).c}</span><span class="q">${esc(q.q)}</span></button><div class="body"><p>Doğru cevap: <b>${esc(q.o[q.a])}</b></p><p style="margin-top:8px">${esc(q.e)}</p></div></div>`).join("")
          + `<button class="row" data-a="worst"><div class="t"><b>Bunları yeniden çöz</b></div>${ICON.arr}</button>` : `<p class="empty">Henüz yok.</p>`}</section>`, back);
    requestAnimationFrame(() => app.querySelectorAll("[data-w]").forEach(i => i.style.width = i.dataset.w + "%"));
    app.querySelector('[data-a="x"]').onclick = () => history.back();
    app.querySelectorAll("[data-r]").forEach(b => b.onclick = () => b.parentNode.classList.toggle("open"));
    const wb = app.querySelector('[data-a="worst"]'); if (wb) wb.onclick = () => start("En çok yanlış yaptıkların", shuffle(worst));
  }

  // ---------- Yedekleme ----------
  function backupSheet() {
    const el = sheet(`<h3>Yedekle ve geri yükle</h3><p>İlerlemen yalnızca bu cihazda tutulur. Yedek dosyasını indirip başka telefona ya da siteye yükleyebilirsin. Telefonu değiştirmeden ya da uygulamayı silmeden önce yedek al.</p>
      <div class="acts"><button class="btn ghost" data-a="imp">Yedeği yükle</button><button class="btn" data-a="exp">Yedeği indir</button></div>`);
    el.querySelector('[data-a="exp"]').onclick = () => { closeSheet(); backupExport(); };
    el.querySelector('[data-a="imp"]').onclick = () => backupImport();
  }
  function backupExport() {
    const data = JSON.stringify({ app: "mks-hazirlik", v: 2, at: new Date().toISOString(), data: S });
    const name = `mks-yedek-${today()}.json`;
    if (window.MKSNative && window.MKSNative.saveBackup) {
      let where = ""; try { where = window.MKSNative.saveBackup(name, data); } catch (e) { where = ""; }
      if (where) { toast("Kaydedildi: " + where); return; }
    }
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([data], { type: "application/json" })); a.download = name;
    document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
    toast("Yedek indirildi: " + name);
  }
  function backupImport() {
    const inp = document.createElement("input"); inp.type = "file"; inp.accept = ".json,application/json,text/plain";
    inp.onchange = () => {
      const f = inp.files && inp.files[0]; if (!f) return;
      const rd = new FileReader();
      rd.onload = () => {
        let obj; try { obj = JSON.parse(rd.result); } catch (e) { return toast("Bu dosya okunamadı"); }
        const D = obj && obj.app === "mks-hazirlik" ? obj.data : null;
        if (!D || typeof D !== "object" || typeof D.p !== "object") return toast("Bu bir MKS Hazırlık yedeği değil");
        const nq = Object.keys(D.p || {}).length, nk = Object.keys(D.k || {}).length;
        closeSheet();
        const el = sheet(`<h3>Yedek yüklensin mi?</h3><p>${new Date(obj.at).toLocaleString("tr-TR")} tarihli yedek: ${nq} soru ve ${nk} kart kaydı. Bu cihazdaki şimdiki ilerlemenin yerine geçer.</p>
          <div class="acts"><button class="btn ghost" data-a="no">Vazgeç</button><button class="btn" data-a="yes">Yükle</button></div>`);
        el.querySelector('[data-a="no"]').onclick = () => closeSheet();
        el.querySelector('[data-a="yes"]').onclick = () => {
          Object.keys(S).forEach(k => delete S[k]); Object.assign(S, D);
          S.p = S.p || {}; S.k = S.k || {}; S.flags = S.flags || []; S.days = S.days || {}; S.dl = S.dl || {}; S.mix = S.mix || []; S.exams = S.exams || []; S.past = S.past || {};
          S.set = Object.assign({ theme: "auto", n: 20 }, S.set || {});
          save(); applyTheme(); closeSheet(); if (history.state && history.state.s === "sheet") history.back(); home(); toast("Yedek yüklendi");
        };
      };
      rd.readAsText(f);
    };
    inp.click();
  }

  // ---------- Klavye ----------
  document.addEventListener("keydown", e => {
    if (sheetState) { if (e.key === "Escape") dismissSheet(); return; }
    if (cur === "cards") {
      if (e.key === " " || e.key === "Enter") { e.preventDefault(); const f = app.querySelector('[data-a="flip"]'); if (f) f.click(); }
      else if ("123".includes(e.key)) { const b = app.querySelector(`[data-g="${+e.key - 1}"]`); if (b) b.click(); }
      else if (e.key === "Escape") history.back();
      return;
    }
    if (cur !== "quiz") return;
    const k = e.key.toLowerCase(), m = "12345".indexOf(k) >= 0 ? +k - 1 : "abcde".indexOf(k);
    if (m >= 0) { const b = app.querySelectorAll(".opt")[m]; if (b && !b.disabled) b.click(); }
    else if (k === "enter" || k === "arrowright") { const b = app.querySelector('[data-a="next"]'); if (b && !b.disabled) b.click(); }
    else if (k === "arrowleft") { const b = app.querySelector('[data-a="prev"]'); if (b && !b.disabled) b.click(); }
    else if (k === "escape") history.back();
  });

  // ---------- Başlat ----------
  applyTheme();
  matchMedia("(prefers-color-scheme: dark)").addEventListener?.("change", applyTheme);
  history.replaceState({ s: "root" }, "");
  history.pushState({ s: "home" }, "");
  home();
  if ("serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("sw.js").catch(() => {});
})();
