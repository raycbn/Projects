import type { Env } from './types'
import { json } from './types'
import { unwrapValhallaAlternates } from './valhallaAlternates'
import {
  readUserEntitlements,
  checkFreeCircularLimit,
  consumeFreeCircular,
  assertFilterLimitAllowed,
  QuotaLimitReachedError,
  QuotaUnavailableError,
} from './firestore'

const DEFAULT_VALHALLA = 'https://valhalla1.openstreetmap.de'
const USER_AGENT = 'PedalMap/1.0 (+https://pedalmap-79b3a.web.app; bike routing)'

type BikeType = 'road' | 'mtb' | 'gravel' | 'urban' | 'ebike'
type RouteType = 'a_to_b' | 'out_and_back' | 'circular' | 'map_trace'

interface LatLng {
  lat: number
  lng: number
}

interface BikeRouteRequest {
  bikeType: BikeType
  preferences?: string[]
  routeType: RouteType
  waypoints: LatLng[]
  circularDistanceMeters?: number
  targetElevationGainMeters?: number
  language?: string
  circularSeed?: number
  /**
   * Circular only: compass direction (0–359, 0 = north) the loop should head out to.
   * «Listas para hoy» passes the wind's origin so the rider fights the wind fresh and
   * comes home with it at their back.
   */
  circularHeadingDeg?: number
  /** When true on A→B, ask Valhalla for up to 2 alternate geometries (3 options total). */
  wantAlternatives?: boolean
}

type ValhallaAction = 'route' | 'trace_attributes' | 'height'

type UpstreamChoice = 'primary' | 'public'

function resolveUpstream(
  env: Env,
  action: ValhallaAction,
  choice: UpstreamChoice = 'primary',
): { url: string; headers: HeadersInit } {
  if (env.STADIA_API_KEY && choice === 'primary') {
    const path =
      action === 'route'
        ? '/route/v1'
        : action === 'trace_attributes'
          ? '/trace_attributes/v1'
          : '/elevation/v1'
    return {
      url: `https://api.stadiamaps.com${path}?api_key=${encodeURIComponent(env.STADIA_API_KEY)}`,
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    }
  }
  const base = (env.VALHALLA_URL || DEFAULT_VALHALLA).replace(/\/+$/, '')
  return {
    url: `${base}/${action}`,
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      'User-Agent': USER_AGENT,
    },
  }
}

async function valhallaPostOnce(
  env: Env,
  action: ValhallaAction,
  body: unknown,
  choice: UpstreamChoice,
): Promise<unknown> {
  const upstream = resolveUpstream(env, action, choice)
  const res = await fetch(upstream.url, {
    method: 'POST',
    headers: upstream.headers,
    body: JSON.stringify(body),
  })
  const text = await res.text()
  if (!res.ok) {
    throw new Error(`Valhalla ${action} ${res.status}: ${text.slice(0, 240)}`)
  }
  return JSON.parse(text)
}

/** True when a commercial upstream (Stadia) is configured, so the public server is a real second option. */
function hasSecondaryUpstream(env: Env): boolean {
  return Boolean(env.STADIA_API_KEY)
}

/**
 * Stadia first (when configured); if it fails for any reason other than «no route»
 * (quota, plan limits, 5xx, timeouts), the public Valhalla answers instead, so a
 * Stadia hiccup never leaves the user without a route, surfaces or elevation.
 */
async function valhallaPost(
  env: Env,
  action: ValhallaAction,
  body: unknown,
  choice?: UpstreamChoice,
): Promise<unknown> {
  if (choice) return valhallaPostOnce(env, action, body, choice)
  try {
    return await valhallaPostOnce(env, action, body, 'primary')
  } catch (err) {
    if (!hasSecondaryUpstream(env)) throw err
    const message = err instanceof Error ? err.message : ''
    // A genuine «no route between these points» is the same on every server.
    if (/^Valhalla route 400\b/.test(message) && /No path could be found|no suitable edges|Exceeded max/i.test(message)) {
      throw err
    }
    console.warn('[bike-route] primary upstream failed; using public Valhalla', {
      action,
      status: /\b(\d{3})\b/.exec(message)?.[1] ?? 'network',
    })
    return valhallaPostOnce(env, action, body, 'public')
  }
}

function bicycleCosting(bikeType: BikeType, preferences: string[] = []) {
  const base: Record<string, number | string> = (() => {
    switch (bikeType) {
      case 'road':
        return {
          bicycle_type: 'Road',
          avoid_bad_surfaces: 1,
          use_roads: 0.55,
          use_hills: 0.12,
          use_ferry: 0.1,
          cycling_speed: 25,
        }
      case 'urban':
        return {
          bicycle_type: 'Hybrid',
          avoid_bad_surfaces: 0.92,
          use_roads: 0.5,
          use_hills: 0.18,
          use_ferry: 0.15,
          cycling_speed: 18,
        }
      case 'ebike':
        return {
          bicycle_type: 'Hybrid',
          avoid_bad_surfaces: 0.88,
          use_roads: 0.55,
          use_hills: 0.45,
          use_ferry: 0.2,
          cycling_speed: 22,
        }
      case 'gravel':
        return {
          bicycle_type: 'Cross',
          avoid_bad_surfaces: 0.28,
          use_roads: 0.32,
          use_hills: 0.42,
          use_ferry: 0.15,
          cycling_speed: 20,
        }
      case 'mtb':
      default:
        return {
          bicycle_type: 'Mountain',
          avoid_bad_surfaces: 0.05,
          use_roads: 0.18,
          use_hills: 0.62,
          use_ferry: 0.1,
          cycling_speed: 16,
        }
    }
  })()

  if (preferences.includes('avoid_unpaved')) {
    base.avoid_bad_surfaces = Math.min(1, Math.max(Number(base.avoid_bad_surfaces), 0.95))
    base.use_roads = Math.max(Number(base.use_roads), 0.55)
  }
  if (preferences.includes('prefer_unpaved')) {
    base.bicycle_type = bikeType === 'mtb' ? 'Mountain' : 'Cross'
    base.avoid_bad_surfaces = Math.min(Number(base.avoid_bad_surfaces), 0.2)
    base.use_roads = Math.min(Number(base.use_roads), 0.25)
  }
  if (preferences.includes('prefer_less_elevation')) {
    base.use_hills = Math.min(Number(base.use_hills), 0.1)
  }
  if (preferences.includes('prefer_bike_lanes') || preferences.includes('avoid_primary_roads')) {
    base.use_roads = Math.min(Number(base.use_roads), 0.35)
  }
  if (preferences.includes('prefer_secondary_roads')) {
    base.use_roads = Math.min(Math.max(Number(base.use_roads), 0.35), 0.5)
  }
  if (preferences.includes('avoid_traffic')) {
    base.use_roads = Math.min(Number(base.use_roads), 0.4)
    base.use_ferry = Math.min(Number(base.use_ferry), 0.05)
  }
  return base
}

