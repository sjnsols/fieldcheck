// Offline cache: the whole app is a few small files. Bump CACHE on every release
// so installed copies pick up the new files.
const CACHE = 'fieldcheck-v13';
const FILES = [
  './',
  'index.html',
  'styles.css',
  'app.js',
  'xlsx.js',
  'xml.js',
  'manifest.webmanifest',
  'icon.svg',
  'fonts/schibsted-grotesk-latin-400-normal.woff2',
  'fonts/schibsted-grotesk-latin-500-normal.woff2',
  'fonts/schibsted-grotesk-latin-700-normal.woff2',
  'fonts/schibsted-grotesk-latin-800-normal.woff2',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      // "reload" skips the browser's own cache: otherwise an update could store last week's styles.
      .then((cache) => cache.addAll(FILES.map((file) => new Request(file, { cache: 'reload' })))),
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

// Cache first: the app must open with no signal. Only same-origin GETs.
self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;
  event.respondWith(caches.match(request, { ignoreSearch: true }).then((hit) => hit || fetch(request)));
});
