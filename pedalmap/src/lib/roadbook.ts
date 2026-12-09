import type { RouteDraft } from '@/domain/types'
import type { RoutePoi } from '@/domain/routePoiCatalog'
import { ROUTE_POI_CATEGORY_LABELS, spreadPoisAlongRoute } from '@/domain/routePoiCatalog'
import { analyseRouteClimbs } from '@/domain/climbAnalysis'
import { t } from '@/i18n/i18n'
import { dataLabel } from '@/i18n/dataLabels'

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
    road: t('bike.road.label'),
    mtb: t('bike.mtb.label'),
    gravel: t('bike.gravel.label'),
    urban: t('bike.urban.label'),
    ebike: t('bike.ebike.label'),
  }
  return labels[route.bikeType]
}

function routeTypeLabel(route: RouteDraft): string {
  const labels: Record<RouteDraft['type'], string> = {
    a_to_b: t('roadbook.typeAB'),
    circular: t('roadbook.typeCircular'),
    out_and_back: t('routeMode.outAndBack'),
    map_trace: t('roadbook.typeTrace'),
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
    name: poi.name?.trim() && poi.name.trim() !== poi.label ? poi.name.trim() : dataLabel(poi.label),
    categoryLabel: dataLabel(ROUTE_POI_CATEGORY_LABELS[poi.category]),
    category: poi.category,
    subtype: dataLabel(poi.label),
    distanceAlongRouteMeters: poi.distanceAlongRouteMeters,
    distanceFromRouteMeters: poi.distanceFromRouteMeters,
    osmUrl: poi.osmUrl,
  }))

  const climbs = analyseRouteClimbs(route.elevationProfile)

  return {
    title: route.title.trim() || t('roadbook.defaultTitle'),
    bikeLabel: bikeLabel(route),
    routeTypeLabel: routeTypeLabel(route),
    waypoints: [...route.waypoints]
      .sort((a, b) => a.order - b.order)
      .map((waypoint) => ({
        order: waypoint.order,
        kind: waypoint.kind,
        kindLabel: waypoint.kind === 'start'
          ? t('roadbook.kStart')
          : waypoint.kind === 'end'
            ? t('roadbook.kEnd')
            : t('roadbook.kVia'),
        name: waypoint.name?.trim() || (
          waypoint.kind === 'start'
            ? t('roadbook.nStart')
            : waypoint.kind === 'end'
              ? t('roadbook.nEnd')
              : t('roadbook.nVia')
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
