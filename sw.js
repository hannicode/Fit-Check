/* FitCheck — lightweight offline shell. */
'use strict';

var CACHE = 'fitcheck-v7';
var ASSETS = [
  './',
  'index.html',
  'manifest.json',
  'assets/icon.svg',
  'assets/icon-180.png',
  'assets/icon-192.png',
  'assets/icon-512.png',
  'assets/styles.css',
  'assets/data.js',
  'assets/store.js',
  'assets/generator.js',
  'assets/ui-core.js',
  'assets/views.js',
  'assets/wizard.js',
  'assets/modals.js',
  'assets/session.js',
  'assets/app.js'
];

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE).then(function (cache) {
      return cache.addAll(ASSETS);
    }).then(function () {
      return self.skipWaiting();
    })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (key) {
        return key === CACHE ? null : caches.delete(key);
      }));
    }).then(function () {
      return self.clients.claim();
    })
  );
});

function cachePut(request, response) {
  if (response && response.status === 200 && response.type === 'basic') {
    var copy = response.clone();
    caches.open(CACHE).then(function (cache) { cache.put(request, copy); });
  }
}

/* Network-first keeps HTML, CSS and JS fresh so UI fixes ship immediately. */
function networkFirst(request) {
  return fetch(request).then(function (response) {
    cachePut(request, response);
    return response;
  }).catch(function () {
    return caches.match(request).then(function (cached) {
      if (cached) return cached;
      if (request.mode === 'navigate') return caches.match('index.html');
      return caches.match(request, { ignoreSearch: true });
    }).then(function (fallback) {
      return fallback || Response.error();
    });
  });
}

self.addEventListener('fetch', function (event) {
  var request = event.request;
  if (request.method !== 'GET') return;

  var url = new URL(request.url);

  if (url.origin === self.location.origin) {
    var path = url.pathname;
    var isDocument = request.mode === 'navigate' ||
      request.destination === 'document' ||
      path === '/' ||
      /(^|\/)index\.html$/i.test(path);
    var isStyle = request.destination === 'style' || /\.css$/i.test(path);
    var isScript = request.destination === 'script' || /\.js$/i.test(path);

    if (isDocument || isStyle || isScript) {
      event.respondWith(networkFirst(request));
      return;
    }

    event.respondWith(
      caches.match(request).then(function (cached) {
        if (cached) return cached;
        return fetch(request).then(function (response) {
          cachePut(request, response);
          return response;
        }).catch(function () {
          if (request.mode === 'navigate') return caches.match('index.html');
          return caches.match(request);
        });
      })
    );
    return;
  }

  // Web fonts and other cross-origin assets: use the cache first, then refresh.
  event.respondWith(
    caches.match(request).then(function (cached) {
      var network = fetch(request).then(function (response) {
        if (response && response.status === 200) {
          var copy = response.clone();
          caches.open(CACHE).then(function (cache) { cache.put(request, copy); });
        }
        return response;
      }).catch(function () {
        return cached;
      });
      return cached || network;
    })
  );
});
