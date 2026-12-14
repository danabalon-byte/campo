const CACHE = "campo-pract100";
const SHELL = ["./", "./index.html", "./app-bundle.js", "./practica.js", "./m2.js", "./m2-guia.js", "./animaciones.js", "./seed.js", "./demo.js", "./firebase-config.js", "./manifest.webmanifest", "./icon-192.png", "./icon-512.png", "./logo-borderio.svg"];
self.addEventListener("install", e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== CACHE).map(x => caches.delete(x)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin) return;
  // Red primero (para recibir versiones nuevas); si no hay señal, lo guardado.
  e.respondWith(fetch(e.request).then(r => { const cp = r.clone(); caches.open(CACHE).then(c => c.put(e.request, cp)); return r; }).catch(() => caches.match(e.request).then(m => m || caches.match("./index.html"))));
});
