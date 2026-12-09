import { createRoutingProvider } from '@/adapters/routing/createRoutingProvider'
import { routingRequestSchema } from '@/domain/schemas'
import type {
  BikeType,
  RouteDraft,
  RoutePreference,
  RouteType,
  RoutingResult,
  Waypoint,
} from '@/domain/types'
import { RoutingError } from '@/domain/types'
import { rankRouteOptions } from '@/lib/routeOptions'
import { approximatePlaceName, isCurrentLocationLabel } from '@/lib/approximatePlace'
import { shortPlaceNameForTitle } from '@/lib/shortPlaceName'
import { applySteepnessToStats } from '@/lib/steepness'
import { getLocale } from '@/i18n/i18n'
import { t } from '@/i18n/i18n'

export interface CalculateRouteInput {
  waypoints: Waypoint[]
  bikeType: BikeType
  preferences: RoutePreference[]
  routeType: RouteType
  title?: string
  circularDistanceMeters?: number
  targetElevationGainMeters?: number
  circularSeed?: number
  circularHeadingDeg?: number
  wantAlternatives?: boolean
}

export class RouteService {
  private readonly provider: ReturnType<typeof createRoutingProvider>

  constructor(provider = createRoutingProvider()) {
    this.provider = provider
  }

  isRoutingConfigured(): boolean {
    return this.provider.isConfigured()
  }

  async calculate(input: CalculateRouteInput): Promise<RouteDraft> {
    const sorted = [...input.waypoints].sort((a, b) => a.order - b.order)

    const parsed = routingRequestSchema.safeParse({
      waypoints: sorted.map((w) => w.position),
      bikeType: input.bikeType,
      preferences: input.preferences,
      // Trazar en mapa uses the same point-to-point engine as A → B.
      routeType: input.routeType === 'map_trace' ? 'a_to_b' : input.routeType,
      language: getLocale(),
      circularDistanceMeters: input.circularDistanceMeters,
      targetElevationGainMeters: input.targetElevationGainMeters,
      circularSeed: input.circularSeed,
      circularHeadingDeg: input.circularHeadingDeg,
      wantAlternatives: input.wantAlternatives,
    })

    if (!parsed.success) {
      throw new RoutingError(t('apiErr.invalid_body'), 'invalid_request', parsed.error)
    }

    const result: RoutingResult = await this.provider.calculateRoute(parsed.data)
    const titleName = async (w: Waypoint | undefined): Promise<string | undefined> => {
      if (!w?.name) return undefined
      if (isCurrentLocationLabel(w.name)) {
        // Nunca «Circular desde Estoy aquí»: zona aproximada o nada.
        const approx = input.title ? null : await approximatePlaceName(w.position, { timeoutMs: 2500 })
        return approx ? shortPlaceNameForTitle(approx) : undefined
      }
      return shortPlaceNameForTitle(w.name)
    }
    const startName = await titleName(sorted[0])
    const endName = await titleName(sorted[sorted.length - 1])
    const title =
      input.title ||
      (input.routeType === 'circular'
        ? t('routeTitle.circular', { name: startName ?? t('routeTitle.start') })
        : input.routeType === 'map_trace'
          ? startName && endName
            ? t('routeTitle.traced', { from: startName, to: endName })
            : t('routeTitle.tracedNoNames')
          : startName && endName
            ? `${startName} → ${endName}`
            : t('routeTitle.new'))

    const candidates = [
      {
        geometry: result.geometry,
        elevationProfile: result.elevationProfile,
        stats: applySteepnessToStats(result.stats, result.elevationProfile, input.bikeType),
        instructions: result.rawInstructions,
        maneuvers: result.rawManeuvers,
        surfaceEdges: result.surfaceEdges,
        objectiveMatch: result.objectiveMatch,
        objectiveDistanceError: result.objectiveDistanceError,
        objectiveElevationError: result.objectiveElevationError,
        objectiveElevationGainMeters: result.objectiveElevationGainMeters,
      },
      ...(result.alternatives ?? []).map((alt) => ({
        geometry: alt.geometry,
        elevationProfile: alt.elevationProfile,
        stats: applySteepnessToStats(alt.stats, alt.elevationProfile, input.bikeType),
        instructions: alt.rawInstructions ?? result.rawInstructions,
        maneuvers: alt.rawManeuvers ?? result.rawManeuvers,
        surfaceEdges: alt.surfaceEdges ?? result.surfaceEdges,
        objectiveMatch: alt.objectiveMatch,
        objectiveDistanceError: alt.objectiveDistanceError,
        objectiveElevationError: alt.objectiveElevationError,
        objectiveElevationGainMeters: alt.objectiveElevationGainMeters,
      })),
    ]

    const ranked = rankRouteOptions(candidates)
    const extras = ranked.routeOptions.filter((o) => o.id !== ranked.selectedOptionId)

    return {
      title,
      type: input.routeType,
      bikeType: input.bikeType,
      preferences: input.preferences,
      waypoints: sorted,
      geometry: ranked.active.geometry,
      elevationProfile: ranked.active.elevationProfile,
      stats: ranked.active.stats,
      circularDistanceMeters: input.circularDistanceMeters,
      targetElevationGainMeters: input.targetElevationGainMeters,
      circularSeed: input.circularSeed,
      instructions: ranked.active.instructions,
      maneuvers: ranked.active.maneuvers,
      surfaceEdges: ranked.active.surfaceEdges,
      routeOptions: ranked.routeOptions.length > 1 ? ranked.routeOptions : undefined,
      selectedOptionId: ranked.routeOptions.length > 1 ? ranked.selectedOptionId : undefined,
      // Legacy field: non-selected options only (older UI).
      alternatives: extras.length ? extras : undefined,
      objectiveMatch: result.objectiveMatch,
      objectiveDistanceError: result.objectiveDistanceError,
      objectiveElevationError: result.objectiveElevationError,
      objectiveElevationGainMeters: result.objectiveElevationGainMeters,
    }
  }
}

export const routeService = new RouteService()
