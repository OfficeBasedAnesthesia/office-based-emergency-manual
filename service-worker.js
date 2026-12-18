const CACHE_NAME = "oba-emergency-manual-v81";
const APP_SHELL = [
  "./",
  "./index.html",
  "./pdf-viewer.html",
  "./styles.css?v=20261218-lockedshell",
  "./data.js?v=20261215-roles-caps",
  "./app.js?v=20261218-lockedshell",
  "./profile.css?v=16",
  "./profile-sync.js?v=3",
  "./profile.js?v=10",
  "./protocol-tabs.css?v=20261204-reviewed",
  "./protocol-tabs.js?v=20261214-protocol-layouts",
  "./settings.css?v=3",
  "./settings.js?v=4",
  "./manifest.webmanifest",
  "./app/manifest.webmanifest",
  "./assets/app-icon.svg",
  "./assets/app-icon-192.png",
  "./assets/app-icon-512.png"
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
      fetch(event.request)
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
