/**
 * Mapa sin conexión (app Android): descarga las teselas de la zona de una ruta para que el
 * service worker de teselas (sw-tiles.js) las guarde. Sin conexión, el mapa las lee de ahí.
 */
import type { RouteGeometry } from '@/domain/types'
import { loadMapStyleSpec } from '@/lib/mapTiles'
import { MAP_TERRAIN_TILEJSON } from '@/lib/map3d'

const KEY = 'pm_offline_routes'
const MAX_TILES = 2500

export function offlineRouteIds(): string[] {
  try {
    return JSON.parse(localStorage.getItem(KEY) || '[]') as string[]
  } catch {
    return []
  }
}

function markOffline(id: string) {
  try {
    const ids = new Set(offlineRouteIds())
    ids.add(id)
    localStorage.setItem(KEY, JSON.stringify([...ids].slice(-50)))
  } catch {
    /* ignore */
  }
}

const lon2x = (lon: number, z: number) => Math.floor(((lon + 180) / 360) * 2 ** z)
const lat2y = (lat: number, z: number) => {
  const r = (lat * Math.PI) / 180
  return Math.floor(((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2) * 2 ** z)
}

/** Teselas que cubren la caja (con margen) de la ruta, de zMin a zMax. */
export function tilesForGeometry(geometry: RouteGeometry, zMin: number, zMax: number, marginKm = 1.5) {
  const xs = geometry.coordinates.map((c) => c[0])
  const ys = geometry.coordinates.map((c) => c[1])
  const dLat = marginKm / 111
  const midLat = (Math.min(...ys) + Math.max(...ys)) / 2
  const dLon = marginKm / (111 * Math.max(0.2, Math.cos((midLat * Math.PI) / 180)))
  const west = Math.min(...xs) - dLon
  const east = Math.max(...xs) + dLon
  const south = Math.min(...ys) - dLat
  const north = Math.max(...ys) + dLat
  const out: Array<[number, number, number]> = []
  for (let z = zMin; z <= zMax; z++) {
    for (let x = lon2x(west, z); x <= lon2x(east, z); x++) {
      for (let y = lat2y(north, z); y <= lat2y(south, z); y++) out.push([z, x, y])
    }
  }
  return out
}

async function tileTemplate(tilejsonUrl: string): Promise<string | null> {
  try {
    const j = (await fetch(tilejsonUrl).then((r) => r.json())) as { tiles?: string[] }
    return j.tiles?.[0] ?? null
  } catch {
    return null
  }
}

export async function downloadRouteForOffline(
  routeId: string,
  geometry: RouteGeometry,
  onProgress: (done: number, total: number) => void,
): Promise<{ ok: boolean; total: number }> {
  const style = (await loadMapStyleSpec().catch(() => null)) as {
    sources?: Record<string, { url?: string }>
    glyphs?: string
    sprite?: string
  } | null
  const vectorUrl = Object.values(style?.sources ?? {}).find((s) => s?.url?.includes('openfreemap'))?.url
  const [vectorTpl, demTpl] = await Promise.all([
    vectorUrl ? tileTemplate(vectorUrl) : Promise.resolve(null),
    tileTemplate(MAP_TERRAIN_TILEJSON),
  ])
  const urls: string[] = []
  if (vectorTpl) {
    for (const [z, x, y] of tilesForGeometry(geometry, 6, 14)) {
      urls.push(vectorTpl.replace('{z}', String(z)).replace('{x}', String(x)).replace('{y}', String(y)))
    }
  }
  if (demTpl) {
    for (const [z, x, y] of tilesForGeometry(geometry, 6, 12)) {
      urls.push(demTpl.replace('{z}', String(z)).replace('{x}', String(x)).replace('{y}', String(y)))
    }
  }
  const list = urls.slice(0, MAX_TILES)
  let done = 0
  let failed = 0
  onProgress(0, list.length)
  const queue = [...list]
  await Promise.all(
    Array.from({ length: 6 }, async () => {
      for (let u = queue.shift(); u; u = queue.shift()) {
        try {
          const r = await fetch(u)
          if (!r.ok) failed++
        } catch {
          failed++
        }
        onProgress(++done, list.length)
      }
    }),
  )
  const ok = list.length > 0 && failed < list.length * 0.2
  if (ok) markOffline(routeId)
  return { ok, total: list.length }
}
