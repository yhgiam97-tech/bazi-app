// Offline cache for the app shell. Bump VERSION when files change.
const VERSION = 'bazi-v14';
const FILES = ['./', './index.html', './styles.css', './manifest.webmanifest', './vendor/lunar.js',
  './src/ui/app.js', './src/ui/views.js', './src/ui/components.js', './src/ui/store.js', './src/ui/wheel.js', './src/ui/explorer.js', './src/ui/gate.js', './src/ui/sheet.js', './src/ui/scan.js', './src/ui/cities.js', './src/ui/cityfield.js', './src/core/i18n.js', './src/core/terms.js', './vendor/jsQR.js', './src/core/share.js', './vendor/qrcode.mjs',
  './src/core/tables.js', './src/core/config.js', './src/core/calendar.js', './src/core/relations.js', './src/core/shensha.js',
  './src/core/strength.js', './src/core/personal.js', './src/core/match.js', './src/core/timing.js', './src/core/prompt.js', './src/core/career.js', './src/core/summary.js', './src/core/explain.js',
  './fonts/ganzhi-serif-black.woff',
  './icons/icon-192.png', './icons/icon-512.png', './icons/icon-maskable-192.png', './icons/icon-maskable-512.png', './icons/apple-touch-icon.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
// network first (so updates arrive), cache as fallback when offline
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => { const copy = r.clone(); caches.open(VERSION).then(c => c.put(e.request, copy)); return r; }).catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || caches.match('./index.html'))));
});
