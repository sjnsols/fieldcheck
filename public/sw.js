// Offline cache: the whole app is a few small files. A new RELEASE makes installed copies pick up the
// new files. The same number is in index.html, app.js and styles.css; see CONTRIBUTING.md.
const RELEASE = 'fieldcheck-1.9.1';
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

// These only work together, so they are saved only when all of them come from this release.
const TOGETHER = ['./', 'index.html', 'styles.css', 'app.js'];

async function saveRelease() {
  const saved = await Promise.all(
    FILES.map(async (file) => {
      // "reload" skips the browser's own cache: otherwise an update could store last week's styles.
      const response = await fetch(new Request(file, { cache: 'reload' }));
      if (!response.ok) throw new Error(`${file}: ${response.status}`);
      // While a release is being published, some files can still be the older ones. Giving up here
      // keeps the copy already saved, and the browser tries again at the next visit.
      if (TOGETHER.includes(file) && !(await response.clone().text()).includes(RELEASE)) {
        throw new Error(`${file}: not ${RELEASE}`);
      }
      return [file, response];
    }),
  );
  const cache = await caches.open(RELEASE);
  await Promise.all(saved.map(([file, response]) => cache.put(file, response)));
}

self.addEventListener('install', (event) => {
  event.waitUntil(saveRelease());
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== RELEASE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

// Cache first: the app must open with no signal. Only same-origin GETs.
self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;
  event.respondWith(caches.match(request, { ignoreSearch: true }).then((hit) => hit || fetch(request)));
});
