/* School Assessment Management System - offline helper (service worker) */
const V = 'school-ams-v1', LIB = 'school-ams-lib';
const SHELL = ['./', 'index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png'];
const LIBS = [
  'https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js',
  'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js',
  'https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js',
  'https://cdnjs.cloudflare.com/ajax/libs/qrcode-generator/1.4.4/qrcode.min.js'
];
self.addEventListener('install', function (e) {
  e.waitUntil(Promise.all([
    caches.open(V).then(function (c) { return c.addAll(SHELL); }),
    caches.open(LIB).then(function (c) { return Promise.all(LIBS.map(function (u) { return c.add(u).catch(function () {}); })); })
  ]).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k !== V && k !== LIB; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  const r = e.request;
  if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (u.origin === location.origin) {
    e.respondWith(fetch(r).then(function (res) {
      const c = res.clone(); caches.open(V).then(function (x) { x.put(r, c); }); return res;
    }).catch(function () {
      return caches.match(r, { ignoreSearch: true }).then(function (m) { return m || caches.match('index.html'); });
    }));
    return;
  }
  if (/cdnjs\.cloudflare\.com|fonts\.googleapis\.com|fonts\.gstatic\.com/.test(u.host)) {
    e.respondWith(caches.match(r).then(function (m) {
      return m || fetch(r).then(function (res) { const c = res.clone(); caches.open(LIB).then(function (x) { x.put(r, c); }); return res; });
    }));
  }
});
