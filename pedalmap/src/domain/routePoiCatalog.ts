import type { LatLng, RouteGeometry } from '@/domain/types'
import {
  closestPointOnSegment,
  cumulativeDistances,
  distanceToSegment,
  haversineMeters,
} from '@/lib/routeGeometry'

export const ROUTE_POI_CATEGORIES = [
  'water',
  'food',
  'bike_service',
  'viewpoint',
  'rail_station',
] as const

export type RoutePoiCategory = (typeof ROUTE_POI_CATEGORIES)[number]

export interface RoutePoiCatalogRecord {
  id: string
  osmType: 'node' | 'way' | 'relation'
  osmId: number
  name: string
  category: RoutePoiCategory
  subtype: string
  label: string
  lat: number
  lon: number
  osmUrl: string
}

export interface RoutePoi extends Omit<RoutePoiCatalogRecord, 'lat' | 'lon'> {
  position: LatLng
  distanceAlongRouteMeters: number
  /** Straight-line distance from the route geometry, not a navigable detour. */
  distanceFromRouteMeters: number
}

export const ROUTE_POI_CATEGORY_LABELS: Record<RoutePoiCategory, string> = {
  water: 'Fuentes',
  food: 'Comer y beber',
  bike_service: 'Tiendas y alquiler',
  viewpoint: 'Miradores y cimas',
  rail_station: 'Estaciones',
}

const MAX_DISTANCE_FROM_ROUTE_METERS: Record<RoutePoiCategory, number> = {
  water: 600,
  food: 1800,
  bike_service: 2200,
  viewpoint: 2500,
  rail_station: 1800,
}

// The spatial index is deliberately coarse: exact distance is still calculated
// against candidate route segments, but we avoid comparing every POI with every
// vertex in a detailed GPX/Valhalla polyline.
const MAX_SEARCH_DISTANCE_METERS = 2500
const ROUTE_SAMPLE_STEP_METERS = 40
const GRID_CELL_DEGREES = 0.025

interface IndexedRouteSegment {
  start: LatLng
  end: LatLng
  startDistanceMeters: number
}

function gridCellKey(lonCell: number, latCell: number): string {
  return `${lonCell},${latCell}`
}

function buildSampledRouteSegments(
  coords: LatLng[],
  cumulative: number[],
): IndexedRouteSegment[] {
  const totalDistance = cumulative[cumulative.length - 1] ?? 0
  if (totalDistance <= 0 || coords.length < 2) return []

  const segments: IndexedRouteSegment[] = []
  let sourceSegmentIndex = 1
  let previousPosition = coords[0]
  let previousDistance = 0

  for (
    let targetDistance = ROUTE_SAMPLE_STEP_METERS;
    targetDistance < totalDistance;
    targetDistance += ROUTE_SAMPLE_STEP_METERS
  ) {
    while (
      sourceSegmentIndex < cumulative.length - 1 &&
      cumulative[sourceSegmentIndex] < targetDistance
    ) {
      sourceSegmentIndex += 1
    }

    const segmentStartDistance = cumulative[sourceSegmentIndex - 1]
    const segmentLength = cumulative[sourceSegmentIndex] - segmentStartDistance
    if (!(segmentLength > 0)) continue

    const fraction = (targetDistance - segmentStartDistance) / segmentLength
    const sourceStart = coords[sourceSegmentIndex - 1]
    const sourceEnd = coords[sourceSegmentIndex]
    const position = {
      lat: sourceStart.lat + (sourceEnd.lat - sourceStart.lat) * fraction,
      lng: sourceStart.lng + (sourceEnd.lng - sourceStart.lng) * fraction,
    }

    segments.push({
      start: previousPosition,
      end: position,
      startDistanceMeters: previousDistance,
    })
    previousPosition = position
    previousDistance = targetDistance
  }

  const finalPosition = coords[coords.length - 1]
  if (haversineMeters(previousPosition, finalPosition) > 0) {
    segments.push({
      start: previousPosition,
      end: finalPosition,
      startDistanceMeters: previousDistance,
    })
  }

  return segments
}