function decodePolyline(encoded: string, precision = 6): [number, number][] {
  const coordinates: [number, number][] = []
  let index = 0
  let lat = 0
  let lng = 0
  const factor = 10 ** precision
  while (index < encoded.length) {
    let result = 0
    let shift = 0
    let byte = 0
    do {
      byte = encoded.charCodeAt(index++) - 63
      result |= (byte & 0x1f) << shift
      shift += 5
    } while (byte >= 0x20)
    const dlat = result & 1 ? ~(result >> 1) : result >> 1
    lat += dlat
    result = 0
    shift = 0
    do {
      byte = encoded.charCodeAt(index++) - 63
      result |= (byte & 0x1f) << shift
      shift += 5
    } while (byte >= 0x20)
    const dlng = result & 1 ? ~(result >> 1) : result >> 1
    lng += dlng
    coordinates.push([lng / factor, lat / factor])
  }
  return coordinates
}

function offsetLatLng(origin: LatLng, bearingDeg: number, distanceMeters: number): LatLng {
  const R = 6371000
  const br = (bearingDeg * Math.PI) / 180
  const lat1 = (origin.lat * Math.PI) / 180
  const lng1 = (origin.lng * Math.PI) / 180
  const ang = distanceMeters / R
  const lat2 = Math.asin(
    Math.sin(lat1) * Math.cos(ang) + Math.cos(lat1) * Math.sin(ang) * Math.cos(br),
  )
  const lng2 =
    lng1 +
    Math.atan2(
      Math.sin(br) * Math.sin(ang) * Math.cos(lat1),
      Math.cos(ang) - Math.sin(lat1) * Math.sin(lat2),
    )
  return { lat: (lat2 * 180) / Math.PI, lng: (lng2 * 180) / Math.PI }
}

function haversine(a: [number, number], b: [number, number]): number {
  const R = 6371000
  const toRad = (d: number) => (d * Math.PI) / 180
  const dLat = toRad(b[1] - a[1])
  const dLng = toRad(b[0] - a[0])
  const lat1 = toRad(a[1])
  const lat2 = toRad(b[1])
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2
  return 2 * R * Math.asin(Math.sqrt(h))
}

/** Evenly spaced samples along the full polyline (never jumps to the end). */
function sampleEvenly(coords: [number, number][], maxPoints: number): [number, number][] {
  if (coords.length <= 2) return coords
  const cum = [0]
  for (let i = 1; i < coords.length; i += 1) {
    cum.push(cum[i - 1] + haversine(coords[i - 1], coords[i]))
  }
  const total = cum[cum.length - 1]
  if (total <= 0) return [coords[0], coords[coords.length - 1]]

  const n = Math.max(2, Math.min(maxPoints, coords.length))
  const out: [number, number][] = []
  for (let i = 0; i < n; i += 1) {
    const target = (i / (n - 1)) * total
    let j = 1
    while (j < cum.length && cum[j] < target) j += 1
    const i1 = Math.max(1, j)
    const i0 = i1 - 1
    const seg = cum[i1] - cum[i0] || 1
    const t = (target - cum[i0]) / seg
    const a = coords[i0]
    const b = coords[i1]
    out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t])
  }
  return out
}


/** Polyline (precision 6, as Valhalla) for exact trace_attributes edge walks. */
export function encodePolyline6(coords: [number, number][]): string {
  const factor = 1e6
  let lastLat = 0
  let lastLng = 0
  let out = ''
  const push = (value: number) => {
    let v = value < 0 ? ~(value << 1) : value << 1
    while (v >= 0x20) {
      out += String.fromCharCode((0x20 | (v & 0x1f)) + 63)
      v >>= 5
    }
    out += String.fromCharCode(v + 63)
  }
  for (const [lng, lat] of coords) {
    const ilat = Math.round(lat * factor)
    const ilng = Math.round(lng * factor)
    push(ilat - lastLat)
    push(ilng - lastLng)
    lastLat = ilat
    lastLng = ilng
  }
  return out
}

/** Max points sent to trace_attributes (public Valhalla accepts up to 16k). */
const TRACE_MAX_POINTS = 6000

/**
 * Surface/way attributes for the route that Valhalla itself just produced.
 * The old call sent ~90 points spaced hundreds of metres apart with map_snap, which
 * the public Valhalla often rejects on long routes → no edges → «0 % pavimento,
 * 0 % tierra» and a bogus 40 % suitability. Now the full route shape goes as a
 * polyline with walk_or_snap (exact edge walk; falls back to map matching), and a
 * denser sample only if that fails.
 */
export function traceAttributesRequests(
  coordinates: [number, number][],
  costing: unknown,
  attributes: string[],
): Array<Record<string, unknown>> {
  const full =
    coordinates.length > TRACE_MAX_POINTS ? sampleEvenly(coordinates, TRACE_MAX_POINTS) : coordinates
  const base = {
    costing: 'bicycle',
    costing_options: { bicycle: costing },
    filters: { action: 'include', attributes },
  }
  const fallbackCount = Math.min(full.length, Math.max(200, Math.min(1500, Math.round(full.length / 2))))
  return [
    { ...base, encoded_polyline: encodePolyline6(full), shape_match: 'walk_or_snap' },
    {
      ...base,
      shape: sampleEvenly(full, fallbackCount).map(([lng, lat]) => ({ lat, lon: lng })),
      shape_match: 'map_snap',
    },
  ]
}

function pointAtDistance(
  coords: [number, number][],
  targetMeters: number,
): { lng: number; lat: number } {
  if (!coords.length) return { lng: 0, lat: 0 }
  if (coords.length === 1 || targetMeters <= 0) {
    return { lng: coords[0][0], lat: coords[0][1] }
  }
  let acc = 0
  for (let i = 1; i < coords.length; i += 1) {
    const a = coords[i - 1]
    const b = coords[i]
    const seg = haversine(a, b)
    if (acc + seg >= targetMeters) {
      const t = seg > 0 ? (targetMeters - acc) / seg : 0
      return { lng: a[0] + (b[0] - a[0]) * t, lat: a[1] + (b[1] - a[1]) * t }
    }
    acc += seg
  }
  const last = coords[coords.length - 1]
  return { lng: last[0], lat: last[1] }
}

