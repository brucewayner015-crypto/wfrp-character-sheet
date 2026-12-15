const prefix = "old-world-" + self.registration.scope + "-"
const version = prefix + "1a9e1b6813d247e3"
const files = [
  "index.html",
  "manifest.webmanifest",
  "icon-180.png",
  "icon-192.png",
  "icon-512.png",
  "WFRP.html",
]
const url = (path) => new URL(path, self.registration.scope).href
self.addEventListener("install", (event) =>
  event.waitUntil(
    (async () => {
      const cache = await caches.open(version)
      await cache.addAll(
        files.map((f) => new Request(url(f), { cache: "reload" })),
      )
      await self.skipWaiting()
    })(),
  ),
)
self.addEventListener("activate", (event) =>
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys())
        if (key.startsWith(prefix) && key !== version) await caches.delete(key)
      await self.clients.claim()
    })(),
  ),
)
self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return
  const path = new URL(event.request.url)
  path.search = ""
  const key = path.href === url("./") ? url("index.html") : path.href
  if (!files.some((f) => url(f) === key)) return
  event.respondWith(
    caches
      .open(version)
      .then((cache) => cache.match(key))
      .then((hit) => hit || fetch(event.request)),
  )
})
