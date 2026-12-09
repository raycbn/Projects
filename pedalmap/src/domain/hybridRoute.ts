import type {
  ElevationPoint,
  RouteDraft,
  RouteDraftSegment,
  RouteGeometry,
  RouteManeuver,
  RouteStats,
  Waypoint,
} from '@/domain/types'
import {
  estimateDifficulty,
  estimateDurationSeconds,
  haversineMeters,
  pathDistanceMeters,
} from '@/lib/stats'
import { t } from '@/i18n/i18n'

const SEGMENT_JOIN_TOLERANCE_METERS = 50
const MANUAL_ANCHOR_TOLERANCE_METERS = 5

function segmentId(from: Waypoint, to: Waypoint): string {
  return `leg:${from.id}:${to.id}`
}

function toLatLng([lng, lat]: [number, number]) {
  return { lat, lng }
}

function cumulativeDistances(coordinates: [number, number][]): number[] {
  const distances = [0]
  for (let index = 1; index < coordinates.length; index += 1) {
    distances.push(
      distances[index - 1] +
        haversineMeters(toLatLng(coordinates[index - 1]), toLatLng(coordinates[index])),
    )
  }
  return distances
}

function nearestCoordinateIndex(
  coordinates: [number, number][],
  position: Waypoint['position'],
  minimumIndex = 0,
): number {
  let nearestIndex = Math.min(minimumIndex, Math.max(0, coordinates.length - 1))
  let nearestDistance = Number.POSITIVE_INFINITY
  for (let index = nearestIndex; index < coordinates.length; index += 1) {
    const distance = haversineMeters(position, toLatLng(coordinates[index]))
    if (distance < nearestDistance) {
      nearestDistance = distance
      nearestIndex = index
    }
  }
  return nearestIndex
}

function segmentFromGeometry(
  draft: RouteDraft,
  from: Waypoint,
  to: Waypoint,
  startIndex: number,
  endIndex: number,
  distances: number[],
): RouteDraftSegment {
  const coordinates = draft.geometry.coordinates
  const start = Math.min(startIndex, coordinates.length - 1)
  const end = Math.max(start, Math.min(endIndex, coordinates.length - 1))
  const sliced = coordinates.slice(start, end + 1)
  const geometry: RouteGeometry = {
    type: 'LineString',
    coordinates:
      sliced.length >= 2
        ? sliced
        : [
            [from.position.lng, from.position.lat],
            [to.position.lng, to.position.lat],
          ],
  }
  const startDistance = distances[start] ?? 0
  const endDistance = distances[end] ?? startDistance
  const elevationProfile: ElevationPoint[] = draft.elevationProfile
    .filter(
      (point) =>
        point.distanceMeters >= startDistance - 1 &&
        point.distanceMeters <= endDistance + 1,
    )
    .map((point) => ({
      ...point,
      distanceMeters: Math.max(0, point.distanceMeters - startDistance),
    }))

  return {
    id: segmentId(from, to),
    fromWaypointId: from.id,
    toWaypointId: to.id,
    mode: 'automatic',
    geometry,
    ...(elevationProfile.length ? { elevationProfile } : {}),
  }
}

function hasAnchoredEndpoints(
  segment: RouteDraftSegment,
  from: Waypoint,
  to: Waypoint,
): boolean {
  const coordinates = segment.geometry.coordinates
  if (coordinates.length < 2) return false
  const first = toLatLng(coordinates[0])
  const last = toLatLng(coordinates[coordinates.length - 1])
  return (
    haversineMeters(first, from.position) <= MANUAL_ANCHOR_TOLERANCE_METERS &&
    haversineMeters(last, to.position) <= MANUAL_ANCHOR_TOLERANCE_METERS
  )
}

/**
 * Split a route at its ordered waypoints. Existing user-defined segments are
 * retained only while their endpoints still match the current waypoint pair.
 */
