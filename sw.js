/* Offline-first shell. Bump CACHE when shipping new files; the version also changes with the query strings in index.html. */
const CACHE = 'csq-shell-v51';
const PRECACHE = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./app.css?v=17",
  "./fusion.css?v=10",
  "./extras.css?v=23",
  "./app.js?v=44",
  "./refine.css?v=14",
  "./i18n.js?v=2",
  "./fonts/cairo-arabic.woff2",
  "./fonts/space-grotesk-latin.woff2",
  "./fonts/jetbrains-mono-latin.woff2",
  "./fonts/space-grotesk-latin-ext.woff2",
  "./fonts/jetbrains-mono-latin-ext.woff2",
  "./data/manifest.json",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/icon-512-maskable.png",
  "./icons/apple-touch-icon.png"
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE)
      /* one missing file must not block installing the whole app */
      .then(cache => Promise.all(PRECACHE.map(u => cache.add(u).catch(() => {})))
        /* The app requests each topic as file?v=<hash>, and cache matching includes the query string, so the topic files must be
           cached under exactly those URLs (read from the manifest). Without this they were only cached after being opened online. */
        .then(() => cache.match('./data/manifest.json'))
        .then(r => r ? r.json() : null)
        .then(m => m && Promise.all(m.topics.map(t => cache.add('./' + t.file + '?v=' + t.v).catch(() => {})))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

/* Stale-while-revalidate for same-origin GETs: instant from cache, refreshed in the background. */
self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    caches.match(req, { ignoreSearch: false }).then(cached => {
      const network = fetch(req).then(res => {
        if (res && res.status === 200) {
          const clone = res.clone();
          caches.open(CACHE).then(cache => cache.put(req, clone));
        }
        return res;
      }).catch(() => cached || (req.mode === 'navigate' ? caches.match('./index.html') : undefined));
      return cached || network;
    })
  );
});
