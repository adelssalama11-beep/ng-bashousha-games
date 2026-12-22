// مدينة باشوشا 3D — Service Worker
// كاش للعبة وأصولها عشان تشتغل من غير نت بعد أول تحميل.
const VERSION = 'bashousha-3d-v3';
const CORE = [
  './bashousha-3d.html',
  './manifest.webmanifest',
  './icons/icon-192.svg',
  './icons/icon-512.svg',
  './icons/icon-maskable-512.svg',
  './icons/apple-touch-icon.svg'
];
const RUNTIME_HOSTS = ['unpkg.com']; // Three.js module

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(VERSION)
      .then((cache) => Promise.allSettled(CORE.map((u) => cache.add(u))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  const sameOrigin = url.origin === self.location.origin;
  const runtime = RUNTIME_HOSTS.includes(url.hostname);
  if (!sameOrigin && !runtime) return;

  // التنقل: الشبكة الأول عشان التحديثات توصل، والكاش بديل أوفلاين
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((res) => {
          const copy = res.clone();
          caches.open(VERSION).then((c) => c.put('./bashousha-3d.html', copy));
          return res;
        })
        .catch(() => caches.match('./bashousha-3d.html', { ignoreSearch: true }))
    );
    return;
  }

  // الأصول والمكتبة: الكاش الأول ثم الشبكة مع الحفظ
  event.respondWith(
    caches.match(request, { ignoreSearch: sameOrigin }).then((cached) => {
      const network = fetch(request)
        .then((res) => {
          if (res && (res.ok || res.type === 'opaque')) {
            const copy = res.clone();
            caches.open(VERSION).then((c) => c.put(request, copy));
          }
          return res;
        })
        .catch(() => cached);
      return cached || network;
    })
  );
});
