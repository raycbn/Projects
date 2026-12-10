/* PedalMap app · service worker SOLO para el mapa sin conexión.
 * Guarda teselas, estilos, tipografías y relieve del mapa (OpenFreeMap, Mapterhorn, OpenTopoMap)
 * y nunca toca los ficheros de la app, que vienen del propio APK. */
const CACHE = 'pm-tiles-v1'
const MAX_ENTRIES = 12000
const HOSTS = ['tiles.openfreemap.org', 'tiles.mapterhorn.com', 'tile.opentopomap.org']

self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()))

function isMapAsset(url) {
  return HOSTS.some((h) => url.hostname === h || url.hostname.endsWith('.' + h))
}

let writes = 0
async function trim() {
  const cache = await caches.open(CACHE)
  const keys = await cache.keys()
  if (keys.length <= MAX_ENTRIES) return
  for (const k of keys.slice(0, keys.length - MAX_ENTRIES)) await cache.delete(k)
}

self.addEventListener('fetch', (event) => {
  const req = event.request
  if (req.method !== 'GET') return
  let url
  try {
    url = new URL(req.url)
  } catch {
    return
  }
  if (!isMapAsset(url)) return
  event.respondWith(
    caches.open(CACHE).then(async (cache) => {
      const hit = await cache.match(req, { ignoreVary: true })
      // El estilo y los tilejson cambian: red primero; las teselas: caché primero.
      const volatile = /\.json($|\?)|\/styles\/|\/planet$/.test(url.pathname) || url.pathname.endsWith('/planet')
      if (hit && !volatile) return hit
      try {
        const res = await fetch(req)
        if (res && (res.ok || res.type === 'opaque')) {
          void cache.put(req, res.clone())
          if (++writes % 200 === 0) void trim()
        }
        return res
      } catch (err) {
        if (hit) return hit
        throw err
      }
    }),
  )
})
