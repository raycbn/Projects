import type { Env } from './types'
import { json } from './types'
import { elementPosition, runOverpass, sha256Hex, type OverpassElement } from './overpass'

/**
 * Live route POIs for areas without a pre-built catalogue (outside Spain,
 * Portugal, Andorra and France). Same record shape and classes as
 * scripts/build-route-poi-catalog.py, queried along the route corridor.
 */

type Category = 'water' | 'food' | 'bike_service' | 'viewpoint' | 'rail_station'

export interface LivePoiRecord {
  id: string
  osmType: 'node' | 'way' | 'relation'
  osmId: number
  name: string
  category: Category
  subtype: string
  label: string
  lat: number
  lon: number
  osmUrl: string
}

const MAX_POINTS = 160
const CACHE_TTL_S = 7 * 24 * 3600

/** Same class → (category, Spanish label) table as the static catalogue builder. */
export function classifyPoi(tags: Record<string, string>): { category: Category; subtype: string; label: string } | null {
  const amenity = tags.amenity
  const food: Record<string, string> = {
    cafe: 'Cafetería',
    restaurant: 'Restaurante',
    fast_food: 'Comida rápida',
    pub: 'Pub',
    bar: 'Bar',
    biergarten: 'Terraza / cervecería',
    food_court: 'Zona de restauración',
  }
  if (amenity && food[amenity]) return { category: 'food', subtype: amenity, label: food[amenity] }
  if (tags.shop === 'bakery') return { category: 'food', subtype: 'bakery', label: 'Panadería' }
  if (tags.shop === 'bicycle') return { category: 'bike_service', subtype: 'bicycle_shop', label: 'Tienda de bicicletas' }
  if (amenity === 'bicycle_rental') return { category: 'bike_service', subtype: 'bicycle_rental', label: 'Alquiler de bicicletas' }
  if (amenity === 'drinking_water') return { category: 'water', subtype: 'drinking_water', label: 'Agua etiquetada como potable en OSM' }
  if (amenity === 'fountain' && tags.drinking_water === 'yes') return { category: 'water', subtype: 'fountain', label: 'Fuente' }
  if (tags.man_made === 'water_well') return { category: 'water', subtype: 'water_well', label: 'Pozo' }
  if (tags.natural === 'spring') return { category: 'water', subtype: 'spring', label: 'Manantial' }
  if (tags.tourism === 'viewpoint') return { category: 'viewpoint', subtype: 'viewpoint', label: 'Mirador' }
  if (tags.natural === 'peak') return { category: 'viewpoint', subtype: 'peak', label: 'Cima' }
  if (tags.railway === 'station') return { category: 'rail_station', subtype: 'railway_station', label: 'Estación ferroviaria' }
  if (tags.railway === 'halt') return { category: 'rail_station', subtype: 'railway_halt', label: 'Apeadero' }
  return null
}

export function buildRoutePoiQuery(coords: Array<[number, number]>): string {
  const line = coords.map(([lng, lat]) => `${lat.toFixed(5)},${lng.toFixed(5)}`).join(',')
  return `[out:json][timeout:25];
(
  nwr["amenity"~"^(cafe|restaurant|fast_food|pub|bar|biergarten|food_court)$"](around:1800,${line});
  nwr["shop"="bakery"](around:1800,${line});
  nwr["shop"="bicycle"](around:2200,${line});
  nwr["amenity"="bicycle_rental"](around:2200,${line});
  nwr["amenity"="drinking_water"](around:600,${line});
  nwr["amenity"="fountain"]["drinking_water"="yes"](around:600,${line});
  nwr["man_made"="water_well"](around:600,${line});
  node["natural"="spring"](around:600,${line});
  node["tourism"="viewpoint"](around:2500,${line});
  node["natural"="peak"](around:2500,${line});
  nwr["railway"~"^(station|halt)$"](around:1800,${line});
);
out center tags 3000;`
}

export function toLiveRecords(elements: OverpassElement[]): LivePoiRecord[] {
  const out: LivePoiRecord[] = []
  const seen = new Set<string>()
  for (const el of elements) {
    const pos = elementPosition(el)
    const tags = el.tags ?? {}
    const cls = classifyPoi(tags)
    if (!pos || !cls || typeof el.id !== 'number') continue
    const osmType = el.type === 'way' || el.type === 'relation' ? el.type : 'node'
    const id = `${osmType}/${el.id}`
    if (seen.has(id)) continue
    seen.add(id)
    out.push({
      id,
      osmType,
      osmId: el.id,
      name: (tags.name || '').trim() || cls.label,
      category: cls.category,
      subtype: cls.subtype,
      label: cls.label,
      lat: Math.round(pos.lat * 1e7) / 1e7,
      lon: Math.round(pos.lon * 1e7) / 1e7,
      osmUrl: `https://www.openstreetmap.org/${osmType}/${el.id}`,
    })
  }
  return out
}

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

  const elements = await (deps.run ?? runOverpass)(buildRoutePoiQuery(coords), { timeoutMs: 22_000 })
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
