// Only immutable build files and the public app shell belong in this cache.
const prefix = "prishtha-shell-";
const cacheName = prefix + VERSION;
const paths = new Set(SHELL);
self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(cacheName);
      await cache.addAll(SHELL.map((path) => new Request(path, { cache: "reload" })));
    })()
  );
});
self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      for (const name of await caches.keys()) {
        if (name.startsWith(prefix) && name !== cacheName) await caches.delete(name);
      }
      await self.clients.claim();
    })()
  );
});
self.addEventListener("fetch", (event) => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin || !paths.has(url.pathname))
    return;
  if (url.pathname === "/" && request.mode !== "navigate") return;
  event.respondWith(
    (async () => {
      const cache = await caches.open(cacheName);
      return (await cache.match(url.pathname, { ignoreVary: true })) ?? fetch(request);
    })()
  );
});
