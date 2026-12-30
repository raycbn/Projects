import type { ElevationPoint, LatLng, RouteDraft, RouteGeometry, RouteManeuver } from '@/domain/types'
import {
  buildStatsFromProfile,
  haversineMeters,
  normalizeCyclingElevationProfile,
  pathDistanceMeters,
} from '@/lib/stats'
import { t } from '@/i18n/i18n'

function escapeXml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;')
}

/** Cumulative distance (meters) at each coordinate, matching pathDistanceMeters' metric. */
function cumulativeDistances(coordinates: [number, number][]): number[] {
  const out: number[] = [0]
  for (let i = 1; i < coordinates.length; i += 1) {
    const [lngA, latA] = coordinates[i - 1]
    const [lngB, latB] = coordinates[i]
    out.push(out[i - 1] + haversineMeters({ lat: latA, lng: lngA }, { lat: latB, lng: lngB }))
  }
  return out
}

/**
 * Linear-interpolate elevation at a given distance along the route.
 *
 * The elevation profile is sampled every ~30-40 m (Valhalla elevation_interval)
 * while the geometry polyline has a point every few meters — the profile is
 * almost always much sparser than the coordinates. Pairing them by array
 * index (old behavior) leaves most trkpts near the end of a route with no
 * elevation at all once the profile array runs out. Distance-based lookup
 * fixes that regardless of how the two arrays are sized.
 */
function elevationAtDistance(profile: ElevationPoint[], distanceMeters: number): number | undefined {
  if (!profile.length) return undefined
  const first = profile[0]
  const last = profile[profile.length - 1]
  if (distanceMeters <= first.distanceMeters) return first.elevationMeters
  if (distanceMeters >= last.distanceMeters) return last.elevationMeters

  let lo = 0
  let hi = profile.length - 1
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1
    if (profile[mid].distanceMeters <= distanceMeters) lo = mid
    else hi = mid
  }
  const a = profile[lo]
  const b = profile[hi]
  const span = b.distanceMeters - a.distanceMeters
  if (span <= 0) return a.elevationMeters
  const t = (distanceMeters - a.distanceMeters) / span
  return a.elevationMeters + (b.elevationMeters - a.elevationMeters) * t
}

function exportManeuverPoints(
  title: string,
  coordinates: [number, number][],
  distances: number[],
  maneuvers: RouteManeuver[] | undefined,
  elevationProfile: ElevationPoint[],
): string {
  const valid = (maneuvers ?? [])
    .filter((maneuver) =>
      maneuver.instruction.trim().length > 0 &&
      Number.isFinite(maneuver.position.lat) &&
      Number.isFinite(maneuver.position.lng) &&
      Math.abs(maneuver.position.lat) <= 90 &&
      Math.abs(maneuver.position.lng) <= 180 &&
      Number.isFinite(maneuver.distanceMeters) &&
      maneuver.distanceMeters >= 0 &&
      maneuver.distanceMeters <= (distances[distances.length - 1] ?? 0) + 100,
    )
    .sort((a, b) => a.distanceMeters - b.distanceMeters)
    .slice(0, 250)

  if (!valid.length || coordinates.length < 2) return ''

  // Keep the full route geometry in <rte> as well as <trk>. Sparse rtepts can
  // cause some GPS devices to reconstruct a straight-line route between turns.
  const labelsByIndex = new Map<number, RouteManeuver[]>()
  let nearestIndex = 0
  for (const maneuver of valid) {
    while (
      nearestIndex + 1 < distances.length &&
      Math.abs(distances[nearestIndex + 1] - maneuver.distanceMeters) <=
        Math.abs(distances[nearestIndex] - maneuver.distanceMeters)
    ) {
      nearestIndex += 1
    }
    if (Math.abs(distances[nearestIndex] - maneuver.distanceMeters) > 80) continue
    const atPoint = labelsByIndex.get(nearestIndex) ?? []
    atPoint.push(maneuver)
    labelsByIndex.set(nearestIndex, atPoint)
  }

  if (!labelsByIndex.size) return ''

  const routePoints = coordinates.map(([lng, lat], index) => {
    const elevation = elevationAtDistance(elevationProfile, distances[index])
    const eleTag = elevation !== undefined && Number.isFinite(elevation)
      ? `<ele>${elevation.toFixed(1)}</ele>`
      : ''
    const pointManeuvers = labelsByIndex.get(index) ?? []
    const maneuverNames = pointManeuvers.map((maneuver) => {
      const sequence = valid.indexOf(maneuver) + 1
      return `${String(sequence).padStart(2, '0')}. ${maneuver.instruction.slice(0, 90)}`
    })
    const maneuverDescriptions = pointManeuvers.map((maneuver) => maneuver.instruction.slice(0, 180))
    const maneuverTags = pointManeuvers.length
      ? `<name>${escapeXml(maneuverNames.join(' · '))}</name><desc>${escapeXml(maneuverDescriptions.join(' | '))}</desc><type>${pointManeuvers.some((maneuver) => maneuver.type === 26) ? 'roundabout' : 'turn'}</type>`
      : ''
    return `<rtept lat="${lat}" lon="${lng}">${eleTag}${maneuverTags}</rtept>`
  })

  // GPX route points are portable navigation hints, not a guarantee of
  // vendor-specific FIT Course Point behaviour on every device.
  return `  <rte>\n    <name>${escapeXml(title)}</name>\n    ${routePoints.join('\n    ')}\n  </rte>\n`
}

