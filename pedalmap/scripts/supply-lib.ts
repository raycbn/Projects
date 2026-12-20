/**
 * S14 · Lógica pura del generador de páginas de avituallamiento por provincia
 * (`scripts/build-supply-pages.ts`). Sin E/S, para poder probarla.
 */
import {
  SUPPLY_LIST_SUBTYPES,
  SUPPLY_SUBTYPES,
  type SupplyCategory,
  type SupplyCounts,
  type SupplyItem,
} from '../src/content/supplyPages'

export type Ring = Array<[number, number]>
/** Polígono = anillo exterior + huecos. */
export type Polygon = Ring[]

export type Area = {
  id: string
  name?: string
  polygons: Polygon[]
  bbox: [number, number, number, number]
}

export type CatalogItem = {
  id: string
  name: string
  category: string
  subtype: string
  /** Etiqueta genérica del catálogo; si `name` es igual, el punto no tiene nombre en OSM. */
  label?: string
  lat: number
  lon: number
  osmUrl: string
}

/** Rayo hacia el este (par/impar) sobre un anillo. */
function inRing(lon: number, lat: number, ring: Ring): boolean {
  let inside = false
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i]
    const [xj, yj] = ring[j]
    if (yi > lat !== yj > lat && lon < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) inside = !inside
  }
  return inside
}

export function inPolygon(lon: number, lat: number, polygon: Polygon): boolean {
  if (polygon.length === 0 || !inRing(lon, lat, polygon[0])) return false
  for (let h = 1; h < polygon.length; h++) if (inRing(lon, lat, polygon[h])) return false
  return true
}

export function inArea(lon: number, lat: number, area: Area): boolean {
  const [w, s, e, n] = area.bbox
  if (lon < w || lon > e || lat < s || lat > n) return false
  return area.polygons.some((p) => inPolygon(lon, lat, p))
}

export function bboxOf(polygons: Polygon[]): [number, number, number, number] {
  let w = Infinity
  let s = Infinity
  let e = -Infinity
  let n = -Infinity
  for (const poly of polygons)
    for (const [x, y] of poly[0] ?? []) {
      if (x < w) w = x
      if (x > e) e = x
      if (y < s) s = y
      if (y > n) n = y
    }
  return [w, s, e, n]
}

/** Distancia aproximada (grados, con corrección de longitud) al borde exterior más cercano. */
function nearestEdgeDistance(lon: number, lat: number, area: Area): number {
  const k = Math.cos((lat * Math.PI) / 180)
  let best = Infinity
  for (const poly of area.polygons) {
    const ring = poly[0] ?? []
    for (let i = 1; i < ring.length; i++) {
      const ax = (ring[i - 1][0] - lon) * k
      const ay = ring[i - 1][1] - lat
      const bx = (ring[i][0] - lon) * k
      const by = ring[i][1] - lat
      const dx = bx - ax
      const dy = by - ay
      const len = dx * dx + dy * dy
      const t = len === 0 ? 0 : Math.max(0, Math.min(1, -(ax * dx + ay * dy) / len))
      const d = (ax + t * dx) ** 2 + (ay + t * dy) ** 2
      if (d < best) best = d
    }
  }
  return Math.sqrt(best)
}

/**
 * Área que contiene el punto. Si ninguna lo contiene (los límites simplificados recortan
 * algo de costa), la más cercana entre `fallback` siempre que esté a menos de `maxDeg`
 * (~500 m por defecto); si no, null (p. ej. puntos de Portugal o Francia en los extractos).
 */
export function locate(
  lon: number,
  lat: number,
  areas: readonly Area[],
  fallback: readonly Area[] = [],
  maxDeg = 0.005,
): Area | null {
  for (const area of areas) if (inArea(lon, lat, area)) return area
  let best: Area | null = null
  let bestD = maxDeg
  for (const area of fallback) {
    const d = nearestEdgeDistance(lon, lat, area)
    if (d <= bestD) {
      bestD = d
      best = area
    }
  }
  return best
}

export function emptyCounts(): SupplyCounts {
  const out = {} as SupplyCounts
  for (const cat of Object.keys(SUPPLY_SUBTYPES) as SupplyCategory[]) {
    out[cat] = Object.fromEntries(SUPPLY_SUBTYPES[cat].map((s) => [s, 0]))
  }
  return out
}

export function isSupplyItem(item: CatalogItem): item is CatalogItem & { category: SupplyCategory } {
  const subs = (SUPPLY_SUBTYPES as Record<string, readonly string[]>)[item.category]
  return Boolean(subs && subs.includes(item.subtype))
}

/** Nombre útil para listar: no vacío, no un código ni una etiqueta genérica. */
export function isListableName(name: string, label?: string): boolean {
  const n = name.trim()
  if (label && n === label.trim()) return false
  if (n.length < 3 || n.length > 80) return false
  if (!/\p{L}/u.test(n)) return false
  return !/^(fuente( de agua)?( potable)?|font|fonte|bar|cafeter[ií]a|restaurante|panader[ií]a|tienda( de bicicletas)?|alquiler de bicicletas|agua( potable)?|water|drinking water)$/i.test(n)
}

/**
 * Se listan puntos de agua aunque no tengan nombre (casi ninguna fuente lo tiene: se
 * identifican por su municipio); comida y tiendas solo con nombre propio.
 */
export function isListable(item: CatalogItem): boolean {
  const subs = (SUPPLY_LIST_SUBTYPES as Record<string, readonly string[]>)[item.category]
  if (!subs || !subs.includes(item.subtype)) return false
  return item.category === 'water' || isListableName(item.name, item.label)
}

/**
 * Elige hasta `max` puntos repartidos por la provincia: rejilla de `grid`×`grid` sobre la
 * caja y una ronda por celda (en cada celda, por id OSM), para no listar solo la capital.
 * Determinista: mismo catálogo → misma página.
 */
export function pickSpread<T extends { lat: number; lon: number; id: string }>(
  items: readonly T[],
  max: number,
  bbox: [number, number, number, number],
  grid = 5,
): T[] {
  if (items.length <= max) return [...items].sort(byId)
  const [w, s, e, n] = bbox
  const cells = new Map<number, T[]>()
  for (const it of items) {
    const cx = Math.min(grid - 1, Math.max(0, Math.floor(((it.lon - w) / (e - w || 1)) * grid)))
    const cy = Math.min(grid - 1, Math.max(0, Math.floor(((it.lat - s) / (n - s || 1)) * grid)))
    const key = cy * grid + cx
    const list = cells.get(key)
    if (list) list.push(it)
    else cells.set(key, [it])
  }
  const queues = [...cells.entries()].sort((a, b) => a[0] - b[0]).map(([, list]) => list.sort(byId))
  const out: T[] = []
  for (let round = 0; out.length < max; round++) {
    let added = false
    for (const q of queues) {
      if (round < q.length && out.length < max) {
        out.push(q[round])
        added = true
      }
    }
    if (!added) break
  }
  return out
}

function byId(a: { id: string }, b: { id: string }): number {
  return a.id < b.id ? -1 : a.id > b.id ? 1 : 0
}

export function round5(n: number): number {
  return Math.round(n * 1e5) / 1e5
}

export function toSupplyItem(item: CatalogItem, municipality: string | null): SupplyItem {
  return {
    name: isListableName(item.name, item.label) ? item.name.trim() : null,
    subtype: item.subtype,
    lat: round5(item.lat),
    lon: round5(item.lon),
    osmUrl: item.osmUrl,
    municipality,
  }
}
