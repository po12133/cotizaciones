/* MEMIN ONLINE — service worker básico (PWA instalable).
   Estrategia "red primero": siempre intenta la versión más reciente y solo usa la copia guardada sin conexión.
   No hay notificaciones push (fuera del alcance). */
var CACHE = 'memin-v1';
self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (e) { e.waitUntil(self.clients.claim()); });
self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(function (res) {
    var copy = res.clone();
    caches.open(CACHE).then(function (c) { c.put(e.request, copy); });
    return res;
  }).catch(function () { return caches.match(e.request); }));
});
