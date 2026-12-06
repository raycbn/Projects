import { describe, expect, it, vi } from 'vitest'
import {
  WeatherService,
  scoreHourSlice,
  type HourlyWeatherPoint,
} from '@/services/WeatherService'
import { routingAuthHeaders } from '@/lib/routingAuth'

vi.mock('@/lib/routingAuth', () => ({
  routingAuthHeaders: vi.fn(),
}))
import {
  isMeteoStampUpcoming,
  normalizeMeteoStamp,
  nowWallClockInZone,
} from '@/lib/weatherFormat'
import { meanWindDirectionDeg } from '@/lib/wind'

function hour(
  time: string,
  opts: Partial<HourlyWeatherPoint> = {},
): HourlyWeatherPoint {
  return {
    time,
    temperatureC: opts.temperatureC ?? 20,
    precipitationMm: opts.precipitationMm ?? 0,
    windSpeedKmh: opts.windSpeedKmh ?? 12,
    windDirectionDeg: opts.windDirectionDeg ?? 270,
    windGustsKmh: opts.windGustsKmh ?? (opts.windSpeedKmh ?? 12) + 2,
  }
}

/** Dense daylight series for one day. */
function dayHours(
  day: string,
  from: number,
  to: number,
  factory: (time: string, h: number) => HourlyWeatherPoint,
): HourlyWeatherPoint[] {
  const out: HourlyWeatherPoint[] = []
  for (let h = from; h <= to; h += 1) {
    const time = `${day}T${String(h).padStart(2, '0')}:00`
    out.push(factory(time, h))
  }
  return out
}

describe('weatherFormat upcoming stamps', () => {
  it('normalizes meteo stamps', () => {
    expect(normalizeMeteoStamp('2026-08-11T07:00')).toBe('2026-08-11T07:00')
  })

  it('compares wall clock in Europe/Madrid', () => {
    const now = new Date('2026-08-11T16:22:00+02:00')
    expect(nowWallClockInZone('Europe/Madrid', now)).toBe('2026-08-11T16:22')
    expect(isMeteoStampUpcoming('2026-08-11T10:00', 'Europe/Madrid', now)).toBe(false)
    expect(isMeteoStampUpcoming('2026-08-11T19:00', 'Europe/Madrid', now)).toBe(true)
  })
})

describe('meanWindDirectionDeg', () => {
  it('averages across 0° correctly (not arithmetic mean)', () => {
    // 350° and 10° → ~0°, not 180°.
    const mean = meanWindDirectionDeg([350, 10])
    expect(mean < 20 || mean > 340).toBe(true)
  })
})