export function exportRouteToGpx(
  route: Pick<RouteDraft, 'title' | 'description' | 'geometry' | 'elevationProfile'> & {
    maneuvers?: RouteManeuver[]
  },
): string {
  const coordinates = route.geometry.coordinates
  const distances = cumulativeDistances(coordinates)
  const points = coordinates.map(([lng, lat], index) => {
    const elev = elevationAtDistance(route.elevationProfile, distances[index])
    const eleTag = elev !== undefined && Number.isFinite(elev) ? `<ele>${elev.toFixed(1)}</ele>` : ''
    return `<trkpt lat="${lat}" lon="${lng}">${eleTag}</trkpt>`
  })
  const routePoints = exportManeuverPoints(
    route.title,
    coordinates,
    distances,
    route.maneuvers,
    route.elevationProfile,
  )

  return `<?xml version="1.0" encoding="UTF-8"?>
<gpx version="1.1" creator="PedalMap" xmlns="http://www.topografix.com/GPX/1/1">
  <metadata>
    <name>${escapeXml(route.title)}</name>
    ${route.description ? `<desc>${escapeXml(route.description)}</desc>` : ''}
  </metadata>
${routePoints}  <trk>
    <name>${escapeXml(route.title)}</name>
    <trkseg>
      ${points.join('\n      ')}
    </trkseg>
  </trk>
</gpx>
`
}

export interface ImportedGpx {
  name: string
  description?: string
  points: Array<LatLng & { elevationMeters?: number; time?: string }>
  geometry: RouteGeometry
  elevationProfile: ElevationPoint[]
  distanceMeters: number
}

/** ¿Es un TCX de Garmin (actividad o curso) en lugar de un GPX? */
export function isTcxDocument(doc: Document): boolean {
  return doc.documentElement?.localName === 'TrainingCenterDatabase'
}

/** Puntos de un TCX: `<Trackpoint>` con `<Position>`; los que no tienen posición (pausas, solo pulso) se saltan. */
function parseTcxTrackPoints(doc: Document): ImportedGpx['points'] {
  return [...doc.querySelectorAll('Trackpoint')].map((node) => {
    const lat = Number(node.querySelector('Position > LatitudeDegrees')?.textContent ?? Number.NaN)
    const lng = Number(node.querySelector('Position > LongitudeDegrees')?.textContent ?? Number.NaN)
    const ele = node.querySelector('AltitudeMeters')?.textContent
    const time = node.querySelector('Time')?.textContent ?? undefined
    return {
      lat,
      lng,
      elevationMeters: ele !== undefined && ele !== null && ele !== '' ? Number(ele) : undefined,
      time,
    }
  }).filter((p) => Number.isFinite(p.lat) && Number.isFinite(p.lng) && Math.abs(p.lat) <= 90 && Math.abs(p.lng) <= 180)
}

