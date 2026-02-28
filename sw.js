// ⚠️ Incrémente à chaque mise à jour en ligne (v12, v13, ...)
const CACHE_NAME = 'roseraie-guide-v14';

const PRECACHE_URLS = [
  './',
  './index.html',
  './parcours.html',
  './style.css',
  './manifest.webmanifest',

  './point-01.html',
  './point-02.html',
  './point-03.html',
  './point-04.html',
  './point-05.html',
  './point-06.html',
  './point-07.html',
  './point-08.html',
  './point-09.html',
  './point-10.html',

  './img/plan.png',
  './img/jardin.jpg',

  './audio/01-depart.mp3',
  './audio/02-rosiers-botaniques.mp3',
  './audio/03-jachere-fleurie.mp3',
  './audio/04-orchidees-champetres.mp3',
  './audio/05-gogottes.mp3',
  './audio/06-jardin-de-juliette.mp3',
  './audio/07-abeilles.mp3',
  './audio/08-rosiers-jaunes-citron.mp3',
  './audio/09-rosiers-anglais.mp3',
  './audio/10-rosiers-lianes.mp3'
];

// Install: précache (tolérant aux erreurs)
self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);

    for (const url of PRECACHE_URLS) {
      try {
        await cache.add(url);
      } catch (err) {
        // Si un fichier est manquant / 404, on continue quand même
        // (sinon le SW ne s'installe pas)
        console.warn('[SW] Precaching failed:', url, err);
      }
    }
  })());
});

// Activate: nettoie les anciens caches
self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(
      keys.map((k) => (k !== CACHE_NAME ? caches.delete(k) : Promise.resolve()))
    );
    await self.clients.claim();
  })());
});

// Fetch: offline-first (cache d'abord, puis réseau)
self.addEventListener('fetch', (event) => {
  const req = event.request;

  // On ne gère que GET
  if (req.method !== 'GET') return;

  event.respondWith((async () => {
    const cached = await caches.match(req);
    if (cached) return cached;

    try {
      const fresh = await fetch(req);

      // On met en cache ce qui vient du réseau (utile si l’utilisateur navigue)
      const url = new URL(req.url);
      const sameOrigin = (url.origin === self.location.origin);

      if (sameOrigin && fresh && fresh.ok) {
        const cache = await caches.open(CACHE_NAME);
        cache.put(req, fresh.clone());
      }

      return fresh;
    } catch (e) {
      // En dernier recours, si offline et pas en cache :
      // on renvoie la page d'accueil si c'est une navigation
      if (req.mode === 'navigate') {
        const fallback = await caches.match('./index.html');
        if (fallback) return fallback;
      }
      throw e;
    }
  })());
});