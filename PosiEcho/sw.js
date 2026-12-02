const CACHE_NAME = 'posi-echo-v1.0.15';
const ASSETS_TO_CACHE = [
  './',
  './index.html',
  './app.html',
  './landing.css',
  './landing.js',
  './style.css',
  './app.js',
  './quotes-data.js',
  './confetti.browser.min.js',
  './manifest.json',
  './icon-192.png',
  './icon-512.png',
  './apple-touch-icon.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(ASSETS_TO_CACHE);
    }).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.map((key) => {
          if (key !== CACHE_NAME) {
            return caches.delete(key);
          }
        })
      );
    }).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  const isNetworkFirst =
    req.mode === 'navigate' ||
    /\.(html?|css|js)(\?|$)/i.test(url.pathname) ||
    url.pathname.endsWith('/');

  if (isNetworkFirst) {
    event.respondWith(
      fetch(req)
        .then((networkResponse) => {
          if (networkResponse && networkResponse.status === 200) {
            const copy = networkResponse.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
          }
          return networkResponse;
        })
        .catch(() => caches.match(req))
    );
    return;
  }

  // 정적 이미지·폰트 등은 캐시 우선 후 백그라운드 갱신
  event.respondWith(
    caches.match(req).then((cachedResponse) => {
      if (cachedResponse) {
        fetch(req)
          .then((networkResponse) => {
            if (networkResponse && networkResponse.status === 200) {
              caches.open(CACHE_NAME).then((cache) => cache.put(req, networkResponse));
            }
          })
          .catch(() => {});
        return cachedResponse;
      }
      return fetch(req);
    })
  );
});

// 알림 클릭 시 PosiEcho 창 포커스 또는 열기
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const session = event.notification.data ? event.notification.data.session : '';

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if ('focus' in client) {
          // 활성화된 창이 있으면 포커스 후 필요시 세션 변경 메시지 전송
          if (session) {
            client.postMessage({ type: 'SWITCH_SESSION', session: session });
          }
          return client.focus();
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow('./');
      }
    })
  );
});