describe('WeatherService.buildWindows', () => {
  const svc = new WeatherService()

  it('never recommends a past morning at 16:22', () => {
    const hours = [
      ...dayHours('2026-08-11', 6, 21, (t, h) =>
        hour(t, {
          // Calm excellent morning, rough afternoon — old bug would still pick morning.
          windSpeedKmh: h < 12 ? 6 : 28,
          windDirectionDeg: 270,
          windGustsKmh: h < 12 ? 8 : 40,
        }),
      ),
      ...dayHours('2026-08-12', 6, 12, (t) =>
        hour(t, { windSpeedKmh: 8, windDirectionDeg: 270 }),
      ),
    ]
    const now = new Date('2026-08-11T16:22:00+02:00')
    const windows = svc.buildWindows(hours, 90, {
      timeZone: 'Europe/Madrid',
      now,
    })

    expect(windows.length).toBeGreaterThan(0)
    expect(windows.every((w) => w.startHour >= '2026-08-11T17:00')).toBe(true)
    expect(windows.some((w) => w.startHour.startsWith('2026-08-11T07'))).toBe(false)
    // Best should be actionable — soonest good block or tomorrow morning, not 07–10 today.
    const best = windows[0]
    expect(best.startHour >= '2026-08-11T17:00').toBe(true)
  })

  it('picks the calm 3h block, not a fixed mañana/tarde slot', () => {
    // Midday 11–14 is calm; morning and late afternoon are windy.
    const hours = dayHours('2026-08-12', 6, 21, (t, h) =>
      hour(t, {
        windSpeedKmh: h >= 11 && h <= 13 ? 6 : 30,
        windGustsKmh: h >= 11 && h <= 13 ? 8 : 42,
        windDirectionDeg: 270,
        temperatureC: 22,
      }),
    )
    const now = new Date('2026-08-12T05:00:00+02:00')
    const windows = svc.buildWindows(hours, 90, {
      timeZone: 'Europe/Madrid',
      now,
    })
    const best = windows[0]
    expect(best.startHour).toBe('2026-08-12T11:00')
    expect(best.endHour).toBe('2026-08-12T14:00')
    expect(best.bestHourTime).toBeTruthy()
  })

  it('when scores tie, prefers the sooner window', () => {
    const hours = [
      ...dayHours('2026-08-11', 17, 19, (t) =>
        hour(t, { windSpeedKmh: 10, windDirectionDeg: 270, temperatureC: 22 }),
      ),
      ...dayHours('2026-08-12', 7, 9, (t) =>
        hour(t, { windSpeedKmh: 10, windDirectionDeg: 270, temperatureC: 22 }),
      ),
    ]
    const now = new Date('2026-08-11T16:22:00+02:00')
    const windows = svc.buildWindows(hours, 90, {
      timeZone: 'Europe/Madrid',
      now,
    })
    expect(windows[0].startHour.startsWith('2026-08-11')).toBe(true)
  })

  it('prefers afternoon cola over morning calm cara', () => {
    const hours = dayHours('2026-08-13', 6, 21, (t, h) =>
      hour(t, {
        // Morning: east wind = headwind when traveling east.
        // Afternoon: west wind = useful tailwind (must win).
        windSpeedKmh: h < 12 ? 8 : 22,
        windDirectionDeg: h < 12 ? 90 : 270,
        windGustsKmh: h < 12 ? 10 : 28,
        temperatureC: h < 12 ? 18 : 24,
      }),
    )
    const windows = svc.buildWindows(hours, 90, {
      timeZone: 'Europe/Madrid',
      now: new Date('2026-08-13T05:00:00+02:00'),
    })
    expect(windows.length).toBeGreaterThan(0)
    expect(windows[0].relative).toBe('cola')
    expect(windows[0].startHour >= '2026-08-13T12:00').toBe(true)
    expect(windows[0].score).toBeGreaterThan(
      windows.find((w) => w.relative === 'cara')?.score ?? 0,
    )
  })

  it('keeps early morning when the day has not started', () => {
    const hours = dayHours('2026-08-11', 6, 12, (t) =>
      hour(t, { windSpeedKmh: 8, windDirectionDeg: 270 }),
    )
    const now = new Date('2026-08-11T05:00:00+02:00')
    const windows = svc.buildWindows(hours, 90, {
      timeZone: 'Europe/Madrid',
      now,
    })
    expect(windows.some((w) => w.startHour === '2026-08-11T06:00' || w.startHour === '2026-08-11T07:00')).toBe(
      true,
    )
  })

  it('scores a slice with vector wind mean and bestHourTime', () => {
    const slice = [
      hour('2026-08-12T11:00', { windSpeedKmh: 8, windDirectionDeg: 260 }),
      hour('2026-08-12T12:00', { windSpeedKmh: 7, windDirectionDeg: 270 }),
      hour('2026-08-12T13:00', { windSpeedKmh: 9, windDirectionDeg: 280 }),
    ]
    // Travel east (90): west wind (~270) is tailwind → good score.
    const advice = scoreHourSlice(slice, 90)
    expect(advice).not.toBeNull()
    expect(advice!.relative).toBe('cola')
    expect(advice!.startHour).toBe('2026-08-12T11:00')
    expect(advice!.endHour).toBe('2026-08-12T14:00')
    expect(advice!.bestHourTime).toBeTruthy()
    expect(advice!.score).toBeGreaterThan(70)
    // Notes describe the same mean wind/relative shown on the card.
    expect(advice!.notes.some((n) => /cola|favor|flojo/i.test(n))).toBe(true)
    expect(advice!.notes.some((n) => /lateral/i.test(n))).toBe(false)
  })

  it('card notes stay consistent with displayed cola at 2 km/h', () => {
    const slice = [
      hour('2026-08-14T06:00', { windSpeedKmh: 2, windDirectionDeg: 45, temperatureC: 24 }),
      hour('2026-08-14T07:00', { windSpeedKmh: 2, windDirectionDeg: 50, temperatureC: 25 }),
      hour('2026-08-14T08:00', { windSpeedKmh: 3, windDirectionDeg: 40, temperatureC: 26 }),
    ]
    // Travel SW (~225): NE wind (~45) is tailwind.
    const advice = scoreHourSlice(slice, 225)
    expect(advice!.relative).toBe('cola')
    expect(advice!.windSpeedKmh).toBeLessThanOrEqual(3)
    expect(advice!.notes.join(' ')).toMatch(/cola|favor/i)
    expect(advice!.notes.join(' ')).not.toMatch(/lateral/i)
  })
})