function mergeLegShapes(legs: Array<{ shape?: string }>): [number, number][] {
  const all: [number, number][] = []
  for (const leg of legs) {
    if (!leg.shape) continue
    const part = decodePolyline(leg.shape)
    if (!part.length) continue
    if (!all.length) {
      all.push(...part)
      continue
    }
    all.push(...part.slice(1))
  }
  return all
}

/**
 * Preserve Valhalla's real maneuver positions. begin_shape_index is local to
 * each leg, while the response geometry is merged with one shared join point.
 * Missing/out-of-range indexes are dropped rather than inventing a position.
 */
export function routeManeuversFromLegs(
  legs: NonNullable<ValhallaTrip['legs']>,
  coordinates: [number, number][],
) {
  const cumulativeMeters = [0]
  for (let i = 1; i < coordinates.length; i += 1) {
    cumulativeMeters.push(cumulativeMeters[i - 1] + haversine(coordinates[i - 1], coordinates[i]))
  }

  const maneuvers: Array<{
    instruction: string
    position: { lat: number; lng: number }
    distanceMeters: number
    type?: number
    streetNames?: string[]
    roundaboutExitCount?: number
    timeSeconds?: number
  }> = []

  let coordinateOffset = 0
  for (const leg of legs) {
    const legCoordinates = leg.shape ? decodePolyline(leg.shape) : []
    if (!legCoordinates.length) continue

    for (const maneuver of leg.maneuvers ?? []) {
      const instruction = maneuver.instruction?.trim()
      const localIndex = maneuver.begin_shape_index
      if (!instruction || !Number.isInteger(localIndex)) continue
      if ((localIndex as number) < 0 || (localIndex as number) >= legCoordinates.length) continue

      const globalIndex = coordinateOffset + (localIndex as number)
      const coordinate = coordinates[globalIndex]
      const distanceMeters = cumulativeMeters[globalIndex]
      if (!coordinate || !Number.isFinite(distanceMeters)) continue

      maneuvers.push({
        instruction,
        position: { lat: coordinate[1], lng: coordinate[0] },
        distanceMeters: Math.round(distanceMeters),
        ...(Number.isInteger(maneuver.type) ? { type: maneuver.type } : {}),
        ...(maneuver.street_names?.length
          ? { streetNames: maneuver.street_names.filter((name) => typeof name === 'string').slice(0, 4) }
          : {}),
        ...(Number.isInteger(maneuver.roundabout_exit_count)
          ? { roundaboutExitCount: maneuver.roundabout_exit_count }
          : {}),
        ...(Number.isFinite(maneuver.time) ? { timeSeconds: maneuver.time } : {}),
      })
    }

    // Adjacent Valhalla legs share their connecting coordinate in the merged line.
    coordinateOffset += Math.max(0, legCoordinates.length - 1)
  }

  return maneuvers.sort((a, b) => a.distanceMeters - b.distanceMeters)
}

type ElevPoint = {
  distanceMeters: number
  elevationMeters: number
  position: { lng: number; lat: number }
}

type ValhallaManeuver = {
  instruction?: string
  begin_shape_index?: number
  type?: number
  street_names?: string[]
  roundabout_exit_count?: number
  time?: number
}

type ValhallaTrip = {
  legs?: Array<{
    shape?: string
    summary?: { length?: number; time?: number }
    elevation?: Array<number | null>
    elevation_interval?: number
    maneuvers?: ValhallaManeuver[]
  }>
  summary?: { length?: number; time?: number }
}

type TripJson = {
  trip?: ValhallaTrip
  /** Valhalla returns `{ trip }` wrappers; some mirrors may return bare trips. */
  alternates?: Array<ValhallaTrip | { trip?: ValhallaTrip }>
  error?: string
}

const ROUTE_ELEVATION_INTERVAL_M = 30
/** DEM (30 m) profiles: same hysteresis threshold as the app (src/lib/stats.ts). */
const CYCLING_ELEVATION_THRESHOLD_M = 5

/**
 * Positive gain with hysteresis: the anchor moves only when the change since
 * the last committed point exceeds the threshold. Counting per-sample deltas
 * ≥ threshold instead would ignore every climb gentler than ~threshold/30 m
 * (≈16 % with 5 m), badly undercounting real routes.
 */
export function hysteresisGainMeters(
  profile: Array<{ elevationMeters: number }>,
  thresholdMeters = CYCLING_ELEVATION_THRESHOLD_M,
): number {
  let gain = 0
  let anchor: number | undefined
  for (const p of profile) {
    const e = p.elevationMeters
    if (!Number.isFinite(e)) continue
    if (anchor === undefined) {
      anchor = e
      continue
    }
    const d = e - anchor
    if (d >= thresholdMeters) {
      gain += d
      anchor = e
    } else if (d <= -thresholdMeters) {
      anchor = e
    }
  }
  return gain
}

/**
 * Build a continuous elevation profile from Valhalla leg.elevation arrays.
 *
 * Each leg is sampled independently by Valhalla, so the last sample of leg N
 * and the first sample of leg N+1 both land on the same physical point (the
 * waypoint/via) but can report slightly different elevation. Left as-is, that
 * produces a fake spike right at every via — the more vias (Trazar mode),
 * the more of these join artifacts stack up into inflated elevation gain.
 * We average the two instead of pushing a duplicate-distance sample.
 */
function profileFromRouteLegs(
  legs: NonNullable<NonNullable<TripJson['trip']>['legs']>,
  coordinates: [number, number][],
): ElevPoint[] {
  const out: ElevPoint[] = []
  let offsetM = 0
  for (const leg of legs) {
    const elevs = leg.elevation
    if (!elevs?.length) {
      offsetM += Math.round((leg.summary?.length ?? 0) * 1000)
      continue
    }
    const interval = Math.max(1, leg.elevation_interval ?? ROUTE_ELEVATION_INTERVAL_M)
    for (let i = 0; i < elevs.length; i += 1) {
      const elev = elevs[i]
      if (elev === null || elev === undefined || !Number.isFinite(elev)) continue
      const distanceMeters = offsetM + i * interval

      const prev = out[out.length - 1]
      if (i === 0 && prev && prev.distanceMeters === distanceMeters) {
        out[out.length - 1] = { ...prev, elevationMeters: (prev.elevationMeters + elev) / 2 }
        continue
      }

      out.push({
        distanceMeters,
        elevationMeters: elev,
        position: pointAtDistance(coordinates, distanceMeters),
      })
    }
    // Prefer interval * (n-1) so multi-leg profiles stay continuous.
    offsetM += (elevs.length - 1) * interval
  }
  return out
}

