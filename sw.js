/* Offline-first shell. Bump CACHE when shipping new files; the version also changes with the query strings in index.html. */
const CACHE = 'csq-shell-v20';
const PRECACHE = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./app.css?v=11",
  "./fusion.css?v=5",
  "./extras.css?v=11",
  "./app.js?v=21",
  "./data/manifest.json",
  "./data/topics/01-syntax-input-output-variables-types.json",
  "./data/topics/02-type-conversion-casting-boxing-unboxing.json",
  "./data/topics/03-switch-case-logical-operators-loops-nest.json",
  "./data/topics/04-arrays-multi-dimensional-arrays-jagged-a.json",
  "./data/topics/05-strings-string-builder-methods-recursion.json",
  "./data/topics/06-parameter-passing-value-ref-out-params-o.json",
  "./data/topics/07-structures-properties-indexers.json",
  "./data/topics/09-oop-classes-objects-constructors-static.json",
  "./data/topics/10-base-class-initialization-constructor-ch.json",
  "./data/topics/11-overriding-virtual-override-abstract-cla.json",
  "./data/topics/12-claude-test.json",
  "./data/topics/14-gemini-test.json",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/apple-touch-icon.png"
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE)
      /* one missing file must not block installing the whole app */
      .then(cache => Promise.all(PRECACHE.map(u => cache.add(u).catch(() => {}))))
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
