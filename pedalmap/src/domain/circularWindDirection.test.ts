import { describe, expect, it } from 'vitest'
import type { RouteGeometry, RouteStats } from '@/domain/types'
import type { RouteWeatherForecast } from '@/services/WeatherService'
import { buildWeatherTimeline } from '@/domain/routeWeatherTimeline'
import { evaluateCircularWindDirections } from '@/domain/circularWindDirection'

const loop: RouteGeometry = {
  type: 'LineString',
  coordinates: [
    [-3.70, 40.40],
    [-3.65, 40.40],
    [-3.65, 40.445],
    [-3.70, 40.445],
    [-3.70, 40.40],
  ],
}

const stats: RouteStats = {
  distanceMeters: 18_500,
  elevationGainMeters: 100,
  elevationLossMeters: 100,
  estimatedDurationSeconds: 3 * 60 * 60,
  difficulty: 'moderate',
}

function forecast(options: {
  windSpeedKmh?: number
  windDirectionDeg?: number
  intervalHours?: number
} = {}): RouteWeatherForecast {
  const base = new Date('2026-08-20T10:00:00Z')
  const step = (options.intervalHours ?? 1) * 60 * 60_000
  const hours = Array.from({ length: 36 }, (_, index) => ({
    time: new Date(base.getTime() + index * step).toISOString(),
    temperatureC: 20,
    precipitationMm: 0,
    precipitationAvailable: true,
    precipitationPeriodHours: options.intervalHours ?? 1,
    windSpeedKmh: options.windSpeedKmh ?? 20,
    windDirectionDeg: options.windDirectionDeg ?? 90,
    windGustsKmh: (options.windSpeedKmh ?? 20) + 5,
    windGustAvailable: true,
    intervalHours: options.intervalHours ?? 1,
  }))
  return {
    latitude: 40.42,
    longitude: -3.67,
    timezone: 'UTC',
    routeBearingDeg: null,
    routeBearingLabel: null,
    hours,
    windows: [],
    attribution: 'Test forecast',
  }
}

function makeTimeline(
  routeForecast = forecast(),
  geometry: RouteGeometry = loop,
) {
  return buildWeatherTimeline(geometry, routeForecast, stats, {
    startTime: new Date('2026-08-20T10:00:00Z'),
  })
}

describe('evaluateCircularWindDirections', () => {
  it('recommends the reverse direction when it materially reduces wind load on the return half', () => {
    const result = evaluateCircularWindDirections(loop, stats, makeTimeline())

    expect(result.status).toBe('recommended')
    expect(result.recommended).toBe('reversed')
    expect(result.advantageKmh).toBeGreaterThanOrEqual(2)
    expect(result.reversed.returnWindLoadKmh).toBeLessThan(result.original.returnWindLoadKmh)
  })

  it('does not recommend a change when the wind is calm', () => {
    const result = evaluateCircularWindDirections(
      loop,
      stats,
      makeTimeline(forecast({ windSpeedKmh: 0 })),
    )

    expect(result.status).toBe('neutral')
    expect(result.recommended).toBeNull()
  })

  it('refuses to recommend a direction when timeline samples are not hourly', () => {
    const hourlyTimeline = makeTimeline()
    const coarseTimeline = {
      ...hourlyTimeline,
      points: hourlyTimeline.points.map((point) => ({
        ...point,
        forecastIntervalHours: 6,
      })),
    }
    const result = evaluateCircularWindDirections(loop, stats, coarseTimeline)

    expect(result.status).toBe('coarse_forecast')
    expect(result.recommended).toBeNull()
  })

  it('does not compare an open route as if it were a closed loop', () => {
    const openRoute: RouteGeometry = {
      type: 'LineString',
      coordinates: loop.coordinates.slice(0, -1),
    }
    const result = evaluateCircularWindDirections(openRoute, stats, makeTimeline())

    expect(result.status).toBe('not_closed')
    expect(result.recommended).toBeNull()
  })

  it('uses route-local bearings rather than one averaged bearing for all points', () => {
    const timeline = makeTimeline()
    const bearings = timeline.points
      .map((point) => point.routeBearingDeg)
      .filter((value): value is number => value != null)

    expect(bearings.length).toBeGreaterThanOrEqual(4)
    expect(Math.max(...bearings) - Math.min(...bearings)).toBeGreaterThan(100)
  })
})
