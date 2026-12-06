import { DEFAULT_WEATHER_ATTRIBUTION, type WeatherProviderId } from '@/services/WeatherService'
import type { HourlyWeatherPoint, RouteWeatherForecast } from '@/services/WeatherService'
import type { RouteGeometry, RouteStats } from '@/domain/types'
import {
  cumulativeDistances,
  estimatedArrivalMinutes,
  pointAtDistance,
  sampleRoutePoints,
} from '@/lib/routeGeometry'
import { bearingDegrees, windRelativeFactor, windRelativeLabel } from '@/lib/wind'
import { nowWallClockInZone } from '@/lib/weatherFormat'

export interface RouteWeatherPoint {
  timestamp: string
  distanceAlongRouteMeters: number
  estimatedArrivalMinutes: number
  /** Local direction of travel at this sample, not a whole-route average. */
  routeBearingDeg?: number
  /** Actual spacing of the upstream forecast sample used for this point. */
  forecastIntervalHours?: number
  temperatureC: number
  apparentTemperatureC?: number
  uvIndex?: number
  precipitationMm: number
  precipitationAvailable: boolean
  precipitationPeriodHours: number
  precipitationProbabilityPercent?: number
  windSpeedKmh: number
  windDirectionDeg: number
  windGustsKmh: number
  windGustAvailable: boolean
  relativeWind: 'cara' | 'lateral' | 'cola'
  source: WeatherProviderId
  forecastIssuedAt: string
}

export interface RouteWeatherTimeline {
  points: RouteWeatherPoint[]
  degraded: boolean
  reason?: string
  provider: string
  forecastIssuedAt: string
  hours?: HourlyWeatherPoint[]
  timezone?: string
  startTime?: string
}

export interface BuildWeatherTimelineOptions {
  startTime?: Date
  sampleIntervalMeters?: number
}

export type WeatherTimelineReferenceSource = 'manual' | 'best_departure' | 'fallback'

export interface WeatherTimelineReference {
  startTime: Date
  source: WeatherTimelineReferenceSource
}

export function getWeatherTimelineReference(opts: {
  manualTime?: Date | null
  departureStartTime?: Date | null
}): WeatherTimelineReference {
  if (opts.manualTime) {
    return { startTime: opts.manualTime, source: 'manual' }
  }
  const recommendedStart = opts.departureStartTime
  if (recommendedStart) {
    return { startTime: recommendedStart, source: 'best_departure' }
  }
  return { startTime: new Date(), source: 'fallback' }
}

const DEFAULT_SAMPLE_INTERVAL_METERS = 5000

function windRelative(routeBearingDeg: number | null, windDirectionDeg: number): 'cara' | 'lateral' | 'cola' {
  if (routeBearingDeg == null) return 'lateral'
  return windRelativeLabel(windRelativeFactor(routeBearingDeg, windDirectionDeg))
}

function routeBearingAtDistance(
  coordinates: Array<{ lat: number; lng: number }>,
  cumulative: number[],
  distanceMeters: number,
): number | null {
  const point = pointAtDistance(coordinates, cumulative, distanceMeters)
  if (!point) return null
  const from = coordinates[point.index]
  const to = coordinates[Math.min(point.index + 1, coordinates.length - 1)]
  if (!from || !to) return null
  return bearingDegrees(from, to)
}

function wallClockEpoch(isoLocal: string): number {
  const match = isoLocal.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/)
  if (!match) return Number.NaN
  return Date.UTC(
    Number(match[1]),
    Number(match[2]) - 1,
    Number(match[3]),
    Number(match[4]),
    Number(match[5]),
  )
}

function closestHour(
  hours: HourlyWeatherPoint[],
  targetLocalStamp: string,
): HourlyWeatherPoint | null {
  if (!hours.length) return null
  const targetEpoch = wallClockEpoch(targetLocalStamp)
  if (!Number.isFinite(targetEpoch)) return null

  let best = hours[0]
  let bestDiff = Math.abs(wallClockEpoch(best.time) - targetEpoch)
  for (let i = 1; i < hours.length; i += 1) {
    const diff = Math.abs(wallClockEpoch(hours[i].time) - targetEpoch)
    if (diff < bestDiff) {
      bestDiff = diff
      best = hours[i]
    }
  }
  return best
}

