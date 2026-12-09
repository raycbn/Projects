/**
 * Live route POIs from OpenStreetMap (Overpass), shared by the web/app client
 * (direct query from the user's device) and the Worker (fallback).
 * Same classes and Spanish labels as scripts/build-route-poi-catalog.py, so live
 * records look exactly like the static catalogue. No app-specific imports here:
 * the Worker bundles this file too.
 */
export const OVERPASS_UPSTREAMS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.private.coffee/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
]


export interface OverpassElement {
  type?: string
  id?: number
  lat?: number
  lon?: number
  center?: { lat?: number; lon?: number }
  tags?: Record<string, string>
}

export async function runOverpass(
  query: string,
  options: {
    timeoutMs?: number
    upstreams?: string[]
    fetchImpl?: typeof fetch
    userAgent?: string
    retryDelayMs?: number
  } = {},
): Promise<OverpassElement[] | null> {
  const upstreams = [...(options.upstreams ?? OVERPASS_UPSTREAMS)]
  const retried = new Set<string>()
  const doFetch = options.fetchImpl ?? fetch
  for (const upstream of upstreams) {
    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), options.timeoutMs ?? 20_000)
    try {
      const res = await doFetch(upstream, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          Accept: 'application/json',
          ...(options.userAgent ? { 'User-Agent': options.userAgent } : {}),
        },
        body: 'data=' + encodeURIComponent(query),
        signal: controller.signal,
      })
      if (!res.ok) {
        // «At capacity, retry with backoff»: one quick retry on the same instance.
        if ([429, 502, 503, 504].includes(res.status) && !retried.has(upstream)) {
          retried.add(upstream)
          clearTimeout(timeoutId)
          await new Promise((resolve) => setTimeout(resolve, options.retryDelayMs ?? 1500))
          upstreams.splice(upstreams.indexOf(upstream) + 1, 0, upstream)
        }
        continue
      }
      const text = await res.text()
      let data: { elements?: OverpassElement[] }
      try {
        data = JSON.parse(text)
      } catch {
        continue // HTML error page («rate limited», «runtime error»…)
      }
      if (Array.isArray(data?.elements)) return data.elements
    } catch {
      // timeout / network: next instance
    } finally {
      clearTimeout(timeoutId)
    }
  }
  return null
}

export function elementPosition(el: OverpassElement): { lat: number; lon: number } | null {
  const lat = el.lat ?? el.center?.lat
  const lon = el.lon ?? el.center?.lon
  if (typeof lat !== 'number' || typeof lon !== 'number') return null
  return { lat, lon }
}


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
  // Nodes only (like the static catalogue): far cheaper for overloaded public servers.
  return `[out:json][timeout:20];
(
  node["amenity"~"^(cafe|restaurant|fast_food|pub|bar|biergarten|food_court)$"](around:1800,${line});
  node["shop"~"^(bakery|bicycle)$"](around:2200,${line});
  node["amenity"="bicycle_rental"](around:2200,${line});
  node["amenity"~"^(drinking_water|fountain)$"](around:600,${line});
  node["man_made"="water_well"](around:600,${line});
  node["natural"~"^(spring|peak)$"](around:2500,${line});
  node["tourism"="viewpoint"](around:2500,${line});
  node["railway"~"^(station|halt)$"](around:1800,${line});
);
out tags 3000;`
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

