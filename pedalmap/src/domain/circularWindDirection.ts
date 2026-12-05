import type { RouteGeometry, RouteStats } from '@/domain/types'
import { haversineMeters } from '@/lib/routeGeometry'
import { windRelativeFactor } from '@/lib/wind'
import { buildWeatherTimeline, type RouteWeatherTimeline } from '@/domain/routeWeatherTimeline'
import type { RouteWeatherForecast } from '@/services/WeatherService'

export type CircularDirectionName = 'horario' | 'antihorario'

export interface CircularWindMetric {
  direction: CircularDirectionName
  averageReturnHeadwindKmh: number
  averageReturnCrosswindKmh: number
  returnWindLoadKmh: number
  averageWholeRouteHeadwindKmh: number
  averageWholeRouteCrosswindKmh: number
  wholeRouteWindLoadKmh: number
}

export interface CircularWindDirectionResult {
  status: 'recommended' | 'neutral' | 'not_closed' | 'coarse_forecast' | 'insufficient_data'
  original: CircularWindMetric
  reversed: CircularWindMetric
  recommended: 'original' | 'reversed' | null
  advantageKmh: number
  message: string
}

const MAX_LOOP_GAP_METERS = 100
const MIN_DIRECTION_ADVANTAGE_KMH = 2
const CROSSWIND_WEIGHT = 0.35

function loopDirection(geometry: RouteGeometry): CircularDirectionName {
  let signedArea = 0
  const coordinates = geometry.coordinates
  for (let i = 0; i + 1 < coordinates.length; i += 1) {
    const [x1, y1] = coordinates[i]
    const [x2, y2] = coordinates[i + 1]
    signedArea += x1 * y2 - x2 * y1
  }
  return signedArea >= 0 ? 'antihorario' : 'horario'
}

function sampleWeights(points: RouteWeatherTimeline['points']): number[] {
  return points.map((point, index) => {
    const previous = points[index - 1]?.distanceAlongRouteMeters
    const next = points[index + 1]?.distanceAlongRouteMeters
    if (previous == null && next == null) return 1
    if (previous == null) return Math.max(1, (next! - point.distanceAlongRouteMeters) / 2)
    if (next == null) return Math.max(1, (point.distanceAlongRouteMeters - previous) / 2)
    return Math.max(1, (next - previous) / 2)
  })
}

function weightedAverage(values: number[], weights: number[]): number {
  const totalWeight = weights.reduce((sum, weight) => sum + weight, 0)
  if (!totalWeight) return 0
  return values.reduce((sum, value, index) => sum + value * weights[index], 0) / totalWeight
}

function metricForTimeline(
  timeline: RouteWeatherTimeline,
  direction: CircularDirectionName,
): CircularWindMetric | null {
  const points = timeline.points
  if (points.length < 2) return null
  if (points.some((point) =>
    point.forecastIntervalHours !== 1 ||
    point.routeBearingDeg == null ||
    !Number.isFinite(point.windSpeedKmh) ||
    !Number.isFinite(point.windDirectionDeg),
  )) return null

  const weights = sampleWeights(points)
  const wholeHeadwind = points.map((point) => {
    const factor = windRelativeFactor(point.routeBearingDeg!, point.windDirectionDeg)
    return Math.max(0, factor * point.windSpeedKmh)
  })
  const wholeCrosswind = points.map((point) => {
    const factor = windRelativeFactor(point.routeBearingDeg!, point.windDirectionDeg)
    return Math.sqrt(Math.max(0, 1 - factor * factor)) * point.windSpeedKmh
  })

  const totalDistance = points[points.length - 1].distanceAlongRouteMeters
  const returnPoints = points.filter((point) => point.distanceAlongRouteMeters >= totalDistance / 2)
  if (returnPoints.length < 2) return null
  const returnHeadwind = returnPoints.map((point) => {
    const factor = windRelativeFactor(point.routeBearingDeg!, point.windDirectionDeg)
    return Math.max(0, factor * point.windSpeedKmh)
  })
  const returnCrosswind = returnPoints.map((point) => {
    const factor = windRelativeFactor(point.routeBearingDeg!, point.windDirectionDeg)
    return Math.sqrt(Math.max(0, 1 - factor * factor)) * point.windSpeedKmh
  })
  const returnWeights = sampleWeights(returnPoints)

  const averageReturnHeadwindKmh = weightedAverage(returnHeadwind, returnWeights)
  const averageReturnCrosswindKmh = weightedAverage(returnCrosswind, returnWeights)
  const averageWholeRouteHeadwindKmh = weightedAverage(wholeHeadwind, weights)
  const averageWholeRouteCrosswindKmh = weightedAverage(wholeCrosswind, weights)

  return {
    direction,
    averageReturnHeadwindKmh,
    averageReturnCrosswindKmh,
    returnWindLoadKmh: averageReturnHeadwindKmh + CROSSWIND_WEIGHT * averageReturnCrosswindKmh,
    averageWholeRouteHeadwindKmh,
    averageWholeRouteCrosswindKmh,
    wholeRouteWindLoadKmh: averageWholeRouteHeadwindKmh + CROSSWIND_WEIGHT * averageWholeRouteCrosswindKmh,
  }
}