function parseTrackPoints(doc: Document): ImportedGpx['points'] {
  if (isTcxDocument(doc)) return parseTcxTrackPoints(doc)
  // A PedalMap GPX may carry the same full geometry as both <rte> and <trk>.
  // Prefer <trk> to avoid concatenating or distorting the imported geometry.
  const trackPoints = [...doc.querySelectorAll('trkpt')]
  const nodes = trackPoints.length ? trackPoints : [...doc.querySelectorAll('rtept')]
  return nodes.map((node) => {
    const lat = Number(node.getAttribute('lat'))
    const lng = Number(node.getAttribute('lon'))
    const ele = node.querySelector('ele')?.textContent
    const time = node.querySelector('time')?.textContent ?? undefined
    return {
      lat,
      lng,
      elevationMeters: ele !== undefined && ele !== null && ele !== '' ? Number(ele) : undefined,
      time,
    }
  }).filter((p) => Number.isFinite(p.lat) && Number.isFinite(p.lng))
}

export function parseGpx(xml: string): ImportedGpx {
  const doc = new DOMParser().parseFromString(xml, 'application/xml')
  if (doc.querySelector('parsererror')) {
    throw new Error('GPX inválido')
  }

  const points = parseTrackPoints(doc)
  if (points.length < 2) {
    throw new Error(t('err.gpxTooFew'))
  }

  const tcx = isTcxDocument(doc)
  const name =
    (tcx ? doc.querySelector('Course > Name')?.textContent?.trim() : undefined) ||
    doc.querySelector('trk > name')?.textContent?.trim() ||
    doc.querySelector('metadata > name')?.textContent?.trim() ||
    t('routeTitle.imported')
  const description =
    (tcx ? doc.querySelector('Activity > Notes, Course > Notes')?.textContent?.trim() : undefined) ||
    doc.querySelector('trk > desc')?.textContent?.trim() ||
    doc.querySelector('metadata > desc')?.textContent?.trim() ||
    undefined

  const geometry: RouteGeometry = {
    type: 'LineString',
    coordinates: points.map((p) => [p.lng, p.lat]),
  }

  let distance = 0
  const elevationProfile: ElevationPoint[] = []
  for (let i = 0; i < points.length; i += 1) {
    if (i > 0) {
      distance += pathDistanceMeters(
        [{ lat: points[i - 1].lat, lng: points[i - 1].lng }, { lat: points[i].lat, lng: points[i].lng }],
      )
    }
    elevationProfile.push({
      distanceMeters: distance,
      elevationMeters:
        points[i].elevationMeters !== undefined && Number.isFinite(points[i].elevationMeters)
          ? (points[i].elevationMeters as number)
          : Number.NaN,
      position: { lat: points[i].lat, lng: points[i].lng },
    })
  }

  return {
    name,
    description,
    points,
    geometry,
    elevationProfile: normalizeCyclingElevationProfile(elevationProfile),
    distanceMeters: pathDistanceMeters(points.map((p) => ({ lat: p.lat, lng: p.lng }))),
  }
}

export function importedGpxToDraft(imported: ImportedGpx): RouteDraft {
  const stats = buildStatsFromProfile(
    imported.distanceMeters,
    imported.elevationProfile,
    'road',
  )
  return {
    title: imported.name,
    description: imported.description,
    type: 'a_to_b',
    bikeType: 'road',
    preferences: [],
    waypoints: [
      {
        id: 'start',
        name: 'Inicio',
        position: { lat: imported.points[0].lat, lng: imported.points[0].lng },
        order: 0,
        kind: 'start',
      },
      {
        id: 'end',
        name: 'Fin',
        position: {
          lat: imported.points[imported.points.length - 1].lat,
          lng: imported.points[imported.points.length - 1].lng,
        },
        order: 1,
        kind: 'end',
      },
    ],
    geometry: imported.geometry,
    elevationProfile: imported.elevationProfile,
    stats,
  }
}
