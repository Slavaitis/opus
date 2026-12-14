/* Свежая версия страницы без ручной очистки кеша.
   Стратегия network-first: сначала сеть (в обход HTTP-кеша),
   кеш браузера используется только когда сети нет. */

var CACHE = "opus-v1";
var SCOPE = new URL(self.registration.scope).pathname;

self.addEventListener("install", function () {
  self.skipWaiting();
});

self.addEventListener("activate", function (event) {
  event.waitUntil(
    caches.keys().then(function (names) {
      return Promise.all(
        names.filter(function (name) {
          return name !== CACHE;
        }).map(function (name) {
          return caches.delete(name);
        })
      );
    }).then(function () {
      return self.clients.claim();
    })
  );
});

function keyOf(request) {
  var url = new URL(request.url);
  url.search = "";
  return url.href;
}

self.addEventListener("fetch", function (event) {
  var request = event.request;
  var url = new URL(request.url);

  if (request.method !== "GET") return;
  if (url.origin !== self.location.origin) return;
  if (url.pathname.indexOf(SCOPE) !== 0) return;

  event.respondWith(
    fetch(request, { cache: "no-store" })
      .then(function (response) {
        if (response && response.ok) {
          var copy = response.clone();
          caches.open(CACHE).then(function (cache) {
            cache.put(keyOf(request), copy);
          });
        }
        return response;
      })
      .catch(function () {
        return caches.match(keyOf(request)).then(function (hit) {
          return hit || Response.error();
        });
      })
  );
});
