import { describe, expect, it, vi, afterEach } from 'vitest'
import { handleWeatherForecast } from './weatherForecast'

function makeRes(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })
}

/** Open-Meteo solo con el flag encendido (S07). */
const OM = { WEATHER_OPEN_METEO_ENABLED: 'true' } as any

const mockCache = {
  match: vi.fn().mockResolvedValue(null),
  put: vi.fn().mockResolvedValue(undefined),
}

describe('handleWeatherForecast con Open-Meteo (flag encendido)', () => {
  afterEach(() => {
    vi.resetAllMocks()
    vi.unstubAllGlobals()
  })

  it('returns 400 when lat is missing', async () => {
    const req = new Request('http://localhost/osm/weather-forecast?lng=-3.66')
    const res = await handleWeatherForecast(req, OM)
    expect(res.status).toBe(400)
    const body = await res.json()
    expect(body.error).toBe('lat and lng required')
  })

  it('returns degraded when upstream responds 500', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(makeRes(500, { error: 'server' })))
    vi.stubGlobal('caches', { default: mockCache })

    const req = new Request('http://localhost/osm/weather-forecast?lat=40.38&lng=-3.66&forecast_days=3')
    const res = await handleWeatherForecast(req, OM)
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.degraded).toBe(true)
    expect(body.reason).toBe('upstream_500')
    expect(mockCache.put).toHaveBeenCalledTimes(1)
  })

  it('returns degraded when upstream responds 429', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(makeRes(429, { error: 'rate limited' })))
    vi.stubGlobal('caches', { default: mockCache })

    const req = new Request('http://localhost/osm/weather-forecast?lat=40.38&lng=-3.66&forecast_days=3')
    const res = await handleWeatherForecast(req, OM)
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.degraded).toBe(true)
    expect(body.reason).toBe('upstream_429')
  })

  it('returns degraded when fetch throws', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('network failure')))
    vi.stubGlobal('caches', { default: mockCache })

    const req = new Request('http://localhost/osm/weather-forecast?lat=40.38&lng=-3.66&forecast_days=3')
    const res = await handleWeatherForecast(req, OM)
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.degraded).toBe(true)
    expect(body.reason).toBe('network failure')
    expect(mockCache.put).toHaveBeenCalledTimes(1)
  })

  it('returns degraded when res.json() throws', async () => {
    const badRes = new Response('not json', { status: 200, headers: { 'Content-Type': 'application/json' } })
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(badRes))
    vi.stubGlobal('caches', { default: mockCache })

    const req = new Request('http://localhost/osm/weather-forecast?lat=40.38&lng=-3.66&forecast_days=3')
    const res = await handleWeatherForecast(req, OM)
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.degraded).toBe(true)
    expect(body.reason).toBe('upstream_invalid_json')
    expect(mockCache.put).toHaveBeenCalledTimes(1)
  })

  it('normalizes forecast_days=3 to upstream 7', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      makeRes(200, {
        latitude: 40.38,
        longitude: -3.66,
        timezone: 'Europe/Madrid',
        hourly: {
          time: ['2026-08-23T00:00', '2026-08-23T01:00'],
          temperature_2m: [20, 19],
          precipitation: [0, 0],
          wind_speed_10m: [10, 12],
          wind_direction_10m: [180, 190],
          wind_gusts_10m: [15, 18],
        },
      }),
    )
    vi.stubGlobal('fetch', fetchMock)
    vi.stubGlobal('caches', { default: mockCache })

    const req = new Request('http://localhost/osm/weather-forecast?lat=40.38&lng=-3.66&forecast_days=3')
    await handleWeatherForecast(req, OM)

    const upstreamUrl = new URL(fetchMock.mock.calls[0][0])
    expect(upstreamUrl.searchParams.get('forecast_days')).toBe('7')
  })

  it('uses same cache key for forecast_days=3 and 7', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      makeRes(200, {
        latitude: 40.38,
        longitude: -3.66,
        timezone: 'Europe/Madrid',
        hourly: {
          time: ['2026-08-23T00:00'],
          temperature_2m: [20],
          precipitation: [0],
          wind_speed_10m: [10],
          wind_direction_10m: [180],
          wind_gusts_10m: [15],
        },
      }),
    )
    vi.stubGlobal('fetch', fetchMock)

    const store = new Map<string, Response>()
    const cache = {
      match: vi.fn((key: RequestInfo) => Promise.resolve(store.get(String(key)) ?? null)),
      put: vi.fn((key: RequestInfo, value: Response) => {
        store.set(String(key), value.clone())
        return Promise.resolve()
      }),
    }
    vi.stubGlobal('caches', { default: cache })

    const req3 = new Request('http://localhost/osm/weather-forecast?lat=40.38&lng=-3.66&forecast_days=3')
    await handleWeatherForecast(req3, OM)

    const req7 = new Request('http://localhost/osm/weather-forecast?lat=40.38&lng=-3.66&forecast_days=7')
    await handleWeatherForecast(req7, OM)

    const cacheCalls = cache.put.mock.calls.map((c) => c[0])
    expect(cacheCalls[0]).toBe('https://cache.pedalmap.internal/weather/open-meteo/40.38,-3.66,7')
    expect(cache.put).toHaveBeenCalledTimes(1)
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('caches degraded responses', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(makeRes(500, { error: 'server' })))
    vi.stubGlobal('caches', { default: mockCache })

    const req = new Request('http://localhost/osm/weather-forecast?lat=40.38&lng=-3.66&forecast_days=3')
    await handleWeatherForecast(req, OM)

    expect(mockCache.put).toHaveBeenCalledTimes(1)
    const cachedKey = mockCache.put.mock.calls[0][0]
    expect(cachedKey).toBe('https://cache.pedalmap.internal/weather/open-meteo/40.38,-3.66,7')
  })

  it('returns cached response on second request', async () => {
    const cachedBody = new Response(JSON.stringify({ forecast: { hours: [] } }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    })
    const cache = { match: vi.fn().mockResolvedValue(cachedBody), put: vi.fn().mockResolvedValue(undefined) }
    vi.stubGlobal('caches', { default: cache })
    vi.stubGlobal('fetch', vi.fn())

    const req = new Request('http://localhost/osm/weather-forecast?lat=40.38&lng=-3.66&forecast_days=3')
    const res = await handleWeatherForecast(req, OM)
    expect(res.status).toBe(200)
    expect(cache.match).toHaveBeenCalledTimes(1)
    expect(cache.put).not.toHaveBeenCalled()
  })

  it('does not crash when cache.match throws', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(
      makeRes(200, {
        latitude: 40.38,
        longitude: -3.66,
        timezone: 'Europe/Madrid',
        hourly: {
          time: ['2026-08-23T00:00'],
          temperature_2m: [20],
          precipitation: [0],
          wind_speed_10m: [10],
          wind_direction_10m: [180],
          wind_gusts_10m: [15],
        },
      }),
    ))
    const cache = { match: vi.fn().mockRejectedValue(new Error('cache boom')), put: vi.fn() }
    vi.stubGlobal('caches', { default: cache })

    const req = new Request('http://localhost/osm/weather-forecast?lat=40.38&lng=-3.66&forecast_days=3')
    const res = await handleWeatherForecast(req, OM)
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.forecast?.hours).toHaveLength(1)
  })

  it('does not crash when cache.put throws', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(makeRes(500, { error: 'server' })))
    const cache = { match: vi.fn().mockResolvedValue(null), put: vi.fn().mockRejectedValue(new Error('cache put boom')) }
    vi.stubGlobal('caches', { default: cache })

    const req = new Request('http://localhost/osm/weather-forecast?lat=40.38&lng=-3.66&forecast_days=3')
    const res = await handleWeatherForecast(req, OM)
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.degraded).toBe(true)
  })
})

