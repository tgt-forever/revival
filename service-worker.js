// 길드 사이트를 홈 화면에 앱처럼 추가했을 때, 오프라인이거나 네트워크가 불안정해도
// 화면 껍데기(이 파일들)만큼은 바로 뜨도록 캐시해두는 용도예요.
// Firestore 데이터(실제 길드원 정보 등)는 여기서 캐시하지 않고 항상 네트워크로 받아와요.
const CACHE_NAME = "guildnote-shell-v3";
const SHELL_FILES = ["./", "./index.html", "./manifest.json", "./icon-192.png", "./icon-512.png"];

self.addEventListener("install", function (event) {
  event.waitUntil(
    caches.open(CACHE_NAME).then(function (cache) {
      return cache.addAll(SHELL_FILES);
    })
  );
  self.skipWaiting();
});

self.addEventListener("activate", function (event) {
  event.waitUntil(
    caches.keys().then(function (names) {
      return Promise.all(
        names.filter(function (n) { return n !== CACHE_NAME; }).map(function (n) { return caches.delete(n); })
      );
    })
  );
  self.clients.claim();
});

self.addEventListener("fetch", function (event) {
  var req = event.request;
  // GET 요청, 같은 출처(이 사이트 자체 파일)만 캐시 대상으로 삼아요.
  // Firestore/구글 폰트 등 다른 출처 요청은 그대로 네트워크로 흘려보내요.
  if (req.method !== "GET" || new URL(req.url).origin !== self.location.origin) return;

  event.respondWith(
    caches.match(req).then(function (cached) {
      var network = fetch(req)
        .then(function (res) {
          if (res && res.ok) {
            caches.open(CACHE_NAME).then(function (cache) { cache.put(req, res.clone()); });
          }
          return res;
        })
        .catch(function () { return cached; });
      // 캐시가 있으면 일단 그걸로 즉시 보여주고(빠른 체감), 동시에 최신 버전을 받아와서 다음번을 위해 갱신해요.
      return cached || network;
    })
  );
});
