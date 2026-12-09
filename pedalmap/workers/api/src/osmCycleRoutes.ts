import type { Env } from './types'
import { json } from './types'

/**
 * Rutas ciclistas señalizadas de OpenStreetMap (relaciones route=bicycle|mtb):
 * EuroVelo, Vías Verdes, anillos ciclistas, rutas BTT…
 * Datos © OpenStreetMap contributors bajo ODbL (uso comercial permitido con atribución).
 * Sustituye a las teselas/API de Waymarked Trails, que desde 2026 solo permiten uso
 * no comercial y de código abierto.
 */

const OVERPASS_UPSTREAMS = [
  'https://overpass.openstreetmap.fr/api/interpreter',
  'https://overpass-api.de/api/interpreter',
]
const USER_AGENT = 'PedalMap/1.0 (+https://pedalmap.es; cycle routes)'
const FETCH_TIMEOUT_MS = 20_000
const CACHE_SECONDS = 7 * 24 * 3600
export const OSM_ATTRIBUTION = '© OpenStreetMap contributors (ODbL)'
/** Celda de la capa del mapa (grados). */
export const CELL_DEG = 0.25

type OverpassElement = {
  type: string
  id: number
  tags?: Record<string, string>
  bounds?: { minlat: number; minlon: number; maxlat: number; maxlon: number }
  members?: Array<{ type: string; ref: number; role?: string; geometry?: Array<{ lat: number; lon: number }> }>
}

export type CycleRouteSummary = {
  id: number
  name: string
  ref: string | null
  network: 'icn' | 'ncn' | 'rcn' | 'lcn' | null
  kind: 'bicycle' | 'mtb'
  distanceKm: number | null
  bbox: [number, number, number, number] | null
  /** km desde el usuario hasta el borde más cercano de la ruta. */
  awayKm: number | null
}

const NETWORK_RANK: Record<string, number> = { icn: 0, ncn: 1, rcn: 2, lcn: 3 }

async function overpass(query: string): Promise<{ elements: OverpassElement[] } | null> {
  for (const upstream of OVERPASS_UPSTREAMS) {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS)
    try {
      const res = await fetch(upstream, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'User-Agent': USER_AGENT },
        body: 'data=' + encodeURIComponent(query),
        signal: controller.signal,
      })
      if (!res.ok) continue
      const data = (await res.json()) as { elements?: OverpassElement[] }
      return { elements: Array.isArray(data.elements) ? data.elements : [] }
    } catch {
      // siguiente servidor
    } finally {
      clearTimeout(timer)
    }
  }
  return null
}

async function cached(key: string, build: () => Promise<Response>): Promise<Response> {
  const cacheKey = `https://pedalmap.es/__osm-cycle/${key}`
  const hit = await caches.default.match(cacheKey)
  if (hit) return hit
  const res = await build()
  if (res.status === 200) {
    const copy = new Response(res.clone().body, res)
    copy.headers.set('Cache-Control', `public, max-age=${CACHE_SECONDS}`)
    await caches.default.put(cacheKey, copy)
  }
  return res
}

function km(aLat: number, aLon: number, bLat: number, bLon: number): number {
  const r = 6371
  const dLat = ((bLat - aLat) * Math.PI) / 180
  const dLon = ((bLon - aLon) * Math.PI) / 180
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((aLat * Math.PI) / 180) * Math.cos((bLat * Math.PI) / 180) * Math.sin(dLon / 2) ** 2
  return 2 * r * Math.asin(Math.sqrt(h))
}

/** Distancia (km) de un punto al rectángulo [s,w,n,e]; 0 si está dentro. */
export function distanceToBboxKm(lat: number, lon: number, bbox: [number, number, number, number]): number {
  const [s, w, n, e] = bbox
  const cLat = Math.min(Math.max(lat, s), n)
  const cLon = Math.min(Math.max(lon, w), e)
  return km(lat, lon, cLat, cLon)
}