export function createEditableRouteSegments(draft: RouteDraft): RouteDraftSegment[] {
  const waypoints = [...draft.waypoints].sort((a, b) => a.order - b.order)
  const coordinates = draft.geometry.coordinates
  if (coordinates.length < 2 || waypoints.length === 0) return []

  const existing = new Map((draft.routeSegments ?? []).map((segment) => [segment.id, segment]))
  const distances = cumulativeDistances(coordinates)

  if (waypoints.length === 1 || draft.type === 'out_and_back') {
    const point = waypoints.find((waypoint) => waypoint.kind === 'start') ?? waypoints[0]
    const id = segmentId(point, point)
    const saved = existing.get(id)
    if (saved && hasAnchoredEndpoints(saved, point, point)) return [{ ...saved }]
    return [{
      id,
      fromWaypointId: point.id,
      toWaypointId: point.id,
      mode: 'automatic',
      geometry: draft.geometry,
      elevationProfile: draft.elevationProfile,
    }]
  }

  const indices: number[] = []
  let minimumIndex = 0
  for (const waypoint of waypoints) {
    const index = nearestCoordinateIndex(coordinates, waypoint.position, minimumIndex)
    indices.push(index)
    minimumIndex = index
  }

  const segments: RouteDraftSegment[] = []
  for (let index = 0; index < waypoints.length - 1; index += 1) {
    const from = waypoints[index]
    const to = waypoints[index + 1]
    if (!from || !to) continue
    const id = segmentId(from, to)
    const saved = existing.get(id)
    if (saved && hasAnchoredEndpoints(saved, from, to)) {
      segments.push({ ...saved })
      continue
    }
    segments.push(
      segmentFromGeometry(
        draft,
        from,
        to,
        indices[index] ?? 0,
        indices[index + 1] ?? coordinates.length - 1,
        distances,
      ),
    )
  }
  return segments
}

export function buildManualSegmentGeometry(
  points: RouteDraftSegment['geometry']['coordinates'],
): RouteGeometry {
  return { type: 'LineString', coordinates: points.map(([lng, lat]) => [lng, lat]) }
}

export function getManualSegmentCount(segments: RouteDraftSegment[] | undefined): number {
  return segments?.filter((segment) => segment.mode === 'manual').length ?? 0
}

function appendCoordinates(
  target: [number, number][],
  next: [number, number][],
  segmentLabel: string,
): void {
  if (next.length < 2) {
    throw new Error(`${segmentLabel}: el tramo debe contener al menos dos puntos.`)
  }
  if (target.length > 0) {
    const previous = toLatLng(target[target.length - 1])
    const first = toLatLng(next[0])
    const gap = haversineMeters(previous, first)
    if (gap > SEGMENT_JOIN_TOLERANCE_METERS) {
      throw new Error(`${segmentLabel}: el tramo no conecta con el anterior. Revisa sus extremos.`)
    }
    if (gap > 1) target.push(next[0])
    target.push(...next.slice(1))
  } else {
    target.push(...next)
  }
}

export function composeRouteSegmentGeometry(segments: RouteDraftSegment[]): RouteGeometry {
  if (!segments.length) throw new Error(t('hybrid.noSegments'))
  const coordinates: [number, number][] = []
  for (const [index, segment] of segments.entries()) {
    appendCoordinates(coordinates, segment.geometry.coordinates, t('routeTitle.segment', { n: index + 1 }))
  }
  return { type: 'LineString', coordinates }
}

function offsetManeuvers(
  maneuvers: RouteManeuver[] | undefined,
  distanceOffset: number,
): RouteManeuver[] {
  return (maneuvers ?? []).map((maneuver) => ({
    ...maneuver,
    distanceMeters: maneuver.distanceMeters + distanceOffset,
  }))
}

/**
 * Compose independently routed automatic legs with exact user-drawn manual
 * legs. Manual legs contribute distance/time only; their elevation and
 * surface are deliberately not fabricated.
 */
