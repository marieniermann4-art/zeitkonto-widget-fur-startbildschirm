// Macht die App offline nutzbar: erst das Netz, sonst die gespeicherte Fassung.
const NAME = "zeitkonto-1", FILES = ["./", "app.js", "manifest.webmanifest", "icon-192.png", "icon-512.png", "icon-180.png", ...["zeichnerin.jpg", "malerin.jpg", "rosa-kleid.jpg", "garten.jpg", "spiegel.jpg", "drei-frauen.svg"].map(f => "bilder/" + f)];
self.addEventListener("install", e => { self.skipWaiting(); e.waitUntil(caches.open(NAME).then(c => c.addAll(FILES))); });
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(all => Promise.all(all.filter(k => k.startsWith("zeitkonto-") && k !== NAME).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const copy = r.clone(); caches.open(NAME).then(c => c.put(e.request.url.split("?")[0], copy)); } return r; }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