function parseDistanceTag(value: string | undefined): number | null {
  if (!value) return null
  const n = Number.parseFloat(value.replace(',', '.'))
  if (!Number.isFinite(n) || n <= 0) return null
  return /mi/i.test(value) ? n * 1.609 : n
}

export function summarizeRelations(elements: OverpassElement[], lat: number, lon: number): CycleRouteSummary[] {
  const rows: CycleRouteSummary[] = []
  for (const el of elements) {
    if (el.type !== 'relation') continue
    const tags = el.tags ?? {}
    const name = tags.name?.trim() || tags['name:es']?.trim()
    if (!name) continue
    const bbox: CycleRouteSummary['bbox'] = el.bounds
      ? [el.bounds.minlat, el.bounds.minlon, el.bounds.maxlat, el.bounds.maxlon]
      : null
    const net = tags.network as CycleRouteSummary['network']
    rows.push({
      id: el.id,
      name,
      ref: tags.ref ?? null,
      network: net && net in NETWORK_RANK ? net : null,
      kind: tags.route === 'mtb' ? 'mtb' : 'bicycle',
      distanceKm: parseDistanceTag(tags.distance),
      bbox,
      awayKm: bbox ? Math.round(distanceToBboxKm(lat, lon, bbox) * 10) / 10 : null,
    })
  }
  // Primero las que pasan cerca; a igual distancia, las de red más importante.
  return rows.sort(
    (a, b) =>
      (a.awayKm ?? 99) - (b.awayKm ?? 99) ||
      (NETWORK_RANK[a.network ?? ''] ?? 4) - (NETWORK_RANK[b.network ?? ''] ?? 4),
  )
}

/** Une los tramos de la relación en una polilínea ordenada (codicioso por extremos). */
export function chainWays(ways: Array<Array<[number, number]>>): Array<[number, number]> {
  const pool = ways.filter((w) => w.length >= 2).map((w) => [...w])
  if (!pool.length) return []
  const line = pool.shift()!
  const near = (a: [number, number], b: [number, number]) =>
    Math.abs(a[0] - b[0]) < 1e-5 && Math.abs(a[1] - b[1]) < 1e-5
  let progressed = true
  while (pool.length && progressed) {
    progressed = false
    const head = line[0]
    const tail = line[line.length - 1]
    for (let i = 0; i < pool.length; i += 1) {
      const w = pool[i]
      if (near(tail, w[0])) line.push(...w.slice(1))
      else if (near(tail, w[w.length - 1])) line.push(...w.reverse().slice(1))
      else if (near(head, w[w.length - 1])) line.unshift(...w.slice(0, -1))
      else if (near(head, w[0])) line.unshift(...w.reverse().slice(0, -1))
      else continue
      pool.splice(i, 1)
      progressed = true
      break
    }
  }
  return line
}

function round5(n: number): number {
  return Math.round(n * 1e5) / 1e5
}

function memberWays(el: OverpassElement): Array<Array<[number, number]>> {
  return (el.members ?? [])
    .filter((m) => m.type === 'way' && Array.isArray(m.geometry) && m.geometry.length >= 2)
    .filter((m) => !/platform|stop|information/.test(m.role ?? ''))
    .map((m) => m.geometry!.map((g) => [round5(g.lon), round5(g.lat)] as [number, number]))
}

function lineLengthKm(line: Array<[number, number]>): number {
  let total = 0
  for (let i = 1; i < line.length; i += 1) total += km(line[i - 1][1], line[i - 1][0], line[i][1], line[i][0])
  return total
}

