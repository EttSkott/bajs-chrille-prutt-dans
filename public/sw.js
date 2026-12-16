// Use a new cache per build to avoid stale JS after a deployment.
const prefix = 'pruttdans-'
const cacheName = prefix + 'BUILD_ID'
self.addEventListener('install', event => {
  event.waitUntil(caches.open(cacheName).then(cache => cache.addAll([
    './', './manifest.webmanifest', './icon-192.png', './icon-512.png'
  ])))
})
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (key.startsWith(prefix) && key !== cacheName) await caches.delete(key)
    }
    await self.clients.claim()
  })())
})
self.addEventListener('fetch', event => {
  const request = event.request
  if (request.method !== 'GET' || !request.url.startsWith(self.registration.scope)) return
  event.respondWith((async () => {
    const cache = await caches.open(cacheName)
    const page = request.mode === 'navigate'
    const key = page ? './' : request
    const saved = await cache.match(key)
    if (saved && !page) return saved
    try {
      const response = await fetch(request)
      if (response.ok && response.status === 200) await cache.put(key, response.clone()).catch(() => {})
      return response
    } catch (error) {
      if (saved) return saved
      throw error
    }
  })())
})
