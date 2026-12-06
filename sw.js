const scope = self.registration.scope;
const cachePrefix = "agora:" + scope + ":";
const cacheName = cachePrefix + "v1";
const appPage = new URL("./index.html", scope).href;
const appFiles = [
  appPage,
  "manifest.webmanifest",
  "apple-touch-icon.png",
  "icon-192.png",
  "icon-512.png"
].map(path => new URL(path, scope).href);

self.addEventListener("install", event => {
  event.waitUntil(caches.open(cacheName).then(cache => cache.addAll(appFiles)));
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith(cachePrefix) && key !== cacheName)
      .map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", event => {
  const {request} = event;
  if (request.method !== "GET" || !request.url.startsWith(scope)) return;

  const requested = new URL(request.url);
  if (request.mode === "navigate" && [scope, appPage].includes(requested.origin + requested.pathname)) {
    event.respondWith((async () => {
      try {
        const response = await fetch(request);
        if (response.ok) return response;
      } catch {
        // The bundled lessons can still open from the local cache.
      }
      const cache = await caches.open(cacheName);
      return (await cache.match(appPage)) || Response.error();
    })());
  } else if (appFiles.includes(request.url)) {
    event.respondWith(caches.open(cacheName).then(async cache =>
      (await cache.match(request)) || fetch(request)
    ));
  }
});