function profileFromHeightResponse(
  height: unknown,
  sampled: [number, number][],
): ElevPoint[] {
  const heightBody = height as {
    range_height?: Array<[number, number | null]>
    height?: Array<number | null>
  }

  if (heightBody.range_height?.length) {
    return heightBody.range_height
      .map(([rangeM, elev], i) => {
        if (elev === null || elev === undefined || !Number.isFinite(elev)) return null
        const c = sampled[Math.min(i, sampled.length - 1)]
        return {
          distanceMeters: rangeM,
          elevationMeters: elev,
          position: { lng: c[0], lat: c[1] },
        }
      })
      .filter((p): p is ElevPoint => Boolean(p))
  }

  if (heightBody.height?.length) {
    let acc = 0
    return heightBody.height
      .map((elev, i) => {
        const c = sampled[Math.min(i, sampled.length - 1)]
        if (i > 0) acc += haversine(sampled[i - 1], c)
        if (elev === null || elev === undefined || !Number.isFinite(elev)) return null
        return {
          distanceMeters: acc,
          elevationMeters: elev,
          position: { lng: c[0], lat: c[1] },
        }
      })
      .filter((p): p is ElevPoint => Boolean(p))
  }

  return []
}

/** Upper bound for the elevation fallback (public Valhalla accepts several thousand points). */
const HEIGHT_FALLBACK_MAX_POINTS = 3000

/** Share of the matched length whose edges carry a surface value (0–1). */
export function surfaceCoverage(edges: unknown[]): number {
  let total = 0
  let known = 0
  for (const raw of edges) {
    const edge = raw as { length?: number; surface?: string }
    const len = typeof edge?.length === 'number' && edge.length > 0 ? edge.length : 0
    total += len
    if (len && typeof edge.surface === 'string' && edge.surface) known += len
  }
  return total > 0 ? known / total : 0
}

async function enrichTrip(
  env: Env,
  trip: NonNullable<TripJson['trip']>,
  costing: Record<string, number | string>,
) {
  const legs = trip.legs ?? []
  const coordinates = mergeLegShapes(legs)
  if (coordinates.length < 2) throw new Error('Invalid Valhalla geometry')

  const distanceMeters = Math.round((trip.summary?.length ?? 0) * 1000)
  const durationSeconds = Math.round(trip.summary?.time ?? 0)
  const instructions =
    legs.flatMap((l) => l.maneuvers?.map((m) => m.instruction ?? '').filter(Boolean) ?? []) ?? []
  const maneuvers = routeManeuversFromLegs(legs, coordinates)

  // Prefer elevation baked into the route (uniform interval, bridge/tunnel aware).
  let elevationProfile = profileFromRouteLegs(legs, coordinates)

  // Even samples for surface matching (+ height fallback if route has no elevation).
  // Cap lower on very long geometries (ida-vuelta) so trace_attributes stays snappy.
  const needHeightFallback = elevationProfile.length < 8
  // Height fallback must be dense enough for climb detection (≤ ~60 m spacing).
  const sampleBudget = needHeightFallback
    ? Math.max(96, Math.min(HEIGHT_FALLBACK_MAX_POINTS, Math.ceil(distanceMeters / 50)))
    : 96
  const sampled = sampleEvenly(coordinates, sampleBudget)

  const [attrs, height] = await Promise.all([
    (async () => {
      const attributes = [
        'edge.length',
        'edge.surface',
        'edge.road_class',
        'edge.use',
        'edge.cycle_lane',
        // OSM signed cycle network (icn/ncn/rcn/lcn bitmask) — free public-data
        // stand-in for a Strava-style "popular with cyclists" signal.
        'edge.bicycle_network',
      ]
      // El Valhalla público limita peticiones por segundo: con 2–3 opciones de ruta
      // en paralelo algunas fallaban y llegaban sin firme. Reintento con espera.
      const [walk, snap] = traceAttributesRequests(coordinates, costing, attributes)
      const attempts: Array<[Record<string, unknown>, number, UpstreamChoice]> = [
        [walk, 0, 'primary'],
        [walk, 900, hasSecondaryUpstream(env) ? 'public' : 'primary'],
        [snap, 1800, hasSecondaryUpstream(env) ? 'public' : 'primary'],
      ]
      let best: { edges: unknown[] } = { edges: [] }
      for (const [body, waitMs, choice] of attempts) {
        if (waitMs) await new Promise((resolve) => setTimeout(resolve, waitMs))
        try {
          const res = (await valhallaPost(env, 'trace_attributes', body, choice)) as { edges?: unknown[] }
          if (Array.isArray(res?.edges) && res.edges.length) {
            // Edges without a surface make the suitability unknowable: keep looking.
            if (surfaceCoverage(res.edges) >= 0.6) return { edges: res.edges }
            if (surfaceCoverage(res.edges) > surfaceCoverage(best.edges)) best = { edges: res.edges }
          }
        } catch {
          // siguiente intento
        }
      }
      return best
    })(),
    needHeightFallback
      ? valhallaPost(env, 'height', {
          range: true,
          shape: sampled.map(([lng, lat]) => ({ lat, lon: lng })),
        }).catch(() => ({ range_height: [] }))
      : Promise.resolve(null),
  ])

  if (needHeightFallback && height) {
    elevationProfile = profileFromHeightResponse(height, sampled)
  }

  return {
    coordinates,
    elevationProfile,
    edges: (attrs as { edges?: unknown[] }).edges ?? [],
    distanceMeters,
    durationSeconds,
    instructions,
    maneuvers,
  }
}

