// Önce ağdan dener (güncel sürüm gelsin), ağ yoksa önbellekten açar.
const V = "mks-v10";
const FILES = ["./", "index.html", "css/app.css", "js/app.js", "js/questions.js", "js/cards.js", "js/study.js", "js/speech.js", "js/map.js", "manifest.webmanifest",
  "fonts/WorkSans-Regular.woff", "fonts/WorkSans-Bold.woff", "fonts/IBMPlexSerif-Regular.woff", "fonts/IBMPlexMono-Regular.woff",
  "icons/icon.svg", "icons/icon-192.png", "icons/icon-512.png"];
self.addEventListener("install", e => { e.waitUntil(caches.open(V).then(c => c.addAll(FILES))); self.skipWaiting(); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k))))); self.clients.claim(); });
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(res => {
    const copy = res.clone(); caches.open(V).then(c => c.put(e.request, copy)); return res;
  }).catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || caches.match("index.html"))));
});