describe('WeatherService.forecastForRoute worker path', () => {
  const svc = new WeatherService()

  const tomorrow = new Date()
  tomorrow.setUTCDate(tomorrow.getUTCDate() + 1)
  const tomorrowDay = tomorrow.toISOString().slice(0, 10)

  const workerForecast = {
    forecast: {
      latitude: 40.38,
      longitude: -3.66,
      timezone: 'Europe/Madrid',
      routeBearingDeg: null,
      routeBearingLabel: null,
      hours: [
        ...dayHours(tomorrowDay, 8, 20, (t) =>
          hour(t, { windSpeedKmh: 12, windDirectionDeg: 270, temperatureC: 24 }),
        ),
      ],
      windows: [],
      attribution: 'Datos: Open-Meteo (CC BY 4.0)',
    },
  }

  const geometry = {
    type: 'LineString' as const,
    coordinates: [
      [-3.66, 40.38] as [number, number],
      [-3.65, 40.39] as [number, number],
      [-3.64, 40.4] as [number, number],
    ],
  }

  it('computes routeBearingDeg from geometry', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify(workerForecast), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    )
    vi.stubGlobal('fetch', fetchMock)
    vi.mocked(routingAuthHeaders).mockResolvedValue({ Authorization: 'Bearer fake' })

    const result = await svc.forecastForRoute(geometry)
    expect(result.routeBearingDeg).not.toBeNull()
    expect(typeof result.routeBearingDeg).toBe('number')
  })

  it('computes routeBearingLabel from bearing', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify(workerForecast), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    )
    vi.stubGlobal('fetch', fetchMock)
    vi.mocked(routingAuthHeaders).mockResolvedValue({ Authorization: 'Bearer fake' })

    const result = await svc.forecastForRoute(geometry)
    expect(result.routeBearingLabel).not.toBeNull()
    expect(typeof result.routeBearingLabel).toBe('string')
  })

  it('builds windows from worker hours', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify(workerForecast), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    )
    vi.stubGlobal('fetch', fetchMock)
    vi.mocked(routingAuthHeaders).mockResolvedValue({ Authorization: 'Bearer fake' })

    const now = new Date()
    now.setUTCHours(7, 0, 0, 0)
    const result = await svc.forecastForRoute(geometry, { forecastDays: 7, now })
    expect(result.windows.length).toBeGreaterThan(0)
  })

  it('preserves hours, timezone and attribution', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify(workerForecast), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    )
    vi.stubGlobal('fetch', fetchMock)
    vi.mocked(routingAuthHeaders).mockResolvedValue({ Authorization: 'Bearer fake' })

    const result = await svc.forecastForRoute(geometry)
    expect(result.hours.length).toBeGreaterThan(0)
    expect(result.timezone).toBe('Europe/Madrid')
    expect(result.attribution).toBe('Datos: Open-Meteo (CC BY 4.0)')
  })

  it('enriches empty worker windows same as fallback would', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify(workerForecast), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    )
    vi.stubGlobal('fetch', fetchMock)
    vi.mocked(routingAuthHeaders).mockResolvedValue({ Authorization: 'Bearer fake' })

    const now = new Date()
    now.setUTCHours(7, 0, 0, 0)
    const result = await svc.forecastForRoute(geometry, { forecastDays: 7, now })
    expect(result.windows.length).toBeGreaterThan(0)
    expect(result.routeBearingDeg).not.toBeNull()
    expect(result.routeBearingLabel).not.toBeNull()
  })

  it('returns null bearing and windows when geometry is a point', async () => {
    const pointGeometry = {
      type: 'LineString' as const,
      coordinates: [[-3.66, 40.38] as [number, number]],
    }
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify(workerForecast), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    )
    vi.stubGlobal('fetch', fetchMock)
    vi.mocked(routingAuthHeaders).mockResolvedValue({ Authorization: 'Bearer fake' })

    const result = await svc.forecastForRoute(pointGeometry)
    expect(result.routeBearingDeg).toBeNull()
    expect(result.routeBearingLabel).toBeNull()
    // Windows may still be generated; just ensure no crash.
    expect(Array.isArray(result.windows)).toBe(true)
  })
})