async function routeLocations(
  env: Env,
  locations: Array<{ lat: number; lon: number; type: string }>,
  costing: Record<string, number | string>,
  language: string,
  options?: { alternates?: number; elevationIntervalM?: number },
) {
  const elevationInterval =
    options?.elevationIntervalM ??
    // Longer shapes (typical ida-vuelta) use a slightly coarser DEM interval for speed.
    (locations.length >= 3 ? 40 : ROUTE_ELEVATION_INTERVAL_M)

  const buildBody = (alternates?: number) => ({
    locations,
    costing: 'bicycle',
    costing_options: { bicycle: costing },
    directions_options: {
      units: 'kilometers',
      language: valhallaLanguage(language),
    },
    elevation_interval: elevationInterval,
    ...(alternates && alternates > 0
      ? { alternates: Math.min(3, Math.floor(alternates)) }
      : {}),
  })

  let routeJson: TripJson
  try {
    routeJson = (await valhallaPost(
      env,
      'route',
      buildBody(options?.alternates),
    )) as TripJson
  } catch (err) {
    // Some FOSS mirrors reject `alternates` — retry primary-only so costing top-ups still run.
    if (options?.alternates && options.alternates > 0) {
      console.warn('[bike-route] alternates request failed; retrying without')
      routeJson = (await valhallaPost(env, 'route', buildBody(undefined))) as TripJson
    } else {
      throw err
    }
  }

  if (routeJson.error || !routeJson.trip?.legs?.length) {
    // Soft-fallback when alternates poison the response.
    if (options?.alternates && options.alternates > 0) {
      console.warn('[bike-route] alternates response unusable; retrying without')
      routeJson = (await valhallaPost(env, 'route', buildBody(undefined))) as TripJson
    }
  }

  if (routeJson.error || !routeJson.trip?.legs?.length) {
    throw new Error(routeJson.error || 'No route found')
  }

  const primary = await enrichTrip(env, routeJson.trip, costing)
  const alternateTrips = unwrapValhallaAlternates(routeJson.alternates) as ValhallaTrip[]
  const alternatives = (
    await Promise.all(
      alternateTrips.map((trip) =>
        trip?.legs?.length
          ? enrichTrip(env, trip, costing).catch(() => {
              console.warn('[bike-route] alternate enrich failed')
              return null
            })
          : Promise.resolve(null),
      ),
    )
  ).filter((x): x is Awaited<ReturnType<typeof enrichTrip>> => Boolean(x))

  return { ...primary, alternatives }
}

let routeLocationsImpl: typeof routeLocations = routeLocations

export function __setRouteLocationsForTests(impl: typeof routeLocations) {
  routeLocationsImpl = impl
}

type EnrichedRoute = Awaited<ReturnType<typeof enrichTrip>>

function routeFingerprint(route: EnrichedRoute): string {
  const coords = route.coordinates
  const at = (t: number) =>
    coords[Math.min(coords.length - 1, Math.floor(coords.length * t))] ?? coords[0]
  const q1 = at(0.25)
  const mid = at(0.5)
  const q3 = at(0.75)
  const end = coords[coords.length - 1] ?? coords[0]
  // Fine buckets: costing variants (roads vs mixed) must stay distinct options.
  return [
    Math.round(route.distanceMeters / 25),
    q1[0].toFixed(4),
    q1[1].toFixed(4),
    mid[0].toFixed(4),
    mid[1].toFixed(4),
    q3[0].toFixed(4),
    q3[1].toFixed(4),
    end[0].toFixed(4),
    end[1].toFixed(4),
  ].join('|')
}

function pointAt(route: EnrichedRoute, t: number): [number, number] {
  const coords = route.coordinates
  return coords[Math.min(coords.length - 1, Math.floor(coords.length * t))] ?? coords[0]!
}

function approxMetersBetween(a: [number, number], b: [number, number]): number {
  const toRad = (d: number) => (d * Math.PI) / 180
  const φ1 = toRad(a[1])
  const φ2 = toRad(b[1])
  const Δφ = toRad(b[1] - a[1])
  const Δλ = toRad(b[0] - a[0])
  const s =
    Math.sin(Δφ / 2) ** 2 + Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) ** 2
  return 2 * 6371000 * Math.asin(Math.min(1, Math.sqrt(s)))
}

function routesTooSimilar(a: EnrichedRoute, b: EnrichedRoute): boolean {
  const denom = Math.max(a.distanceMeters, b.distanceMeters, 1)
  const distRatio = Math.abs(a.distanceMeters - b.distanceMeters) / denom
  // Clearly different length → keep both.
  if (distRatio > 0.06) return false
  if (routeFingerprint(a) === routeFingerprint(b)) return true
  // Same-ish length: require corridors to stay close along most of the route.
  // Parallel options ~600m+ apart must remain distinct (old fingerprint was too coarse).
  const samples = [0.2, 0.35, 0.5, 0.65, 0.8]
  let close = 0
  for (const t of samples) {
    if (approxMetersBetween(pointAt(a, t), pointAt(b, t)) < 450) close += 1
  }
  return close >= 4
}

function mergeUniqueRoutes(routes: EnrichedRoute[], max = 3): EnrichedRoute[] {
  const out: EnrichedRoute[] = []
  for (const route of routes) {
    if (!route?.coordinates || route.coordinates.length < 2) continue
    if (out.some((kept) => routesTooSimilar(kept, route))) continue
    out.push(route)
    if (out.length >= max) break
  }
  return out
}

function costingVariant(
  base: Record<string, number | string>,
  tweak: 'roads' | 'hills' | 'mixed' | 'trails',
): Record<string, number | string> {
  const next = { ...base }
  const num = (key: string, fallback: number) =>
    typeof next[key] === 'number' ? (next[key] as number) : fallback
  if (tweak === 'roads') {
    next.use_roads = Math.min(1, num('use_roads', 0.5) + 0.28)
    next.use_hills = Math.max(0, num('use_hills', 0.2) - 0.08)
    next.avoid_bad_surfaces = Math.min(1, num('avoid_bad_surfaces', 0.5) + 0.15)
  } else if (tweak === 'trails') {
    // Off-road bikes: push harder onto tracks/paths instead of adding a road option.
    next.use_roads = Math.max(0.02, num('use_roads', 0.5) - 0.14)
    next.avoid_bad_surfaces = 0
    next.use_living_streets = 0.2
  } else if (tweak === 'hills') {
    next.use_hills = Math.min(1, num('use_hills', 0.2) + 0.35)
    next.use_roads = Math.max(0.1, num('use_roads', 0.5) - 0.12)
  } else {
    next.use_roads = Math.max(0.15, num('use_roads', 0.5) - 0.22)
    next.avoid_bad_surfaces = Math.max(0, num('avoid_bad_surfaces', 0.5) - 0.25)
    next.use_hills = Math.min(1, num('use_hills', 0.2) + 0.12)
  }
  return next
}

/** Off-road profiles never get an «extra asphalt» alternative. */
export function topUpVariants(
  costing: Record<string, number | string>,
): Array<'roads' | 'mixed' | 'hills' | 'trails'> {
  const offRoad =
    (costing.bicycle_type === 'Mountain' || costing.bicycle_type === 'Cross') &&
    Number(costing.avoid_bad_surfaces) < 0.5
  return offRoad ? ['trails', 'mixed', 'hills'] : ['roads', 'mixed', 'hills']
}

