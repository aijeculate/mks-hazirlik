/* MKS Hazırlık — uygulama */
(function () {
  "use strict";

  // ---------- Veri ----------
  const Q = window.QB.map(r => ({ id: r[0], t: r[1], s: r[2], f: r[3], q: r[4], o: r[5], a: r[6], n: r[7], e: r[8] }));
  const BY = new Map(Q.map(q => [q.id, q]));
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
  S.days = S.days || {};
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };

  function record(id, ok) {
    const r = S.p[id] || { s: 0, c: 0, b: 0, d: 0, l: 0 };
    r.s++; if (ok) { r.c++; r.b = Math.min(r.b + 1, INT.length - 1); } else r.b = 0;
    r.l = ok ? 1 : 0; r.d = Date.now() + INT[r.b];
    S.p[id] = r;
    const day = new Date().toISOString().slice(0, 10);
    S.days[day] = (S.days[day] || 0) + 1;
  }

  // ---------- Hesaplar ----------
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const pr = id => S.p[id];
  const isWrong = q => pr(q.id) && pr(q.id).l === 0;
  const isDue = q => pr(q.id) && pr(q.id).d <= Date.now();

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
    for (;;) { const k = d.toISOString().slice(0, 10); if (S.days[k]) { n++; d.setDate(d.getDate() - 1); } else break; }
    if (!n) { d.setDate(d.getDate() - 1); /* dün çalıştıysa seri sürer */ let m = 0; for (;;) { const k = d.toISOString().slice(0, 10); if (S.days[k]) { m++; d.setDate(d.getDate() - 1); } else break; } return m; }
    return n;
  }

  // Öncelik: yanlış > tekrar zamanı gelmiş > hiç görülmemiş > diğerleri
  function prioritized(list, n) {
    const w = [], d = [], u = [], r = [];
    for (const q of shuffle(list)) {
      const p = pr(q.id);
      if (!p) u.push(q); else if (p.l === 0) w.push(q); else if (p.d <= Date.now()) d.push(q); else r.push(q);
    }
    r.sort((a, b) => pr(a.id).d - pr(b.id).d);
    return shuffle([...w, ...d, ...u, ...r].slice(0, n));
  }

  function weakPlan(n) {
    const areas = Object.keys(FOCUS).map(k => {
      const list = Q.filter(q => q.f === k), st = groupStat(list);
      const cover = st.seen / st.total;
      return { k, list, w: (1 - st.score) * 1.6 + (1 - cover) * 0.6 + 0.05 };
    });
    const sum = areas.reduce((a, b) => a + b.w, 0);
    const picked = new Set();
    const wrongs = shuffle(Q.filter(q => q.f && (isWrong(q) || isDue(q)))).slice(0, Math.round(n * 0.35));
    wrongs.forEach(q => picked.add(q.id));
    for (const a of areas) {
      const take = Math.max(1, Math.round((n - wrongs.length) * a.w / sum));
      prioritized(a.list.filter(q => !picked.has(q.id)), take).forEach(q => picked.add(q.id));
    }
    return shuffle([...picked].map(id => BY.get(id))).slice(0, n);
  }

  function examPlan() {
    const keys = Object.keys(TOPICS), out = [];
    keys.forEach(k => {
      const list = Q.filter(q => q.t === k);
      const take = Math.max(2, Math.round(100 * list.length / Q.length));
      out.push(...shuffle(list).slice(0, take));
    });
    return shuffle(out).slice(0, 100);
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
    left: '<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>'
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
  let cur = "home", leaving = false, sheetState = null, armedExit = false;

  function show(html, back) {
    app.innerHTML = `<main class="screen${back ? " back" : ""}">${html}</main>`;
    window.scrollTo(0, 0);
  }

  window.addEventListener("popstate", e => {
    const st = e.state && e.state.s;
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
      <div class="acts"><button class="btn ghost" data-a="reset">İlerlemeyi sıfırla</button><button class="btn" data-a="ok">Tamam</button></div>`, true);
    const sync = () => el.querySelectorAll(".seg").forEach(g => g.querySelectorAll("button").forEach(b => b.setAttribute("aria-pressed", String(S.set[g.dataset.k]) === b.dataset.v)));
    sync();
    el.querySelectorAll(".seg button").forEach(b => b.onclick = () => {
      const k = b.parentNode.dataset.k; S.set[k] = k === "n" ? +b.dataset.v : b.dataset.v; save(); applyTheme(); sync();
    });
    el.querySelector('[data-a="ok"]').onclick = () => dismissSheet();
    el.querySelector('[data-a="reset"]').onclick = () => {
      el.innerHTML = `<h3>Tüm ilerleme silinsin mi?</h3><p>Çözdüğün soruların kaydı, yanlışların ve işaretlediklerin silinir. Bu geri alınamaz.</p>
        <div class="acts"><button class="btn ghost" data-a="no">Vazgeç</button><button class="btn" data-a="yes">Sil</button></div>`;
      el.querySelector('[data-a="no"]').onclick = () => dismissSheet();
      el.querySelector('[data-a="yes"]').onclick = () => { S.p = {}; S.flags = []; S.sess = null; S.days = {}; save(); dismissSheet(); home(); toast("İlerleme sıfırlandı"); };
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
    const past = Q.filter(q => q.s === "A26").length;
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
        <button class="row" data-a="past"><div class="t"><b>Çıkmış sorular</b><small>Ağustos 2026 sınavından uyarlanan sorular</small></div><span class="n">${past}</span>${ICON.arr}</button>
        <button class="row" data-a="exam"><div class="t"><b>Deneme sınavı</b><small>100 soru, cevaplar sonda açıklanır</small></div><span class="n">100</span>${ICON.arr}</button>
        <button class="row" data-a="mix"><div class="t"><b>Karışık test</b><small>Tüm derslerden, önce görmediklerin</small></div>${ICON.arr}</button>
        <button class="row" data-a="flags" ${S.flags.length ? "" : "disabled"}><div class="t"><b>İşaretlediklerim</b><small>Soru ekranında bayrakla işaretlediklerin</small></div><span class="n">${S.flags.length}</span>${ICON.arr}</button>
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
      const a = b.dataset.a;
      if (a === "set") return settings();
      if (a === "resume") return quiz();
      if (a === "weak") return start("Eksiklerim", weakPlan(n));
      if (a === "due") return start("Günün tekrarı", shuffle(Q.filter(isDue)).slice(0, n));
      if (a === "wrong") return start("Yanlışlarım", shuffle(Q.filter(isWrong)).slice(0, n));
      if (a === "past") return start("Çıkmış sorular", prioritized(Q.filter(q => q.s === "A26"), n));
      if (a === "exam") return start("Deneme sınavı", examPlan(), true);
      if (a === "mix") return start("Karışık test", prioritized(Q, n));
      if (a === "flags") return start("İşaretlediklerim", shuffle(S.flags.map(id => BY.get(id)).filter(Boolean)).slice(0, n));
    });
    app.querySelectorAll("[data-g]").forEach(b => b.onclick = () => {
      const [kind, k] = b.dataset.g.split(":");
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
  function start(title, list, exam) {
    if (!list.length) { toast("Bu bölümde soru yok"); return; }
    S.sess = { title, ids: list.map(q => q.id), i: 0, ans: {}, exam: !!exam, t0: Date.now() };
    save(); quiz();
  }

  let tick = null;
  function quiz() {
    const ss = S.sess; if (!ss) return home();
    if (cur !== "quiz") enter("quiz");
    cur = "quiz";
    clearInterval(tick);
    const q = BY.get(ss.ids[ss.i]);
    const chosen = ss.ans[ss.i];
    const answered = chosen != null && !ss.exam;
    const flagged = S.flags.includes(q.id);
    const last = ss.i === ss.ids.length - 1;

    show(`
      <div class="qbar">
        <div class="bar"><button class="icon-btn" data-a="x" aria-label="Kapat">${ICON.close}</button>
          <div class="grow mono" style="font-size:14px;text-align:center">${ss.i + 1} <span class="mute">/ ${ss.ids.length}</span></div>
          <button class="icon-btn" data-a="flag" aria-label="İşaretle" aria-pressed="${flagged}">${flagged ? ICON.flagOn : ICON.flag}</button></div>
        <div class="prog"><i style="width:${(ss.i / ss.ids.length * 100).toFixed(2)}%"></i></div>
      </div>
      <div class="qmeta"><span>${esc(ss.title)}</span><span>·</span><span>${esc(TOPICS[q.t] || "")}</span>${q.s === "A26" ? '<span class="tag past">Ağustos 2026</span>' : ""}${ss.exam ? `<span class="grow"></span><span class="timer" id="tm"></span>` : ""}</div>
      <h1 class="qtext">${esc(q.q)}</h1>
      <div class="opts" role="list">
        ${q.o.map((o, i) => `<button class="opt" data-i="${i}"><span class="l">${L[i]}</span><span class="x">${esc(o)}</span><span class="mk"></span></button>`).join("")}
      </div>
      <div id="fb"></div>
      <div class="dock"><div class="in">
        ${ss.exam ? `<button class="btn ghost" data-a="prev" ${ss.i ? "" : "disabled"} aria-label="Önceki">${ICON.left}</button>` : ""}
        <button class="btn" data-a="next" ${(ss.exam || answered) ? "" : "disabled"}>${last ? "Sonucu gör" : (ss.exam && chosen == null ? "Boş geç" : "Sonraki")} <kbd>↵</kbd></button>
      </div></div>
    `);
    requestAnimationFrame(() => { const p = app.querySelector(".prog i"); if (p) p.style.width = ((ss.i + (answered ? 1 : 0)) / ss.ids.length * 100).toFixed(2) + "%"; });

    if (ss.exam) {
      const tm = document.getElementById("tm");
      const upd = () => { const s = Math.floor((Date.now() - ss.t0) / 1000); tm.textContent = `${String(Math.floor(s / 3600)).padStart(1, "0")}:${String(Math.floor(s / 60) % 60).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`; };
      upd(); tick = setInterval(upd, 1000);
      if (chosen != null) markPicked(chosen);
    } else if (answered) paint(q, chosen, false);

    const opts = app.querySelectorAll(".opt");
    opts.forEach(b => b.onclick = () => pick(+b.dataset.i));
    app.querySelector('[data-a="x"]').onclick = () => history.back();
    app.querySelector('[data-a="flag"]').onclick = e => {
      const k = S.flags.indexOf(q.id); if (k >= 0) S.flags.splice(k, 1); else S.flags.push(q.id); save();
      const on = k < 0; e.currentTarget.innerHTML = on ? ICON.flagOn : ICON.flag; e.currentTarget.setAttribute("aria-pressed", on);
      toast(on ? "İşaretlendi" : "İşaret kaldırıldı");
    };
    app.querySelector('[data-a="next"]').onclick = next;
    const pv = app.querySelector('[data-a="prev"]'); if (pv) pv.onclick = () => { ss.i--; save(); quiz(); };

    function markPicked(i) { opts.forEach(o => o.classList.toggle("picked", +o.dataset.i === i)); }
    function pick(i) {
      if (ss.exam) {
        ss.ans[ss.i] = i; save(); markPicked(i); vib(8);
        const nb = app.querySelector('[data-a="next"]'); nb.innerHTML = `${last ? "Sonucu gör" : "Sonraki"} <kbd>↵</kbd>`;
        return;
      }
      if (ss.ans[ss.i] != null) return;
      ss.ans[ss.i] = i; record(q.id, i === q.a); save();
      paint(q, i, true);
      const p = app.querySelector(".prog i"); p.style.width = ((ss.i + 1) / ss.ids.length * 100).toFixed(2) + "%";
      app.querySelector('[data-a="next"]').disabled = false;
    }
  }

  function paint(q, i, live) {
    const ok = i === q.a, opts = app.querySelectorAll(".opt");
    opts.forEach(o => {
      const k = +o.dataset.i; o.disabled = true;
      if (k === q.a) { o.classList.add("right"); o.querySelector(".mk").innerHTML = ICON.ok; }
      else if (k === i) { o.classList.add("wrong"); o.querySelector(".mk").innerHTML = ICON.no; }
      else o.classList.add("dim");
    });
    if (live) { vib(ok ? 12 : [20, 40, 20]); if (!ok) { const w = app.querySelector(".opt.wrong"); w.classList.add("shake"); } }
    const yours = !ok && q.n[i] ? `<div class="why yours"><h4>Neden ${L[i]} değil</h4><p>${esc(q.n[i])}</p></div>` : "";
    document.getElementById("fb").innerHTML = `<section class="fb">
      <div class="verdict">${ok ? "Doğru." : "Yanlış."} <small>${ok ? "" : "Doğru cevap " + L[q.a]}</small></div>
      ${yours}
      <div class="why"><h4>Açıklama</h4><p>${esc(q.e)}</p></div></section>`;
    if (live && !ok) setTimeout(() => { const f = document.getElementById("fb"); if (f && f.getBoundingClientRect().top > innerHeight * 0.7) f.scrollIntoView({ behavior: "smooth", block: "start" }); }, 260);
  }

  function next() {
    const ss = S.sess; if (!ss) return;
    if (!ss.exam && ss.ans[ss.i] == null) return;
    if (ss.i < ss.ids.length - 1) { ss.i++; save(); quiz(); }
    else finish();
  }

  function finish() {
    const ss = S.sess; clearInterval(tick);
    if (ss.exam) ss.ids.forEach((id, i) => { if (ss.ans[i] != null) record(id, ss.ans[i] === BY.get(id).a); });
    const items = ss.ids.map((id, i) => ({ q: BY.get(id), a: ss.ans[i] }));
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
    const line = right === items.length ? "Hepsi doğru." : wrong + blank === 1 ? "Tek bir hata var." : `${wrong} yanlış${blank ? `, ${blank} boş` : ""}. Yanlışlar aşağıda, açıklamalarıyla.`;

    show(`
      <div class="bar"><button class="icon-btn" data-a="home" aria-label="Ana sayfa">${ICON.close}</button><div class="grow"></div></div>
      <section class="res-head">
        <div class="k mono mute" style="font-size:12px;text-transform:uppercase;letter-spacing:.06em">${esc(ss.title)} · ${mins || 1} dk</div>
        <div class="num mono" style="margin-top:14px"><span data-count="${right}">0</span><small> / ${items.length}</small></div>
        <p>${line}</p>
      </section>
      ${tRows.length > 1 ? `<section class="sec"><h2><span>Derslere göre</span><span>doğru</span></h2>
        ${tRows.map(([k, v]) => `<div class="topic" style="cursor:default"><b>${esc(TOPICS[k])}</b><span class="n">${v.r} / ${v.n}</span><span class="m"><i data-w="${(v.r / v.n * 100).toFixed(1)}"></i></span></div>`).join("")}</section>` : ""}
      ${bad.length ? `<section class="sec"><h2><span>Gözden geçir</span><span>${bad.length}</span></h2>
        ${bad.map((x, k) => `<div class="rev bad"><button data-r="${k}"><span class="s">${x.a == null ? "–" : L[x.a]}</span><span class="q">${esc(x.q.q)}</span></button>
          <div class="body"><p>Doğru cevap: <b>${L[x.q.a]}) ${esc(x.q.o[x.q.a])}</b></p>
          ${x.a != null ? `<p style="margin-top:8px">Senin cevabın: ${L[x.a]}) ${esc(x.q.o[x.a])}${x.q.n[x.a] ? ` — ${esc(x.q.n[x.a])}` : ""}</p>` : ""}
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

  // ---------- Klavye ----------
  document.addEventListener("keydown", e => {
    if (sheetState) { if (e.key === "Escape") dismissSheet(); return; }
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
