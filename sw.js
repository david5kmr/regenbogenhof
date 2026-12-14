// Regenbogenhof – Offline-Speicher. Bei jeder Spieländerung VERSION hochzählen.
const VERSION = 'rbh-51';
const FILES = ['./', 'index.html', 'manifest.webmanifest', 'css/style.css', 'vendor/three.min.js',
  'js/data.js', 'js/textures.js', 'js/models.js', 'js/world.js', 'js/npc.js', 'js/ui.js',
  'js/tasks.js', 'js/game.js', 'js/abenteuer.js', 'js/welten.js', 'js/freunde.js', 'js/alltag.js', 'js/tiere.js', 'js/sport.js', 'js/ausmisten.js',
  'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
// Spieldateien: erst Netz (damit Updates sofort ankommen), sonst Offline-Kopie. Schriften: Cache zuerst.
self.addEventListener('fetch', e => {
  const req = e.request; if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.host.includes('fonts.g')) {
    e.respondWith(caches.open(VERSION).then(c => c.match(req).then(hit => hit || fetch(req).then(r => { c.put(req, r.clone()); return r; }))));
    return;
  }
  if (url.origin !== location.origin) return;
  e.respondWith(fetch(req).then(r => { if (r.ok) { const cp = r.clone(); caches.open(VERSION).then(c => c.put(req, cp)); } return r; })
    .catch(() => caches.match(req, { ignoreSearch: true })));
});