function indexRouteSegments(
  segments: IndexedRouteSegment[],
  maxAbsLatitude: number,
): Map<string, number[]> {
  const grid = new Map<string, number[]>()
  const latitudePadding = MAX_SEARCH_DISTANCE_METERS / 110_900
  const longitudeScale = Math.max(
    0.1,
    Math.cos((Math.min(85, maxAbsLatitude + latitudePadding) * Math.PI) / 180),
  )
  const longitudePadding = MAX_SEARCH_DISTANCE_METERS / (111_000 * longitudeScale)

  for (let index = 0; index < segments.length; index += 1) {
    const segment = segments[index]
    const minLonCell = Math.floor((Math.min(segment.start.lng, segment.end.lng) - longitudePadding) / GRID_CELL_DEGREES)
    const maxLonCell = Math.floor((Math.max(segment.start.lng, segment.end.lng) + longitudePadding) / GRID_CELL_DEGREES)
    const minLatCell = Math.floor((Math.min(segment.start.lat, segment.end.lat) - latitudePadding) / GRID_CELL_DEGREES)
    const maxLatCell = Math.floor((Math.max(segment.start.lat, segment.end.lat) + latitudePadding) / GRID_CELL_DEGREES)

    for (let lonCell = minLonCell; lonCell <= maxLonCell; lonCell += 1) {
      for (let latCell = minLatCell; latCell <= maxLatCell; latCell += 1) {
        const key = gridCellKey(lonCell, latCell)
        const entries = grid.get(key)
        if (entries) entries.push(index)
        else grid.set(key, [index])
      }
    }
  }

  return grid
}

function routeBounds(geometry: RouteGeometry): {
  minLat: number
  maxLat: number
  minLon: number
  maxLon: number
  maxAbsLatitude: number
} | null {
  let minLat = Infinity
  let maxLat = -Infinity
  let minLon = Infinity
  let maxLon = -Infinity
  let maxAbsLatitude = 0

  for (const [lon, lat] of geometry.coordinates) {
    if (!Number.isFinite(lon) || !Number.isFinite(lat) || Math.abs(lon) > 180 || Math.abs(lat) > 90) {
      continue
    }
    minLat = Math.min(minLat, lat)
    maxLat = Math.max(maxLat, lat)
    minLon = Math.min(minLon, lon)
    maxLon = Math.max(maxLon, lon)
    maxAbsLatitude = Math.max(maxAbsLatitude, Math.abs(lat))
  }

  if (!Number.isFinite(minLat)) return null
  return { minLat, maxLat, minLon, maxLon, maxAbsLatitude }
}

export function buildRoutePoisAlongRoute(
  geometry: RouteGeometry,
  records: RoutePoiCatalogRecord[],
  maxResults = 300,
): RoutePoi[] {
  if (geometry.coordinates.length < 2 || !records.length || maxResults <= 0) return []

  const bounds = routeBounds(geometry)
  if (!bounds) return []

  const coords = geometry.coordinates
    .filter(([lon, lat]) =>
      Number.isFinite(lon) &&
      Number.isFinite(lat) &&
      Math.abs(lon) <= 180 &&
      Math.abs(lat) <= 90,
    )
    .map(([lon, lat]) => ({ lat, lng: lon }))

  if (coords.length < 2) return []

  const cumulative = cumulativeDistances(coords)
  const segments = buildSampledRouteSegments(coords, cumulative)
  if (!segments.length) return []

  const spatialIndex = indexRouteSegments(segments, bounds.maxAbsLatitude)
  const projected: RoutePoi[] = []

  for (const record of records) {
    if (
      !Number.isFinite(record.lat) ||
      !Number.isFinite(record.lon) ||
      Math.abs(record.lat) > 90 ||
      Math.abs(record.lon) > 180
    ) continue

    // Fast route-wide rejection prevents even looking up grid cells for distant POIs.
    const latitudePadding = MAX_SEARCH_DISTANCE_METERS / 110_900
    const longitudeScale = Math.max(
      0.1,
      Math.cos((Math.min(85, Math.abs(record.lat) + latitudePadding) * Math.PI) / 180),
    )
    const longitudePadding = MAX_SEARCH_DISTANCE_METERS / (111_000 * longitudeScale)
    if (
      record.lat < bounds.minLat - latitudePadding ||
      record.lat > bounds.maxLat + latitudePadding ||
      record.lon < bounds.minLon - longitudePadding ||
      record.lon > bounds.maxLon + longitudePadding
    ) continue

    const position = { lat: record.lat, lng: record.lon }
    const key = gridCellKey(
      Math.floor(record.lon / GRID_CELL_DEGREES),
      Math.floor(record.lat / GRID_CELL_DEGREES),
    )
    const candidates = spatialIndex.get(key)
    if (!candidates?.length) continue

    let bestDistance = Infinity
    let bestAlong = 0

    for (const segmentIndex of candidates) {
      const segment = segments[segmentIndex]
      const distance = distanceToSegment(position, segment.start, segment.end)
      if (distance >= bestDistance) continue

      const projectedPoint = closestPointOnSegment(position, segment.start, segment.end)
      bestDistance = distance
      bestAlong = segment.startDistanceMeters + haversineMeters(segment.start, projectedPoint)
    }

    if (bestDistance > MAX_DISTANCE_FROM_ROUTE_METERS[record.category]) continue

    projected.push({
      ...record,
      position,
      distanceAlongRouteMeters: Math.round(bestAlong),
      distanceFromRouteMeters: Math.round(bestDistance),
    })
  }

  // Keep all categories independent: a nearby railway station must not hide a café.
  const unique = new Map<string, RoutePoi>()
  for (const poi of projected) {
    const key = `${poi.category}:${poi.id}`
    const current = unique.get(key)
    if (!current || poi.distanceFromRouteMeters < current.distanceFromRouteMeters) {
      unique.set(key, poi)
    }
  }

  return spreadPoisAlongRoute([...unique.values()], maxResults, cumulative.at(-1) ?? 0)
}

