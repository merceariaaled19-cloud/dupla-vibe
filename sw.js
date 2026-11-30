/* Dupla Vibe — service worker simples.
   Guarda SÓ a casca do app (página, manifesto, ícones) para abrir rápido e mesmo sem sinal.
   Tudo de outro domínio (API do Supabase, fotos, login) passa direto e nunca é guardado. */
var V = 'dv-casca-v1';
var CASCA = ['./', './index.html', './manifest.webmanifest', './icons/icon-180.png', './icons/icon-192.png', './icons/icon-512.png'];
var BASE = new URL('./', self.location).pathname;
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(V).then(function (c) { return c.addAll(CASCA); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k !== V; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var u = new URL(req.url);
  if (u.origin !== self.location.origin) return;            /* Supabase/fotos: nunca */
  var rel = u.pathname.indexOf(BASE) === 0 ? u.pathname.slice(BASE.length) : null;
  if (rel === null) return;
  var chave = (rel === '' || rel === 'index.html') ? './index.html' : (CASCA.indexOf('./' + rel) >= 0 ? './' + rel : null);
  if (!chave) return;                                        /* admin, baixar, APK etc.: rede normal */
  /* rede primeiro (sempre a versão nova), cache só se estiver sem internet */
  e.respondWith(fetch(req).then(function (r) {
    if (r && r.ok && r.type === 'basic') { var cp = r.clone(); caches.open(V).then(function (c) { c.put(chave, cp); }); }
    return r;
  }).catch(function () {
    return caches.open(V).then(function (c) { return c.match(chave); }).then(function (r) { return r || Response.error(); });
  }));
});
