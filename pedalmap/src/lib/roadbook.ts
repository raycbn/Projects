import type { RouteDraft } from '@/domain/types'
import type { RoutePoi } from '@/domain/routePoiCatalog'
import { ROUTE_POI_CATEGORY_LABELS, spreadPoisAlongRoute } from '@/domain/routePoiCatalog'
import { analyseRouteClimbs } from '@/domain/climbAnalysis'

export interface RoadbookWaypoint {
  order: number
  kind: 'start' | 'via' | 'end'
  kindLabel: string
  name: string
}

export interface RoadbookManeuver {
  distanceMeters: number
  instruction: string
  streetNames: string[]
  roundaboutExitCount?: number
}

export interface RoadbookPoint {
  id: string
  name: string
  categoryLabel: string
  category: RoutePoi['category']
  subtype: string
  distanceAlongRouteMeters: number
  distanceFromRouteMeters: number
  osmUrl: string
}

export interface RoadbookModel {
  title: string
  bikeLabel: string
  routeTypeLabel: string
  waypoints: RoadbookWaypoint[]
  maneuvers: RoadbookManeuver[]
  fallbackInstructions: string[]
  points: RoadbookPoint[]
  totalPoints: number
  omittedPoints: number
  climbs: ReturnType<typeof analyseRouteClimbs>['climbs']
  profileResolution: ReturnType<typeof analyseRouteClimbs>['profileResolution']
  manualSegmentCount: number
}

const MAX_PRINTED_POINTS = 50

function bikeLabel(route: RouteDraft): string {
  const labels: Record<RouteDraft['bikeType'], string> = {
    road: 'Carretera',
    mtb: 'MTB',
    gravel: 'Gravel',
    urban: 'Urbana',
    ebike: 'E-bike',
  }
  return labels[route.bikeType]
}

function routeTypeLabel(route: RouteDraft): string {
  const labels: Record<RouteDraft['type'], string> = {
    a_to_b: 'Punto a punto',
    circular: 'Circular',
    out_and_back: 'Ida y vuelta',
    map_trace: 'Trazado manual',
  }
  return labels[route.type]
}

export function buildRoadbookModel(route: RouteDraft, pois: RoutePoi[]): RoadbookModel {
  const routeDistance = Number.isFinite(route.stats.distanceMeters)
    ? Math.max(0, route.stats.distanceMeters)
    : 0

  const maneuvers = (route.maneuvers ?? [])
    .filter((maneuver) =>
      Number.isFinite(maneuver.distanceMeters) &&
      maneuver.distanceMeters >= 0 &&
      maneuver.distanceMeters <= routeDistance + 500 &&
      typeof maneuver.instruction === 'string' &&
      maneuver.instruction.trim().length > 0,
    )
    .map((maneuver) => ({
      distanceMeters: maneuver.distanceMeters,
      instruction: maneuver.instruction.trim(),
      streetNames: (maneuver.streetNames ?? []).filter(
        (name): name is string => typeof name === 'string' && name.trim().length > 0,
      ),
      roundaboutExitCount: Number.isFinite(maneuver.roundaboutExitCount)
        ? maneuver.roundaboutExitCount
        : undefined,
    }))
    .sort((a, b) => a.distanceMeters - b.distanceMeters)

  const fallbackInstructions = maneuvers.length
    ? []
    : (route.instructions ?? [])
        .filter((instruction) => typeof instruction === 'string' && instruction.trim().length > 0)
        .map((instruction) => instruction.trim())

  const orderedPoints = pois
    .filter((poi) =>
      Number.isFinite(poi.distanceAlongRouteMeters) &&
      poi.distanceAlongRouteMeters >= 0 &&
      Number.isFinite(poi.distanceFromRouteMeters) &&
      poi.distanceFromRouteMeters >= 0 &&
      typeof poi.osmUrl === 'string' &&
      poi.osmUrl.startsWith('https://www.openstreetmap.org/'),
    )
    .sort((a, b) => a.distanceAlongRouteMeters - b.distanceAlongRouteMeters)

  const points = spreadPoisAlongRoute(orderedPoints, MAX_PRINTED_POINTS).map((poi) => ({
    id: poi.id,
    name: poi.name?.trim() || poi.label,
    categoryLabel: ROUTE_POI_CATEGORY_LABELS[poi.category],
    category: poi.category,
    subtype: poi.subtype,
    distanceAlongRouteMeters: poi.distanceAlongRouteMeters,
    distanceFromRouteMeters: poi.distanceFromRouteMeters,
    osmUrl: poi.osmUrl,
  }))

  const climbs = analyseRouteClimbs(route.elevationProfile)

  return {
    title: route.title.trim() || 'Roadbook PedalMap',
    bikeLabel: bikeLabel(route),
    routeTypeLabel: routeTypeLabel(route),
    waypoints: [...route.waypoints]
      .sort((a, b) => a.order - b.order)
      .map((waypoint) => ({
        order: waypoint.order,
        kind: waypoint.kind,
        kindLabel: waypoint.kind === 'start'
          ? 'Salida'
          : waypoint.kind === 'end'
            ? 'Llegada'
            : 'Paso',
        name: waypoint.name?.trim() || (
          waypoint.kind === 'start'
            ? 'Punto de salida'
            : waypoint.kind === 'end'
              ? 'Punto de llegada'
              : 'Punto intermedio'
        ),
      })),
    maneuvers,
    fallbackInstructions,
    points,
    totalPoints: orderedPoints.length,
    omittedPoints: Math.max(0, orderedPoints.length - points.length),
    climbs: climbs.climbs,
    profileResolution: climbs.profileResolution,
    manualSegmentCount: route.routeSegments?.filter((segment) => segment.mode === 'manual').length ?? 0,
  }
}
