// ============================================
//  CalmCanvas — Service Worker
//  Enables offline support + PWA install
// ============================================

const CACHE_NAME = 'calmcanvas-v24';

// Files to cache for offline use
const ASSETS = [
  './',
  './splash.html',
  './login.html',
  './index.html',
  './style.css',
  './app.js',
  './manifest.json',
  './icon.png',
  './login-bg.jpg',
];

// Install — cache all assets
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => {
      return cache.addAll(ASSETS);
    })
  );
  self.skipWaiting();
});

// Activate — clean up old caches
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(
        keys
          .filter(key => key !== CACHE_NAME)
          .map(key => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

// Fetch — always try network first, fall back to cache
self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);

  // Do not intercept API calls, POST requests, or external providers
  if (
    event.request.method !== 'GET' ||
    url.origin !== self.location.origin ||
    url.hostname.includes('huggingface.co') ||
    url.hostname.includes('pollinations.ai') ||
    url.hostname.includes('groq.com') ||
    url.hostname.includes('firebase')
  ) {
    return;
  }

  // Always network-fresh for app files
  if (url.pathname.endsWith('.js') || 
      url.pathname.endsWith('.html') || 
      url.pathname.endsWith('.css')) {
    event.respondWith(
      fetch(event.request)
        .then(response => {
          // Update cache with fresh version
          const clone = response.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(event.request, clone));
          return response;
        })
        .catch(() => caches.match(event.request))
    );
    return;
  }

  // Images — cache first, network fallback
  if (url.pathname.includes('/assets/') || url.pathname.includes('login-bg')) {
    event.respondWith(
      fetch(event.request).catch(() => caches.match(event.request))
    );
    return;
  }

  // Everything else — cache first
  event.respondWith(
    caches.match(event.request).then(cached => cached || fetch(event.request))
  );
});