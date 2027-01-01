const CACHE_NAME = "oba-emergency-manual-v101";
const APP_SHELL = [
  "./",
  "./index.html",
  "./pdf-viewer.html",
  "./styles.css?v=phone-search-protocol-polish-390",
  "./data.js?v=phone-search-protocol-polish-390",
  "./app.js?v=phone-search-protocol-polish-390",
  "./profile.css?v=16",
  "./profile-sync.js?v=3",
  "./profile.js?v=10",
  "./protocol-tabs.css?v=20261204-reviewed",
  "./protocol-tabs.js?v=phone-search-protocol-polish-390",
  "./settings.css?v=phone-search-protocol-polish-390",
  "./settings.js?v=4",
  "./manifest.webmanifest",
  "./app/manifest.webmanifest",
  "./assets/app-icon.svg",
  "./assets/app-icon-192.png",
  "./assets/app-icon-512.png",
  "./assets/manual-pages/page-01.webp",
  "./assets/manual-pages/page-02.webp",
  "./assets/manual-pages/page-03.webp",
  "./assets/manual-pages/page-04.webp",
  "./assets/manual-pages/page-05.webp",
  "./assets/manual-pages/page-06.webp",
  "./assets/manual-pages/page-07.webp",
  "./assets/manual-pages/page-08.webp",
  "./assets/manual-pages/page-09.webp",
  "./assets/manual-pages/page-10.webp",
  "./assets/manual-pages/page-11.webp",
  "./assets/manual-pages/page-12.webp",
  "./assets/manual-pages/page-13.webp",
  "./assets/manual-pages/page-14.webp",
  "./assets/manual-pages/page-15.webp",
  "./assets/manual-pages/page-16.webp",
  "./assets/manual-pages/page-17.webp",
  "./assets/manual-pages/page-18.webp",
  "./assets/manual-pages/page-19.webp",
  "./assets/manual-pages/page-20.webp",
  "./assets/manual-pages/page-21.webp",
  "./assets/manual-pages/page-22.webp",
  "./assets/manual-pages/page-23.webp",
  "./assets/manual-pages/page-24.webp",
  "./assets/manual-pages/page-25.webp",
  "./assets/manual-pages/page-26.webp",
  "./assets/manual-pages/page-27.webp",
  "./assets/manual-pages/page-28.webp",
  "./assets/manual-pages/page-29.webp",
  "./assets/manual-pages/page-30.webp",
  "./assets/manual-pages/page-31.webp",
  "./assets/manual-pages/page-32.webp",
  "./assets/manual-pages/page-33.webp",
  "./assets/manual-pages/page-34.webp",
  "./assets/manual-pages/page-35.webp",
  "./assets/manual-pages/page-36.webp",
  "./assets/manual-pages/page-37.webp",
  "./assets/manual-pages/page-38.webp",
  "./assets/manual-pages/page-39.webp",
  "./assets/manual-pages/page-40.webp",
  "./assets/manual-pages/page-41.webp",
  "./assets/manual-pages/page-42.webp",
  "./assets/manual-pages/page-43.webp",
  "./assets/manual-pages/page-44.webp",
  "./assets/manual-pages/page-45.webp"
];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL)));
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key)))
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;

  if (event.request.mode === "navigate") {
    event.respondWith(
      fetch(event.request, { cache: "no-store" })
        .then((response) => {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put("./index.html", copy));
          return response;
        })
        .catch(() => caches.match("./index.html"))
    );
    return;
  }

  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) return cached;
      return fetch(event.request).then((response) => {
        if (!response || response.status !== 200 || response.type === "opaque") return response;
        const copy = response.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
        return response;
      });
    })
  );
});
