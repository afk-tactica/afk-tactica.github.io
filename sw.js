/* 電波がないときも開けるように、ページを控えておく。つながるときは必ず新しいほうを使う。 */
const CACHE = 'afk-board-15';
const FILES = ['./', 'css/style.css', 'js/lang.js', 'js/data.js', 'js/meta.js', 'js/brain.js', 'js/charms.js', 'js/card.js', 'art/p4.webp', 'art/p3.webp', 'art/p2.webp', 'art/p1.webp', 'art/sp.webp', 'art/s.webp', 'art/mp.webp', 'art/m.webp', 'art/l.webp', 'art/star1.webp', 'art/star2.webp', 'art/star3.webp', 'art/badge.webp', 'art/seal.webp', 'js/auto.js', 'js/help.js', 'js/shot.js', 'js/faces.js', 'js/sets.js', 'js/app.js', 'manifest.webmanifest', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('afk-board-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || !u.pathname.startsWith(new URL('./', location).pathname)) return;
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(r => {
    if (r.ok) { const copy = r.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(e.request, copy))); }
    return r;
  }).catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || (e.request.mode === 'navigate' ? caches.match('./') : Response.error()))));
});