export function composeHybridRouteDraft(
  base: RouteDraft,
  segments: RouteDraftSegment[],
): RouteDraft {
  if (!segments.length) throw new Error(t('hybrid.noSegments'))
  const coordinates: [number, number][] = []
  const elevationProfile: ElevationPoint[] = []
  const instructions: string[] = []
  const maneuvers: RouteManeuver[] = []
  let distanceOffset = 0
  let elevationGainMeters = 0
  let elevationLossMeters = 0
  let durationSeconds = 0
  let allAutomaticHaveElevation = true
  let allAutomaticHaveSurface = true
  let highestPointMeters = Number.NEGATIVE_INFINITY
  let lowestPointMeters = Number.POSITIVE_INFINITY
  let significantClimbs = 0

  for (const [index, segment] of segments.entries()) {
    const label = t('routeTitle.segment', { n: index + 1 })
    const segmentDistance = segment.stats?.distanceMeters ??
      pathDistanceMeters(segment.geometry.coordinates.map(toLatLng))
    appendCoordinates(coordinates, segment.geometry.coordinates, label)

    if (segment.mode === 'manual') {
      allAutomaticHaveElevation = false
      allAutomaticHaveSurface = false
      durationSeconds += estimateDurationSeconds(segmentDistance, 0, base.bikeType)
    } else {
      const stats: RouteStats | undefined = segment.stats
      if (!stats) {
        allAutomaticHaveElevation = false
        allAutomaticHaveSurface = false
        durationSeconds += estimateDurationSeconds(segmentDistance, 0, base.bikeType)
      } else {
        elevationGainMeters += stats.elevationGainMeters
        elevationLossMeters += stats.elevationLossMeters
        durationSeconds += stats.estimatedDurationSeconds
        significantClimbs += stats.significantClimbs ?? 0
        if (stats.highestPointMeters !== undefined) {
          highestPointMeters = Math.max(highestPointMeters, stats.highestPointMeters)
        }
        if (stats.lowestPointMeters !== undefined) {
          lowestPointMeters = Math.min(lowestPointMeters, stats.lowestPointMeters)
        }
        if (!segment.elevationProfile?.length) allAutomaticHaveElevation = false
        if (!stats.surfaceStats || !segment.surfaceEdges?.length) allAutomaticHaveSurface = false
      }

      const profile = segment.elevationProfile ?? []
      for (const point of profile) {
        elevationProfile.push({
          ...point,
          distanceMeters: point.distanceMeters + distanceOffset,
        })
      }
      instructions.push(...(segment.instructions ?? []))
      maneuvers.push(...offsetManeuvers(segment.maneuvers, distanceOffset))
    }
    distanceOffset += segmentDistance
  }

  const hasManualSegments = segments.some((segment) => segment.mode === 'manual')
  const totalDistance = pathDistanceMeters(coordinates.map(toLatLng))
  const hasCompleteElevation = allAutomaticHaveElevation && !hasManualSegments
  const hasCompleteSurface = allAutomaticHaveSurface && !hasManualSegments

  return {
    ...base,
    geometry: { type: 'LineString', coordinates },
    // A mixed route must not draw a continuous elevation profile through unknown terrain.
    elevationProfile: hasCompleteElevation ? elevationProfile : [],
    stats: {
      distanceMeters: Math.round(totalDistance),
      elevationGainMeters: Math.round(elevationGainMeters),
      elevationLossMeters: Math.round(elevationLossMeters),
      estimatedDurationSeconds: Math.round(durationSeconds),
      difficulty: estimateDifficulty(totalDistance, elevationGainMeters),
      ...(hasCompleteElevation && Number.isFinite(highestPointMeters)
        ? { highestPointMeters: Math.round(highestPointMeters) }
        : {}),
      ...(hasCompleteElevation && Number.isFinite(lowestPointMeters)
        ? { lowestPointMeters: Math.round(lowestPointMeters) }
        : {}),
      ...(hasCompleteElevation ? { significantClimbs } : {}),
    },
    instructions: instructions.length ? instructions : undefined,
    maneuvers: maneuvers.length ? maneuvers : undefined,
    surfaceEdges: hasCompleteSurface
      ? segments.flatMap((segment) => segment.surfaceEdges ?? [])
      : undefined,
    routeOptions: undefined,
    selectedOptionId: undefined,
    alternatives: undefined,
    bestWindWindow: undefined,
    objectiveMatch: undefined,
    objectiveDistanceError: undefined,
    objectiveElevationError: undefined,
    objectiveElevationGainMeters: undefined,
    routeSegments: segments.map((segment) => ({ ...segment })),
  }
}