/** Less climbing without turning an MTB/gravel loop into a road loop. */
export function flatVariant(costing: Record<string, number | string>): Record<string, number | string> {
  if (topUpVariants(costing)[0] === 'trails') {
    return { ...costing, use_hills: Math.max(0, Number(costing.use_hills ?? 0.5) - 0.35) }
  }
  return costingVariant(costing, 'roads')
}

async function topUpWithCostingVariants(
  env: Env,
  locations: Array<{ lat: number; lon: number; type: string }>,
  costing: Record<string, number | string>,
  language: string,
  seed: EnrichedRoute[],
  parallel: boolean,
): Promise<EnrichedRoute[]> {
  let unique = mergeUniqueRoutes(seed, 3)
  if (unique.length >= 3) return unique

  const variants = topUpVariants(costing)
  if (parallel) {
    const settled = await Promise.allSettled(
      variants.map((v) => routeLocationsImpl(env, locations, costingVariant(costing, v), language)),
    )
    const extras: EnrichedRoute[] = []
    for (const r of settled) {
      if (r.status === 'fulfilled') extras.push(r.value)
    }
    return mergeUniqueRoutes([...unique, ...extras], 3)
  }

  // FOSSGIS: sequential top-ups to stay quota-friendly, stop at 3 unique.
  for (const variant of variants) {
    if (unique.length >= 3) break
    try {
      const extra = await routeLocationsImpl(env, locations, costingVariant(costing, variant), language)
      unique = mergeUniqueRoutes([...unique, extra], 3)
    } catch {
      console.warn('[bike-route] costing top-up failed', variant)
    }
  }
  return unique
}

/**
 * Force geometric diversity with corridor vias when costing variants collapse.
 * Cap attempts — long A→B + many vias was blowing Cloudflare CPU (1102).
 */
async function topUpWithDetours(
  env: Env,
  locations: Array<{ lat: number; lon: number; type: string }>,
  costing: Record<string, number | string>,
  language: string,
  seed: EnrichedRoute[],
): Promise<EnrichedRoute[]> {
  let unique = mergeUniqueRoutes(seed, 3)
  if (unique.length >= 2 || locations.length < 2) return unique

  const start = locations[0]
  const end = locations[locations.length - 1]
  const approxM =
    Math.acos(
      Math.min(
        1,
        Math.sin((start.lat * Math.PI) / 180) * Math.sin((end.lat * Math.PI) / 180) +
          Math.cos((start.lat * Math.PI) / 180) *
            Math.cos((end.lat * Math.PI) / 180) *
            Math.cos(((end.lon - start.lon) * Math.PI) / 180),
      ),
    ) * 6371000
  const offsetM = Math.max(700, Math.min(4500, approxM * 0.22))
  const bearing =
    (Math.atan2(end.lon - start.lon, end.lat - start.lat) * 180) / Math.PI
  const midLat = (start.lat + end.lat) / 2
  const midLng = (start.lon + end.lon) / 2
  const vias = [
    offsetLatLng({ lat: midLat, lng: midLng }, bearing - 90, offsetM),
    offsetLatLng({ lat: midLat, lng: midLng }, bearing + 90, offsetM),
  ]

  for (const via of vias) {
    if (unique.length >= 3) break
    try {
      const withVia = [
        ...locations.slice(0, -1),
        { lat: via.lat, lon: via.lng, type: 'through' },
        locations[locations.length - 1],
      ]
      const extra = await routeLocationsImpl(env, withVia, costing, language, {
        elevationIntervalM: 50,
      })
      unique = mergeUniqueRoutes([...unique, extra], 3)
    } catch {
      console.warn('[bike-route] detour top-up failed')
    }
  }
  return unique
}

/**
 * Primary + native alternates first; only top up if we still have <2 options.
 * Avoid parallel triple enrich (CF CPU 1102 on long Spanish A→B).
 */
async function routeLocationsWithOptions(
  env: Env,
  locations: Array<{ lat: number; lon: number; type: string }>,
  costing: Record<string, number | string>,
  language: string,
  _mode: 'a_to_b' | 'out_and_back' = 'a_to_b',
): Promise<EnrichedRoute & { alternatives: EnrichedRoute[] }> {
  const main = await routeLocationsImpl(env, locations, costing, language, { alternates: 2 })
  let unique = mergeUniqueRoutes([main, ...(main.alternatives ?? [])], 3)

  // Native alternates often enough — stop early to save CPU.
  if (unique.length < 2) {
    unique = await topUpWithCostingVariants(
      env,
      locations,
      costing,
      language,
      unique,
      false,
    )
  }
  if (unique.length < 2) {
    unique = await topUpWithDetours(env, locations, costing, language, unique)
  } else if (unique.length < 3 && main.distanceMeters < 35000) {
    // Only chase a 3rd option on shorter rides.
    unique = await topUpWithDetours(env, locations, costing, language, unique)
  }
  const primary = unique[0] ?? main
  return { ...primary, alternatives: unique.slice(1) }
}

/**
 * Single round-trip from the browser: Valhalla route + surface + elevation.
 * Supports A→B, out-and-back, and Objetivo circular loops.
 */