describe('handleWeatherForecast con MET Norway (por defecto)', () => {
  afterEach(() => {
    vi.resetAllMocks()
    vi.unstubAllGlobals()
  })

  const metBody = {
    properties: {
      timeseries: [
        {
          time: '2026-12-07T08:00:00Z',
          data: {
            instant: { details: { air_temperature: 5, wind_speed: 5, wind_from_direction: 350, wind_speed_of_gust: 10 } },
            next_1_hours: { details: { precipitation_amount: 0.4 } },
          },
        },
        {
          time: '2026-12-07T09:00:00Z',
          data: {
            instant: { details: { air_temperature: 7, wind_speed: 2, wind_from_direction: 10, wind_speed_of_gust: 4 } },
            next_6_hours: { details: { precipitation_amount: 3 } },
          },
        },
        {
          time: '2026-12-07T15:00:00Z',
          data: {
            instant: { details: { air_temperature: 13, wind_speed: 8, wind_from_direction: 90 } },
            next_6_hours: { details: { precipitation_amount: 0 } },
          },
        },
      ],
    },
  }

  it('usa MET Norway sin flag, con User-Agent y 2 decimales', async () => {
    const fetchMock = vi.fn().mockResolvedValue(makeRes(200, metBody))
    vi.stubGlobal('fetch', fetchMock)
    vi.stubGlobal('caches', { default: mockCache })

    const req = new Request('http://localhost/osm/weather-forecast?lat=40.381234&lng=-3.661234&forecast_days=3')
    const res = await handleWeatherForecast(req, {} as any)
    const body = await res.json()

    const [calledUrl, init] = fetchMock.mock.calls[0]
    const upstream = new URL(calledUrl)
    expect(upstream.hostname).toBe('api.met.no')
    expect(upstream.searchParams.get('lat')).toBe('40.38')
    expect(upstream.searchParams.get('lon')).toBe('-3.66')
    expect(init.headers['User-Agent']).toMatch(/PedalMap/)
    expect(body.forecast.provider).toBe('met-norway')
    expect(body.forecast.attribution).toBe('Datos de MET Norway (CC BY 4.0)')
    expect(body.forecast.timezone).toBe('Europe/Madrid')
    expect(res.headers.get('Cache-Control')).toBe('public, max-age=1800')
    expect(mockCache.put.mock.calls[0][0]).toBe('https://cache.pedalmap.internal/weather/met-norway/40.38,-3.66,7')
  })

  it('pasa a hora local, km/h y rellena los huecos de 6 h', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(makeRes(200, metBody)))
    vi.stubGlobal('caches', { default: mockCache })

    const req = new Request('http://localhost/osm/weather-forecast?lat=40.38&lng=-3.66')
    const body = await (await handleWeatherForecast(req, {} as any)).json()
    const hours = body.forecast.hours

    // 08Z → 09:00 en Madrid (invierno, UTC+1); 1 h + 6 h + último paso = 8 horas.
    expect(hours).toHaveLength(8)
    expect(hours[0]).toEqual({
      time: '2026-12-07T09:00',
      temperatureC: 5,
      precipitationMm: 0.4,
      windSpeedKmh: 18,
      windDirectionDeg: 350,
      windGustsKmh: 36,
    })
    // 3 mm en 6 h → 0,5 mm/h; temperatura interpolada 7 → 13.
    expect(hours[1].time).toBe('2026-12-07T10:00')
    expect(hours[1].precipitationMm).toBe(0.5)
    expect(hours[4].temperatureC).toBe(10)
    expect(hours[7].time).toBe('2026-12-07T16:00')
    // Sin racha en el paso: nunca por debajo del viento medio.
    expect(hours[7].windGustsKmh).toBe(28.8)
  })

  it('devuelve degradado si MET falla', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(makeRes(403, { error: 'forbidden' })))
    vi.stubGlobal('caches', { default: mockCache })

    const req = new Request('http://localhost/osm/weather-forecast?lat=40.38&lng=-3.66')
    const res = await handleWeatherForecast(req, {} as any)
    const body = await res.json()
    expect(body).toMatchObject({ forecast: null, degraded: true, reason: 'upstream_403', provider: 'met-norway' })
    expect(res.headers.get('Cache-Control')).toBe('public, max-age=300')
  })
})
