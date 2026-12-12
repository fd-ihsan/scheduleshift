// Service worker Jadwal Shift.
// Versi diambil dari alamat file ini (sw.js?v=1.1.0) yang diisi index.html (APP_VERSION).
// Jadi nomor versi cukup diubah di SATU tempat: APP_VERSION di index.html.
const VERSION = new URL(self.location.href).searchParams.get('v') || '0';
const PREFIX = 'jadwal-shift-';
const CACHE = PREFIX + VERSION;
const ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icon-192.png',
  './icon-512.png',
  './icon-maskable-512.png',
  './apple-touch-icon.png'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE).then(cache =>
      cache.addAll(ASSETS.map(url => new Request(url, { cache: 'reload' })))
    )
  );
});

// Hapus cache versi lama supaya file lama tidak tercampur dengan versi baru
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(
        keys.filter(k => k.startsWith(PREFIX) && k !== CACHE).map(k => caches.delete(k))
      ))
      .then(() => self.clients.claim())
  );
});

// Versi baru baru dipasang setelah pengguna menekan "Perbarui"
self.addEventListener('message', event => {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
});

// Ambil dari jaringan dulu (maks. 4 detik); jika offline/lambat pakai cache
function networkFirst(request, cacheKey) {
  return new Promise(resolve => {
    let settled = false;
    const fromCache = () => caches.match(cacheKey || request).then(hit => hit || Response.error());
    const timer = setTimeout(() => {
      if (!settled) { settled = true; fromCache().then(resolve); }
    }, 4000);
    fetch(request).then(res => {
      if (res && res.ok) {
        const copy = res.clone();
        caches.open(CACHE).then(c => c.put(cacheKey || request, copy));
      }
      if (!settled) { settled = true; clearTimeout(timer); resolve(res); }
    }).catch(() => {
      if (!settled) { settled = true; clearTimeout(timer); fromCache().then(resolve); }
    });
  });
}

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // Permintaan ke situs lain (Google Sheets, proxy) tidak disentuh
  if (url.origin !== self.location.origin) return;

  if (req.mode === 'navigate') {
    event.respondWith(networkFirst(req, './index.html'));
    return;
  }
  event.respondWith(
    caches.match(req).then(hit => hit || networkFirst(req))
  );
});