describe('WeatherService · proveedor con licencia (S07)', () => {
  const geometry = {
    type: 'LineString' as const,
    coordinates: [
      [-3.66, 40.38] as [number, number],
      [-3.64, 40.4] as [number, number],
    ],
  }

  it('sin flag no llama a Open-Meteo directo si el Worker falla', async () => {
    vi.unstubAllEnvs()
    const fetchMock = vi.fn().mockResolvedValue(new Response('{}', { status: 502 }))
    vi.stubGlobal('fetch', fetchMock)
    vi.mocked(routingAuthHeaders).mockResolvedValue({ Authorization: 'Bearer fake' })

    await expect(new WeatherService().forecastForRoute(geometry)).rejects.toThrow(
      'Previsión meteorológica no disponible',
    )
    const urls = fetchMock.mock.calls.map((c) => String(c[0]))
    expect(urls.some((u) => u.includes('open-meteo'))).toBe(false)
  })

  it('con VITE_WEATHER_OPEN_METEO=true sí cae a Open-Meteo directo', async () => {
    vi.stubEnv('VITE_WEATHER_OPEN_METEO', 'true')
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response('{}', { status: 502 }))
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ timezone: 'Europe/Madrid', hourly: { time: [] } }), { status: 200 }),
      )
    vi.stubGlobal('fetch', fetchMock)
    vi.mocked(routingAuthHeaders).mockResolvedValue({ Authorization: 'Bearer fake' })

    const result = await new WeatherService().forecastForRoute(geometry)
    expect(String(fetchMock.mock.calls[1][0])).toContain('api.open-meteo.com')
    expect(result.provider).toBe('open-meteo')
    vi.unstubAllEnvs()
  })

  it('usa la atribución de MET Norway que manda el Worker', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          forecast: {
            latitude: 40.38,
            longitude: -3.66,
            timezone: 'Europe/Madrid',
            hours: [],
            windows: [],
            attribution: 'Datos de MET Norway (CC BY 4.0)',
            attributionUrl: 'https://api.met.no/doc/License',
            provider: 'met-norway',
          },
        }),
        { status: 200 },
      ),
    )
    vi.stubGlobal('fetch', fetchMock)
    vi.mocked(routingAuthHeaders).mockResolvedValue({ Authorization: 'Bearer fake' })

    const result = await new WeatherService().forecastForRoute(geometry)
    expect(result.attribution).toBe('Datos de MET Norway (CC BY 4.0)')
    expect(result.provider).toBe('met-norway')
  })
})
