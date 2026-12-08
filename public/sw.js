/* Keeps a copy of the quiz after it has loaded once.
   A later refresh can open when the network is down.
   New files are used whenever the network works. */
var CACHE = "christmas-party-quiz-v2";

self.addEventListener("install", function (event) {
  self.skipWaiting();
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(
        keys.map(function (key) {
          return caches.delete(key);
        })
      );
    })
  );
});

self.addEventListener("activate", function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(
        keys
          .filter(function (key) {
            return key !== CACHE;
          })
          .map(function (key) {
            return caches.delete(key);
          })
      );
    }).then(function () {
      return self.clients.claim();
    })
  );
});

function canCache(url, response) {
  if (!response || response.status !== 200 || response.type !== "basic") return false;
  var path = url.pathname;
  var type = response.headers.get("content-type") || "";
  // Always fetch fresh quiz code so board changes are not stuck on an old copy.
  if (/\.(js|css|html)$/i.test(path)) return false;
  if (/\.js$/i.test(path) && type.indexOf("text/html") !== -1) return false;
  return true;
}

self.addEventListener("fetch", function (event) {
  var request = event.request;
  if (request.method !== "GET") return;
  var url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  event.respondWith(
    fetch(request)
      .then(function (response) {
        if (canCache(url, response)) {
          var copy = response.clone();
          caches.open(CACHE).then(function (cache) {
            cache.put(request, copy);
          });
        }
        return response;
      })
      .catch(function () {
        return caches.match(request).then(function (cached) {
          if (cached) return cached;
          if (request.mode === "navigate") return caches.match("./index.html");
          return new Response("", { status: 503, statusText: "Offline" });
        });
      })
  );
});