/** GET /osm/cycle-routes/nearby?lat=&lon=&radiusKm= */
export async function handleCycleRoutesNearby(request: Request, _env: Env): Promise<Response> {
  const url = new URL(request.url)
  const lat = Number(url.searchParams.get('lat'))
  const lon = Number(url.searchParams.get('lon'))
  const radiusKm = Math.min(40, Math.max(3, Number(url.searchParams.get('radiusKm') || 20)))
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) {
    return json({ error: 'lat/lon required' }, 400)
  }
  // Rejilla de ~2 km para compartir caché entre usuarios cercanos.
  const gLat = Math.round(lat * 50) / 50
  const gLon = Math.round(lon * 50) / 50
  return cached(`nearby/${gLat},${gLon},${radiusKm}`, async () => {
    const q = `[out:json][timeout:25];relation["type"="route"]["route"~"^(bicycle|mtb)$"]["name"](around:${Math.round(
      radiusKm * 1000,
    )},${gLat},${gLon});out tags bb 80;`
    const data = await overpass(q)
    if (!data) return json({ routes: [], degraded: true, attribution: OSM_ATTRIBUTION }, 503)
    return json({ routes: summarizeRelations(data.elements, gLat, gLon).slice(0, 30), attribution: OSM_ATTRIBUTION })
  })
}

/** GET /osm/cycle-routes/:id/geometry → polilínea [lon,lat] ordenada para el planificador. */
export async function handleCycleRouteGeometry(id: number, _env: Env): Promise<Response> {
  if (!Number.isInteger(id) || id <= 0) return json({ error: 'invalid id' }, 400)
  return cached(`geometry/${id}`, async () => {
    const data = await overpass(`[out:json][timeout:25];relation(${id});out tags geom;`)
    if (!data) return json({ error: 'upstream_unavailable' }, 503)
    const rel = data.elements.find((e) => e.type === 'relation')
    if (!rel) return json({ error: 'not_found' }, 404)
    const ways = memberWays(rel)
    const line = chainWays(ways)
    if (line.length < 2) return json({ error: 'no_geometry' }, 404)
    return json({
      id,
      name: rel.tags?.name ?? 'Ruta ciclista',
      kind: rel.tags?.route === 'mtb' ? 'mtb' : 'bicycle',
      coordinates: line,
      distanceKm: Math.round(lineLengthKm(line) * 10) / 10,
      /** true si los tramos no encadenan en una sola línea (ruta con huecos o ramales). */
      partial: ways.length > 1 && lineLengthKm(line) < 0.8 * ways.reduce((s, w) => s + lineLengthKm(w), 0),
      attribution: OSM_ATTRIBUTION,
    })
  })
}

/** GET /osm/cycle-routes/cell?lat=&lon= → GeoJSON de la celda (capa «Red ciclista» del mapa). */
export async function handleCycleRoutesCell(request: Request, _env: Env): Promise<Response> {
  const url = new URL(request.url)
  const lat = Number(url.searchParams.get('lat'))
  const lon = Number(url.searchParams.get('lon'))
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) return json({ error: 'lat/lon required' }, 400)
  const s = Math.floor(lat / CELL_DEG) * CELL_DEG
  const w = Math.floor(lon / CELL_DEG) * CELL_DEG
  const n = s + CELL_DEG
  const e = w + CELL_DEG
  const key = `cell/${s.toFixed(2)},${w.toFixed(2)}`
  return cached(key, async () => {
    const bbox = `${s},${w},${n},${e}`
    const data = await overpass(
      `[out:json][timeout:25];relation["type"="route"]["route"~"^(bicycle|mtb)$"](${bbox});out tags geom(${bbox});`,
    )
    if (!data) return json({ type: 'FeatureCollection', features: [], degraded: true }, 503)
    const features = data.elements
      .filter((el) => el.type === 'relation')
      .map((el) => ({
        type: 'Feature' as const,
        properties: {
          id: el.id,
          name: el.tags?.name ?? null,
          network: el.tags?.network ?? null,
          kind: el.tags?.route === 'mtb' ? 'mtb' : 'bicycle',
        },
        geometry: { type: 'MultiLineString' as const, coordinates: memberWays(el) },
      }))
      .filter((f) => f.geometry.coordinates.length > 0)
    return json({ type: 'FeatureCollection', features, attribution: OSM_ATTRIBUTION })
  })
}
