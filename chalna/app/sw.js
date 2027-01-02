const CACHE_NAME = 'chalna-web-v4';
const CORE_ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './css/themes.css',
  './assets/chalna-icon.svg',
  './js/config.js',
  './js/i18n.js',
  './js/settings.js',
  './js/backupZip.js',
  './js/db.js',
  './js/auth.js',
  './js/drive.js',
  './js/map.js',
  './js/studio.js',
  './js/composer.js',
  './js/ui.js',
  './js/app.js'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE_ASSETS)).catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    fetch(event.request)
      .then((res) => {
        const clone = res.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
        return res;
      })
      .catch(() => caches.match(event.request))
  );
});