export function buildWeatherTimeline(
  geometry: RouteGeometry,
  forecast: RouteWeatherForecast,
  stats: RouteStats,
  opts: BuildWeatherTimelineOptions = {},
): RouteWeatherTimeline {
  const startTime = opts.startTime ?? new Date()
  const interval = opts.sampleIntervalMeters ?? DEFAULT_SAMPLE_INTERVAL_METERS
  const coords = geometry.coordinates.map(([lng, lat]) => ({ lat, lng }))
  const cumulative = cumulativeDistances(coords)

  const samples = sampleRoutePoints(coords, interval)
  if (!samples.length) {
    return {
      points: [],
      degraded: true,
      reason: 'no_geometry',
      provider: forecast.attribution || DEFAULT_WEATHER_ATTRIBUTION,
      forecastIssuedAt: new Date().toISOString(),
      hours: forecast.hours,
      timezone: forecast.timezone,
      startTime: startTime.toISOString(),
    }
  }

  if (!forecast.hours.length) {
    return {
      points: [],
      degraded: true,
      reason: 'no_forecast',
      provider: forecast.attribution || DEFAULT_WEATHER_ATTRIBUTION,
      forecastIssuedAt: new Date().toISOString(),
      hours: forecast.hours,
      timezone: forecast.timezone,
      startTime: startTime.toISOString(),
    }
  }

  const timeZone = forecast.timezone || 'UTC'
  const source: WeatherProviderId = forecast.provider ?? 'met-norway'
  const points: RouteWeatherPoint[] = samples.map((sample) => {
    const arrival = new Date(startTime.getTime() + estimatedArrivalMinutes(sample.distanceMeters, stats.distanceMeters, stats.estimatedDurationSeconds) * 60_000)
    const arrivalLocalStamp = nowWallClockInZone(timeZone, arrival)
    const hour = closestHour(forecast.hours, arrivalLocalStamp)
    if (!hour) {
      return {
        timestamp: arrivalLocalStamp,
        distanceAlongRouteMeters: Math.round(sample.distanceMeters),
        estimatedArrivalMinutes: estimatedArrivalMinutes(sample.distanceMeters, stats.distanceMeters, stats.estimatedDurationSeconds),
        routeBearingDeg: routeBearingAtDistance(coords, cumulative, sample.distanceMeters) ?? undefined,
        forecastIntervalHours: undefined,
        temperatureC: 0,
        precipitationMm: 0,
        precipitationAvailable: false,
        precipitationPeriodHours: 1,
        windSpeedKmh: 0,
        windDirectionDeg: 0,
        windGustsKmh: 0,
        windGustAvailable: false,
        relativeWind: 'lateral',
        source,
        forecastIssuedAt: new Date().toISOString(),
      }
    }
    return {
      timestamp: arrivalLocalStamp,
      distanceAlongRouteMeters: Math.round(sample.distanceMeters),
      estimatedArrivalMinutes: estimatedArrivalMinutes(sample.distanceMeters, stats.distanceMeters, stats.estimatedDurationSeconds),
      routeBearingDeg: routeBearingAtDistance(coords, cumulative, sample.distanceMeters) ?? undefined,
      forecastIntervalHours: 1,
      temperatureC: hour.temperatureC,
      precipitationMm: hour.precipitationMm,
      precipitationAvailable: true,
      precipitationPeriodHours: 1,
      windSpeedKmh: hour.windSpeedKmh,
      windDirectionDeg: hour.windDirectionDeg,
      windGustsKmh: hour.windGustsKmh,
      windGustAvailable: true,
      relativeWind: windRelative(
        routeBearingAtDistance(coords, cumulative, sample.distanceMeters),
        hour.windDirectionDeg,
      ),
      source,
      forecastIssuedAt: new Date().toISOString(),
    }
  })

  return {
    points,
    degraded: false,
    provider: forecast.attribution || DEFAULT_WEATHER_ATTRIBUTION,
    forecastIssuedAt: new Date().toISOString(),
    hours: forecast.hours,
    timezone: forecast.timezone,
    startTime: startTime.toISOString(),
  }
}