export async function handleBikeRoute(
  request: Request,
  env: Env,
  deps?: { routeLocations?: typeof routeLocations },
  identityForPlan?: { uid: string; isAnonymous: boolean },
): Promise<Response> {
  let body: BikeRouteRequest
  try {
    body = (await request.json()) as BikeRouteRequest
  } catch {
    return json({ error: 'Invalid JSON body' }, 400)
  }

  const {
    bikeType = 'road',
    preferences = [],
    routeType = 'a_to_b',
    waypoints = [],
    circularDistanceMeters,
    targetElevationGainMeters,
    language = 'es',
    circularSeed = 0,
    circularHeadingDeg,
    wantAlternatives = false,
  } = body

  if (!Array.isArray(waypoints) || waypoints.length < 1) {
    return json({ error: 'waypoints required' }, 400)
  }

  const costing = bicycleCosting(bikeType, preferences)
  const resolveRouteLocations = deps?.routeLocations ?? routeLocations
  let maxRouteOptions: 2 | 3 = 3
  if (identityForPlan) {
    try {
      const entitlements = await readUserEntitlements(env, identityForPlan.uid)
      if (!entitlements) {
        return json({ error: 'Route option entitlement unavailable', code: 'quota_unavailable' }, 503)
      }
      maxRouteOptions = entitlements.plan === 'premium' ? 3 : 2
    } catch (error) {
      if (error instanceof QuotaUnavailableError) {
        return json({ error: 'Route option entitlement unavailable', code: 'quota_unavailable' }, 503)
      }
      throw error
    }
  }

  try {
    // 1. Filter limit check (applies to all route types)
    const identity = (request as unknown as { identity?: { uid: string; isAnonymous: boolean } }).identity
    if (identity) {
      const filterError = await assertFilterLimitAllowed(env, identity.uid, identity.isAnonymous, preferences)
      if (filterError) {
        return json({ error: filterError.error, code: filterError.code }, 403)
      }
    }

    // 2. Circular route specific quota check
    if (routeType === 'circular') {
      if (!circularDistanceMeters || circularDistanceMeters < 1000) {
        return json({ error: 'circularDistanceMeters required (>=1000)' }, 400)
      }
      const identity = (request as unknown as { identity?: { uid: string; isAnonymous: boolean } }).identity
      if (identity) {
        const checkResult = await checkFreeCircularLimit(env, identity.uid)
        if (checkResult) {
          return json({ error: checkResult.error, code: checkResult.code }, 403)
        }
      }
      if (!circularDistanceMeters || circularDistanceMeters < 1000) {
        return json({ error: 'circularDistanceMeters required (>=1000)' }, 400)
      }
      const distance = circularDistanceMeters
      const start = waypoints[0]
      const wantElev = Boolean(targetElevationGainMeters && targetElevationGainMeters > 0)
      const seed = circularSeed || 0
      // Base bearing of the first leg. The loop is a triangle start→via1(b)→via2(b+120)→start,
      // whose centre lies at b+60, so b = heading−60 makes the loop head out towards `heading`.
      const heading = Number(circularHeadingDeg)
      const headingSet = Number.isFinite(heading)
      const bearing0 = headingSet ? (((heading - 60 + seed * 23) % 360) + 360) % 360 : (seed * 47) % 360
      // Without a heading, alternative attempts fan out all round (±180°); with one they
      // stay within ±40° so every candidate still heads out into the wind.
      const turn = (deg: number) => {
        const signed = ((((deg + 180) % 360) + 360) % 360) - 180
        const delta = headingSet ? Math.round(signed / 4.5) : signed
        return (((bearing0 + delta) % 360) + 360) % 360
      }

      const DISTANCE_TOLERANCE = 0.15
      const ELEVATION_TOLERANCE = 0.5
      const MAX_CANDIDATES = 10

      function buildCohorts(): Array<{
        bearing: number
        legFactor: number
        costing: Record<string, number | string>
      }> {
        const base: Array<{
          bearing: number
          legFactor: number
          costing: Record<string, number | string>
        }> = [
          { bearing: bearing0, legFactor: 5.0, costing },
          { bearing: turn(90), legFactor: 4.2, costing },
          { bearing: turn(180), legFactor: 4.6, costing },
          { bearing: turn(270), legFactor: 3.8, costing },
        ]

        if (!wantElev || !targetElevationGainMeters) return base

        const elevPerKm = targetElevationGainMeters / (distance / 1000)
        const hills = costingVariant(costing, 'hills')
        const flat = flatVariant(costing)

        if (elevPerKm < 8) {
          base.push(
            { bearing: turn(35), legFactor: 5.5, costing: flat },
            { bearing: turn(215), legFactor: 5.8, costing: flat },
          )
        } else if (elevPerKm > 18) {
          base.push(
            { bearing: turn(35), legFactor: 3.5, costing: hills },
            { bearing: turn(215), legFactor: 3.2, costing: hills },
          )
        } else {
          base.push(
            { bearing: turn(35), legFactor: 4.5, costing: hills },
            { bearing: turn(215), legFactor: 4.0, costing: hills },
          )
        }

        return base
      }

      async function evaluateAttempt(
        bearing: number,
        legFactor: number,
        attemptCosting: Record<string, number | string>,
      ): Promise<{
        candidate: EnrichedRoute & { alternatives?: EnrichedRoute[] }
        score: number
        withinTolerance: boolean
        distErr: number
        elevErr: number
        elevationGainMeters: number
      } | null> {
        const leg = distance / legFactor
        const via1 = offsetLatLng(start, bearing, leg)
        const via2 = offsetLatLng(start, bearing + 120, leg)
        try {
          const candidate = await resolveRouteLocations(
            env,
            [
              { lat: start.lat, lon: start.lng, type: 'break' },
              { lat: via1.lat, lon: via1.lng, type: 'break' },
              { lat: via2.lat, lon: via2.lng, type: 'break' },
              { lat: start.lat, lon: start.lng, type: 'break' },
            ],
            attemptCosting,
            language,
          )
          const distErr =
            Math.abs(candidate.distanceMeters - distance) /
            Math.max(1, distance)
          let elevErr = 0
          let elevationGainMeters = 0
          if (wantElev && targetElevationGainMeters) {
            const gain = hysteresisGainMeters(candidate.elevationProfile)
            elevationGainMeters = gain
            elevErr =
              Math.abs(gain - targetElevationGainMeters) /
              Math.max(1, targetElevationGainMeters)
          }
          const withinTolerance =
            distErr <= DISTANCE_TOLERANCE &&
            (!wantElev || elevErr <= ELEVATION_TOLERANCE)
          const score = distErr + elevErr
          return { candidate, score, withinTolerance, distErr, elevErr, elevationGainMeters }
        } catch {
          console.warn('[bike-route] circular attempt failed', { bearing, legFactor })
          return null
        }
      }

      async function buildAdaptiveCohorts(
        best: {
          withinTolerance: boolean
          elevErr: number
          elevationGainMeters: number
          distErr: number
        },
      ): Promise<Array<{
        bearing: number
        legFactor: number
        costing: Record<string, number | string>
      }>> {
        if (!wantElev || best.withinTolerance) return []
        if (best.elevErr <= ELEVATION_TOLERANCE) return []

        const needLessElev = best.elevationGainMeters > targetElevationGainMeters!
        const extra: Array<{
          bearing: number
          legFactor: number
          costing: Record<string, number | string>
        }> = []

        if (needLessElev) {
          const flat = flatVariant(costing)
          extra.push(
            { bearing: turn(45), legFactor: 6.0, costing: flat },
            { bearing: turn(135), legFactor: 6.5, costing: flat },
            { bearing: turn(225), legFactor: 7.0, costing: flat },
          )
        } else {
          const hills = costingVariant(costing, 'hills')
          extra.push(
            { bearing: turn(45), legFactor: 3.0, costing: hills },
            { bearing: turn(135), legFactor: 2.8, costing: hills },
          )
        }

        return extra.slice(0, MAX_CANDIDATES - buildCohorts().length)
      }

      const cohorts = buildCohorts()
      const initial = await Promise.all(
        (env.STADIA_API_KEY ? cohorts : cohorts.slice(0, 4)).map(
          async ({ bearing, legFactor, costing: attemptCosting }) =>
            evaluateAttempt(bearing, legFactor, attemptCosting),
        ),
      )

      let settled = initial
        .filter((row): row is NonNullable<typeof row> => Boolean(row))
        .sort((a, b) => {
          if (a.withinTolerance && !b.withinTolerance) return -1
          if (!a.withinTolerance && b.withinTolerance) return 1
          return a.score - b.score
        })

      if (wantElev && targetElevationGainMeters && settled.length > 0 && !settled[0].withinTolerance) {
        const adaptive = await buildAdaptiveCohorts(settled[0])
        if (adaptive.length > 0) {
          const extra = await Promise.all(
            adaptive.map(({ bearing, legFactor, costing: attemptCosting }) =>
              evaluateAttempt(bearing, legFactor, attemptCosting),
            ),
          )
          const extraSettled = extra
            .filter((row): row is NonNullable<typeof row> => Boolean(row))
            .sort((a, b) => {
              if (a.withinTolerance && !b.withinTolerance) return -1
              if (!a.withinTolerance && b.withinTolerance) return 1
              return a.score - b.score
            })
          settled = [...settled, ...extraSettled]
            .sort((a, b) => {
              if (a.withinTolerance && !b.withinTolerance) return -1
              if (!a.withinTolerance && b.withinTolerance) return 1
              return a.score - b.score
            })
            .slice(0, MAX_CANDIDATES)
        }
      }

      if (!settled.length) return json({ error: 'No circular route found' }, 404)
      const best = settled[0]
      const { alternatives: _alts, ...primary } = best.candidate
      const alternatives = settled.slice(1, maxRouteOptions).map((row, idx) => {
        const { alternatives: _a, ...rest } = row.candidate
        return { ...rest, label: `Variante ${idx + 2}` }
      })

      // Consume circular quota after successful calculation (Free users only)
      const identityForConsume = (request as unknown as { identity?: { uid: string; isAnonymous: boolean } }).identity
      if (identityForConsume) {
        const ent = await readUserEntitlements(env, identityForConsume.uid)
        if (ent?.plan === 'free') {
          try {
            await consumeFreeCircular(env, identityForConsume.uid)
          } catch (e) {
            if (e instanceof QuotaLimitReachedError) {
              return json({ error: e.message, code: e.code }, 403)
            }
            if (e instanceof QuotaUnavailableError) {
              return json({ error: 'Quota consumption failed', code: 'quota_unavailable' }, 503)
            }
            throw e
          }
        }
      }

      return json({
        ok: true,
        provider: 'valhalla',
        bikeType,
        routeType,
        objectiveMatch: best.withinTolerance ? 'within_tolerance' : 'closest',
        objectiveDistanceError: best.distErr,
        objectiveElevationError: best.elevErr,
        objectiveElevationGainMeters: best.elevationGainMeters,
        ...primary,
        alternatives,
        maxRouteOptions,
      })
    }

    // A→B and out-and-back
    if (waypoints.length < 2) {
      return json({ error: 'At least two waypoints required' }, 400)
    }
    const pts =
      routeType === 'out_and_back' ? [...waypoints, waypoints[0]] : waypoints
    const locations = pts.map((w) => ({ lat: w.lat, lon: w.lng, type: 'break' }))
    const wantsOptions =
      wantAlternatives &&
      (routeType === 'a_to_b' || routeType === 'out_and_back' || routeType === 'map_trace')
    const spanM = haversine(
      [waypoints[0].lng, waypoints[0].lat],
      [waypoints[waypoints.length - 1].lng, waypoints[waypoints.length - 1].lat],
    )
    // Long corridors + native alternates/enrich hit Cloudflare CPU (1102).
    // Return a solid primary; the browser tops up with cheap via-detours.
    const longSpan = spanM >= 32000
    const result =
      wantsOptions && !longSpan
        ? await routeLocationsWithOptions(
            env,
            locations,
            costing,
            language,
            routeType === 'out_and_back' ? 'out_and_back' : 'a_to_b',
          )
        : await resolveRouteLocations(env, locations, costing, language, {
            elevationIntervalM: routeType === 'out_and_back' || longSpan ? 45 : ROUTE_ELEVATION_INTERVAL_M,
            ...(wantsOptions && !longSpan ? { alternates: 2 } : {}),
          })
    return json({
      ok: true,
      provider: 'valhalla',
      bikeType,
      routeType,
      ...result,
      alternatives: result.alternatives?.slice(0, maxRouteOptions - 1),
      maxRouteOptions,
    })
  } catch (error) {
    if (error instanceof QuotaUnavailableError) {
      console.error('[bike-route] quota unavailable')
      return json({ error: 'Quota check unavailable', code: 'quota_unavailable' }, 503)
    }
    const errorName = error instanceof Error ? error.name : 'UnknownError'
    // Valhalla responde 4xx cuando no hay ruta posible entre los puntos (p. ej. mar entre
    // medias o un punto lejos de cualquier vía): es «sin ruta», no un fallo del motor.
    const upstreamNoRoute =
      error instanceof Error && /^Valhalla route 400\b|^No route found$/.test(error.message)
    if (upstreamNoRoute) {
      console.warn('[bike-route] no route between points')
      return json({ error: 'No route found', code: 'no_route' }, 404)
    }
    console.error('[bike-route] handler failed', { errorName })
    return json(
      { error: 'No se pudo calcular la ruta en este momento.', code: 'provider_error' },
      502,
    )
  }
}

/** Idioma de las indicaciones de Valhalla para el idioma de la app. */
export function valhallaLanguage(language: string | undefined): string {
  switch ((language || 'es').toLowerCase().split('-')[0]) {
    case 'en':
      return 'en-US'
    case 'ca':
      return 'ca-ES'
    case 'pt':
      return 'pt-PT'
    case 'fr':
      return 'fr-FR'
    default:
      return 'es-ES'
  }
}