/** Categorías más útiles en ruta primero cuando un tramo tiene más puntos de los que caben. */
const CATEGORY_PRIORITY: Record<RoutePoiCategory, number> = {
  water: 0,
  food: 1,
  bike_service: 2,
  viewpoint: 3,
  rail_station: 4,
}

/**
 * Elige como mucho `maxResults` puntos repartidos por TODA la ruta, no los primeros.
 * Divide la ruta en tramos iguales y va cogiendo por turnos un punto de cada tramo
 * (variando la categoría y empezando por el más cercano a la ruta), de modo que una
 * salida urbana con cientos de bares en el primer kilómetro no oculta las fuentes
 * del resto del recorrido. Devuelve los puntos ordenados por distancia en ruta.
 */
export function spreadPoisAlongRoute(
  pois: RoutePoi[],
  maxResults: number,
  routeLengthMeters?: number,
): RoutePoi[] {
  if (maxResults <= 0 || !pois.length) return []
  const byAlong = (a: RoutePoi, b: RoutePoi) =>
    a.distanceAlongRouteMeters - b.distanceAlongRouteMeters ||
    a.distanceFromRouteMeters - b.distanceFromRouteMeters
  if (pois.length <= maxResults) return pois.slice().sort(byAlong)

  const length = Math.max(
    1,
    routeLengthMeters && routeLengthMeters > 0
      ? routeLengthMeters
      : Math.max(...pois.map((poi) => poi.distanceAlongRouteMeters)),
  )
  const bucketCount = Math.max(1, Math.min(maxResults, Math.ceil(length / 1000)))
  const bucketSize = length / bucketCount

  // Cada tramo: una cola por categoría, ordenada por cercanía a la ruta.
  const buckets: RoutePoi[][][] = Array.from({ length: bucketCount }, () => [])
  const grouped = new Map<string, RoutePoi[]>()
  for (const poi of pois) {
    const index = Math.min(bucketCount - 1, Math.max(0, Math.floor(poi.distanceAlongRouteMeters / bucketSize)))
    const key = `${index}:${poi.category}`
    const list = grouped.get(key)
    if (list) list.push(poi)
    else grouped.set(key, [poi])
  }
  for (const [key, list] of grouped) {
    const index = Number(key.split(':')[0])
    list.sort((a, b) => a.distanceFromRouteMeters - b.distanceFromRouteMeters || a.distanceAlongRouteMeters - b.distanceAlongRouteMeters)
    buckets[index].push(list)
  }
  for (const bucket of buckets) {
    bucket.sort((a, b) => CATEGORY_PRIORITY[a[0].category] - CATEGORY_PRIORITY[b[0].category])
  }

  const picked: RoutePoi[] = []
  const cursor = buckets.map(() => 0)
  let progress = true
  while (picked.length < maxResults && progress) {
    progress = false
    for (let i = 0; i < bucketCount && picked.length < maxResults; i += 1) {
      const queues = buckets[i]
      for (let tries = 0; tries < queues.length; tries += 1) {
        const queue = queues[cursor[i] % queues.length]
        cursor[i] += 1
        const next = queue.shift()
        if (next) {
          picked.push(next)
          progress = true
          break
        }
      }
    }
  }
  return picked.sort(byAlong)
}