export function evaluateCircularWindDirections(
  geometry: RouteGeometry,
  stats: RouteStats,
  timeline: RouteWeatherTimeline,
): CircularWindDirectionResult {
  const unavailable = (
    status: CircularWindDirectionResult['status'],
    message: string,
  ): CircularWindDirectionResult => ({
    status,
    original: emptyMetric(loopDirection(geometry)),
    reversed: emptyMetric(loopDirection(geometry) === 'horario' ? 'antihorario' : 'horario'),
    recommended: null,
    advantageKmh: 0,
    message,
  })

  const coordinates = geometry.coordinates
  if (
    coordinates.length < 4 ||
    haversineMeters(
      { lat: coordinates[0][1], lng: coordinates[0][0] },
      { lat: coordinates[coordinates.length - 1][1], lng: coordinates[coordinates.length - 1][0] },
    ) > MAX_LOOP_GAP_METERS
  ) {
    return unavailable('not_closed', 'El trazado no cierra suficientemente para comparar ambos sentidos.')
  }

  if (!timeline.hours?.length || !timeline.timezone || !timeline.startTime || timeline.degraded) {
    return unavailable('insufficient_data', 'No hay una previsión completa para comparar los dos sentidos.')
  }
  if (timeline.points.some((point) =>
    point.forecastIntervalHours != null && point.forecastIntervalHours !== 1,
  )) {
    return unavailable(
      'coarse_forecast',
      'La previsión disponible ya no es horaria. No recomendamos un sentido usando muestras espaciadas cada seis horas.',
    )
  }

  const originalDirection = loopDirection(geometry)
  const reversedDirection = originalDirection === 'horario' ? 'antihorario' : 'horario'
  const forecast: RouteWeatherForecast = {
    latitude: 0,
    longitude: 0,
    timezone: timeline.timezone,
    routeBearingDeg: null,
    routeBearingLabel: null,
    hours: timeline.hours,
    windows: [],
    attribution: timeline.provider,
  }
  const startTime = new Date(timeline.startTime)
  if (Number.isNaN(startTime.getTime())) {
    return unavailable('insufficient_data', 'No se conoce la hora de salida seleccionada.')
  }

  const originalTimeline = buildWeatherTimeline(geometry, forecast, stats, { startTime })
  const reversedTimeline = buildWeatherTimeline(
    { ...geometry, coordinates: [...coordinates].reverse() },
    forecast,
    stats,
    { startTime },
  )

  if ([
    ...originalTimeline.points,
    ...reversedTimeline.points,
  ].some((point) => point.forecastIntervalHours !== 1)) {
    return unavailable(
      'coarse_forecast',
      'La previsión disponible ya no es horaria. No recomendamos un sentido usando muestras espaciadas cada seis horas.',
    )
  }

  const original = metricForTimeline(originalTimeline, originalDirection)
  const reversed = metricForTimeline(reversedTimeline, reversedDirection)
  if (!original || !reversed) {
    return unavailable('insufficient_data', 'Faltan muestras horarias suficientes a lo largo de la ruta.')
  }

  // The return half is weighted for the specific cycling use case: avoid a hard headwind late in the ride.
  const advantageKmh = original.returnWindLoadKmh - reversed.returnWindLoadKmh
  if (Math.abs(advantageKmh) < MIN_DIRECTION_ADVANTAGE_KMH) {
    return {
      status: 'neutral',
      original,
      reversed,
      recommended: null,
      advantageKmh,
      message: 'La diferencia entre ambos sentidos es pequeña con la previsión actual.',
    }
  }

  const recommended = advantageKmh > 0 ? 'reversed' : 'original'
  return {
    status: 'recommended',
    original,
    reversed,
    recommended,
    advantageKmh: Math.abs(advantageKmh),
    message: recommended === 'reversed'
      ? `La previsión favorece el sentido ${reversedDirection} para reducir la carga de viento en la vuelta.`
      : `La previsión favorece el sentido ${originalDirection} para reducir la carga de viento en la vuelta.`,
  }
}

function emptyMetric(direction: CircularDirectionName): CircularWindMetric {
  return {
    direction,
    averageReturnHeadwindKmh: 0,
    averageReturnCrosswindKmh: 0,
    returnWindLoadKmh: 0,
    averageWholeRouteHeadwindKmh: 0,
    averageWholeRouteCrosswindKmh: 0,
    wholeRouteWindLoadKmh: 0,
  }
}
