import type { Env } from './types'
import { json } from './types'
import { sha256Hex } from './overpass'
import { buildRoutePoiQuery, runOverpass, toLiveRecords } from '../../../src/domain/routePoiLive'

export { buildRoutePoiQuery, classifyPoi, toLiveRecords } from '../../../src/domain/routePoiLive'
export type { LivePoiRecord } from '../../../src/domain/routePoiLive'

const MAX_POINTS = 160
const CACHE_TTL_S = 7 * 24 * 3600
const USER_AGENT = 'PedalMap/1.0 (+https://pedalmap.es; route POIs)'

function parseCoords(body: unknown): Array<[number, number]> | null {
  const coords = (body as { coords?: unknown })?.coords
  if (!Array.isArray(coords) || coords.length < 2 || coords.length > MAX_POINTS) return null
  const out: Array<[number, number]> = []
  for (const c of coords) {
    if (!Array.isArray(c) || c.length < 2) return null
    const [lng, lat] = c.map(Number)
    if (!Number.isFinite(lng) || !Number.isFinite(lat) || Math.abs(lat) > 90 || Math.abs(lng) > 180) return null
    out.push([lng, lat])
  }
  return out
}

export async function handleRoutePois(
  request: Request,
  _env: Env,
  deps: { run?: typeof runOverpass; cache?: Cache | null } = {},
): Promise<Response> {
  let body: unknown
  try {
    body = await request.json()
  } catch {
    return json({ error: 'Invalid JSON body' }, 400)
  }
  const coords = parseCoords(body)
  if (!coords) return json({ error: `coords: 2–${MAX_POINTS} [lng, lat] pairs required` }, 400)

  const rounded = coords.map(([lng, lat]) => `${lng.toFixed(3)},${lat.toFixed(3)}`).join(';')
  const cacheKey = `https://pedalmap.es/__route-pois-cache/${await sha256Hex(rounded)}`
  const cache = deps.cache === undefined ? (typeof caches !== 'undefined' ? caches.default : null) : deps.cache
  const cached = cache ? await cache.match(cacheKey) : undefined
  if (cached) return cached

  const elements = await (deps.run ?? runOverpass)(buildRoutePoiQuery(coords), { timeoutMs: 9_000, userAgent: USER_AGENT })
  if (!elements) {
    return json({ items: [], degraded: true, reason: 'upstream_unavailable' }, 200)
  }
  const response = json(
    { items: toLiveRecords(elements), attribution: '© OpenStreetMap contributors (ODbL)', license: 'ODbL-1.0' },
    200,
    { 'Cache-Control': `public, max-age=${CACHE_TTL_S}` },
  )
  if (cache) await cache.put(cacheKey, response.clone())
  return response
}
