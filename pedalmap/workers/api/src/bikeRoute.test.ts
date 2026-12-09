import { describe, expect, it, vi, beforeEach } from 'vitest'
import { handleBikeRoute, routeManeuversFromLegs } from './bikeRoute'
import { QuotaUnavailableError } from './firestore'
import type { Env } from './types'

function encodePolyline(coordinates: [number, number][]): string {
  let previousLat = 0
  let previousLng = 0
  let encoded = ''

  const encodeValue = (value: number) => {
    let next = value < 0 ? ~(value << 1) : value << 1
    while (next >= 0x20) {
      encoded += String.fromCharCode((0x20 | (next & 0x1f)) + 63)
      next >>= 5
    }
    encoded += String.fromCharCode(next + 63)
  }

  for (const [lng, lat] of coordinates) {
    const nextLat = Math.round(lat * 1e6)
    const nextLng = Math.round(lng * 1e6)
    encodeValue(nextLat - previousLat)
    encodeValue(nextLng - previousLng)
    previousLat = nextLat
    previousLng = nextLng
  }
  return encoded
}

function makeEnv(overrides: Partial<Env> = {}): Env {
  return {
    STADIA_API_KEY: overrides.STADIA_API_KEY ?? 'test-key',
    VALHALLA_URL: overrides.VALHALLA_URL,
    ...overrides,
  }
}

function mockRouteLocations(
  routes: Array<{
    distanceMeters: number
    elevationProfile: Array<{ elevationMeters: number }>
  }>,
) {
  let callIndex = 0
  const mock = vi.fn().mockImplementation(() => {
    if (callIndex < routes.length) {
      const route = routes[callIndex]
      callIndex += 1
      return Promise.resolve({
        coordinates: [[0, 0], [1, 1]],
        elevationProfile: route.elevationProfile,
        distanceMeters: route.distanceMeters,
        durationSeconds: 600,
        instructions: ['Go straight'],
        edges: [],
        alternatives: [],
      })
    }
    return Promise.resolve({
      coordinates: [[0, 0], [1, 1]],
      elevationProfile: Array.from({ length: 20 }, (_, i) => ({ elevationMeters: 100 + i * 10 })),
      distanceMeters: 65000,
      durationSeconds: 600,
      instructions: ['Go straight'],
      edges: [],
      alternatives: [],
    })
  })
  return mock
}

describe('Valhalla route maneuvers', () => {
  it('maps each leg-local begin_shape_index onto the merged route geometry', () => {
    const firstLeg: [number, number][] = [
      [-3.7, 40.4],
      [-3.699, 40.4],
      [-3.698, 40.4],
    ]
    const secondLeg: [number, number][] = [
      [-3.698, 40.4],
      [-3.697, 40.401],
      [-3.696, 40.402],
    ]
    const merged = [...firstLeg, ...secondLeg.slice(1)]

    const result = routeManeuversFromLegs(
      [
        {
          shape: encodePolyline(firstLeg),
          maneuvers: [
            { instruction: 'Inicio', begin_shape_index: 0, type: 1 },
            { instruction: 'Gira a la derecha', begin_shape_index: 1, type: 9 },
          ],
        },
        {
          shape: encodePolyline(secondLeg),
          maneuvers: [
            { instruction: 'Continúa recto', begin_shape_index: 1, type: 8 },
            { instruction: 'Índice fuera de rango', begin_shape_index: 99 },
          ],
        },
      ],
      merged,
    )

    expect(result).toHaveLength(3)
    expect(result[0]).toMatchObject({
      instruction: 'Inicio',
      position: { lat: 40.4, lng: -3.7 },
      distanceMeters: 0,
    })
    expect(result[1]).toMatchObject({
      instruction: 'Gira a la derecha',
      position: { lat: 40.4, lng: -3.699 },
      type: 9,
    })
    expect(result[2]).toMatchObject({
      instruction: 'Continúa recto',
      position: { lat: 40.401, lng: -3.697 },
      type: 8,
    })
    expect(result[0].distanceMeters).toBeLessThan(result[1].distanceMeters)
    expect(result[1].distanceMeters).toBeLessThan(result[2].distanceMeters)
  })
})

describe('handleBikeRoute circular objective', () => {
  beforeEach(() => {
    vi.resetAllMocks()
  })

  it('prefers within_tolerance candidate over closest even if closest has better surface score', async () => {
    const routeLocationsMock = mockRouteLocations([
      {
        distanceMeters: 58000,
        elevationProfile: Array.from({ length: 20 }, (_, i) => ({
          elevationMeters: 100 + Math.sin(i * 0.5) * 200 + i * 10,
        })),
      },
      {
        distanceMeters: 55000,
        elevationProfile: Array.from({ length: 20 }, (_, i) => ({
          elevationMeters: 100 + Math.sin(i * 0.3) * 150 + i * 8,
        })),
      },
    ])

    const req = new Request('http://localhost/api/bike-route', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        waypoints: [{ lat: 40.4, lon: -3.7 }],
        bikeType: 'road',
        routeType: 'circular',
        circularDistanceMeters: 50000,
        targetElevationGainMeters: 500,
        language: 'es',
        circularSeed: 0,
        wantAlternatives: false,
      }),
    })

    const res = await handleBikeRoute(req, makeEnv({ STADIA_API_KEY: '' }), {
      routeLocations: routeLocationsMock as any,
    } as any)
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.objectiveMatch).toBe('within_tolerance')
    expect(body.distanceMeters).toBe(55000)
  })

  it('generates adaptive cohort when all initial candidates are outside elevation tolerance', async () => {
    const routeLocationsMock = mockRouteLocations([
      {
        distanceMeters: 58000,
        elevationProfile: Array.from({ length: 20 }, (_, i) => ({
          elevationMeters: 100 + i * 40,
        })),
      },
      {
        distanceMeters: 60000,
        elevationProfile: Array.from({ length: 20 }, (_, i) => ({
          elevationMeters: 100 + i * 45,
        })),
      },
      {
        distanceMeters: 55000,
        elevationProfile: Array.from({ length: 20 }, (_, i) => ({
          elevationMeters: 100 + i * 48,
        })),
      },
      {
        distanceMeters: 57000,
        elevationProfile: Array.from({ length: 20 }, (_, i) => ({
          elevationMeters: 100 + i * 50,
        })),
      },
      {
        distanceMeters: 62000,
        elevationProfile: Array.from({ length: 20 }, (_, i) => ({
          elevationMeters: 100 + i * 10,
        })),
      },
      {
        distanceMeters: 52000,
        elevationProfile: Array.from({ length: 20 }, (_, i) => ({
          elevationMeters: 100 + i * 20,
        })),
      },
      {
        distanceMeters: 63000,
        elevationProfile: Array.from({ length: 20 }, (_, i) => ({
          elevationMeters: 100 + i * 12,
        })),
      },
      {
        distanceMeters: 64000,
        elevationProfile: Array.from({ length: 20 }, (_, i) => ({
          elevationMeters: 100 + i * 15,
        })),
      },
    ])

    const req = new Request('http://localhost/api/bike-route', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        waypoints: [{ lat: 40.4, lon: -3.7 }],
        bikeType: 'road',
        routeType: 'circular',
        circularDistanceMeters: 50000,
        targetElevationGainMeters: 500,
        language: 'es',
        circularSeed: 0,
        wantAlternatives: false,
      }),
    })

    const res = await handleBikeRoute(req, makeEnv({ STADIA_API_KEY: '' }), {
      routeLocations: routeLocationsMock as any,
    } as any)
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.objectiveMatch).toBe('within_tolerance')
    expect(body.distanceMeters).toBe(52000)
  })

  it('does not affect non-objective routes', async () => {
    const routeLocationsMock = mockRouteLocations([
      {
        distanceMeters: 12000,
        elevationProfile: Array.from({ length: 10 }, (_, i) => ({
          elevationMeters: 100 + i * 5,
        })),
      },
    ])

    const req = new Request('http://localhost/api/bike-route', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        waypoints: [
          { lat: 40.4, lon: -3.7 },
          { lat: 40.41, lon: -3.69 },
        ],
        bikeType: 'road',
        routeType: 'a_to_b',
        language: 'es',
        wantAlternatives: false,
      }),
    })

    const res = await handleBikeRoute(req, makeEnv({ STADIA_API_KEY: '' }), {
      routeLocations: routeLocationsMock as any,
    } as any)
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.objectiveMatch).toBeUndefined()
  })

  it('returns closest when no candidate is within tolerance', async () => {
    const routeLocationsMock = mockRouteLocations([
      {
        distanceMeters: 58000,
        elevationProfile: Array.from({ length: 20 }, (_, i) => ({
          elevationMeters: 100 + i * 40,
        })),
      },
      {
        distanceMeters: 60000,
        elevationProfile: Array.from({ length: 20 }, (_, i) => ({
          elevationMeters: 100 + i * 50,
        })),
      },
    ])

    const req = new Request('http://localhost/api/bike-route', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        waypoints: [{ lat: 40.4, lon: -3.7 }],
        bikeType: 'road',
        routeType: 'circular',
        circularDistanceMeters: 50000,
        targetElevationGainMeters: 500,
        language: 'es',
        circularSeed: 0,
        wantAlternatives: false,
      }),
    })

    const res = await handleBikeRoute(req, makeEnv({ STADIA_API_KEY: '' }), {
      routeLocations: routeLocationsMock as any,
    } as any)
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.objectiveMatch).toBe('closest')
    expect(body.distanceMeters).toBe(58000)
  })

  it('does not expose upstream details in route errors or logs', async () => {
    const sensitiveProviderDetail = 'upstream credential fixture: token=do-not-disclose'
    const routeLocationsMock = vi.fn().mockRejectedValue(
      new Error(`Valhalla route 500: ${sensitiveProviderDetail}`),
    )
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {})

    try {
      const req = new Request('http://localhost/api/bike-route', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          waypoints: [
            { lat: 40.4, lon: -3.7 },
            { lat: 40.41, lon: -3.69 },
          ],
          bikeType: 'road',
          routeType: 'a_to_b',
          language: 'es',
          wantAlternatives: false,
        }),
      })

      const res = await handleBikeRoute(req, makeEnv({ STADIA_API_KEY: '' }), {
        routeLocations: routeLocationsMock as any,
      } as any)
      const body = await res.json()

      expect(res.status).toBe(502)
      expect(body).toEqual({
        error: 'No se pudo calcular la ruta en este momento.',
        code: 'provider_error',
      })
      expect(JSON.stringify(body)).not.toContain(sensitiveProviderDetail)
      expect(consoleError).toHaveBeenCalledWith('[bike-route] handler failed', { errorName: 'Error' })
      expect(JSON.stringify(consoleError.mock.calls)).not.toContain(sensitiveProviderDetail)
    } finally {
      consoleError.mockRestore()
    }
  })

  it('does not log upstream details from quota failures', async () => {
    const sensitiveProviderDetail = 'create usage bump failed: 500 token=do-not-disclose'
    const routeLocationsMock = vi.fn().mockRejectedValue(
      new QuotaUnavailableError(sensitiveProviderDetail),
    )
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {})

    try {
      const req = new Request('http://localhost/api/bike-route', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          waypoints: [
            { lat: 40.4, lon: -3.7 },
            { lat: 40.41, lon: -3.69 },
          ],
          bikeType: 'road',
          routeType: 'a_to_b',
          language: 'es',
          wantAlternatives: false,
        }),
      })

      const res = await handleBikeRoute(req, makeEnv({ STADIA_API_KEY: '' }), {
        routeLocations: routeLocationsMock as any,
      } as any)
      const body = await res.json()

      expect(res.status).toBe(503)
      expect(body).toEqual({ error: 'Quota check unavailable', code: 'quota_unavailable' })
      expect(consoleError).toHaveBeenCalledWith('[bike-route] quota unavailable')
      expect(JSON.stringify(consoleError.mock.calls)).not.toContain(sensitiveProviderDetail)
    } finally {
      consoleError.mockRestore()
    }
  })
})

describe('trace_attributes de la ruta completa', () => {
  it('codifica la ruta en polyline6 y pide edge walk antes que map matching', async () => {
    const { encodePolyline6, traceAttributesRequests } = await import('./bikeRoute')
    // Ejemplo de la documentación de Google (precisión 5) escalado a 6.
    const coords: [number, number][] = [
      [-120.2, 38.5],
      [-120.95, 40.7],
      [-126.453, 43.252],
    ]
    const encoded = encodePolyline6(coords)
    expect(encoded).toBe('_izlhA~rlgdF_{geC~ywl@_kwzCn`{nI')
    const reqs = traceAttributesRequests(coords, { bicycle_type: 'Mountain' }, ['edge.surface'])
    expect(reqs[0]).toMatchObject({ encoded_polyline: encoded, shape_match: 'walk_or_snap', costing: 'bicycle' })
    expect(reqs[1]).toMatchObject({ shape_match: 'map_snap' })
  })
})

describe('elevation gain and off-road variants', () => {
  it('counts gentle climbs that per-sample thresholds would miss', async () => {
    const { hysteresisGainMeters } = await import('./bikeRoute')
    // 6 % climb sampled every 30 m (1.8 m per step) for 3 km = 180 m.
    const profile = Array.from({ length: 101 }, (_, i) => ({ elevationMeters: 800 + i * 1.8 }))
    expect(hysteresisGainMeters(profile)).toBeGreaterThan(170)
    expect(hysteresisGainMeters(profile)).toBeLessThanOrEqual(180)
  })

  it('MTB top-ups push to trails, never to an extra asphalt option', async () => {
    const { topUpVariants, flatVariant } = await import('./bikeRoute')
    const mtb = { bicycle_type: 'Mountain', avoid_bad_surfaces: 0.05, use_roads: 0.18, use_hills: 0.62 }
    expect(topUpVariants(mtb)).not.toContain('roads')
    expect(flatVariant(mtb).use_roads).toBe(0.18)
    expect(Number(flatVariant(mtb).use_hills)).toBeLessThan(0.62)
    const road = { bicycle_type: 'Road', avoid_bad_surfaces: 1, use_roads: 0.55, use_hills: 0.12 }
    expect(topUpVariants(road)[0]).toBe('roads')
  })
})

describe('valhallaLanguage', () => {
  it('maps app languages to Valhalla narrative languages', async () => {
    const { valhallaLanguage } = await import('./bikeRoute')
    expect(valhallaLanguage('ca')).toBe('ca-ES')
    expect(valhallaLanguage('pt')).toBe('pt-PT')
    expect(valhallaLanguage('fr')).toBe('fr-FR')
    expect(valhallaLanguage('en')).toBe('en-US')
    expect(valhallaLanguage(undefined)).toBe('es-ES')
  })
})

describe('handleBikeRoute sin ruta posible', () => {
  it('devuelve no_route (404) cuando Valhalla responde 400 y error genérico para lo demás', async () => {
    const make = () =>
      new Request('https://worker.test/valhalla/bike-route', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          waypoints: [{ lat: 40.4, lng: -3.7 }, { lat: -23.5, lng: -46.6 }],
          bikeType: 'road',
          routeType: 'a_to_b',
        }),
      })
    const noRoute = await handleBikeRoute(make(), makeEnv({ STADIA_API_KEY: '' }), {
      routeLocations: (async () => {
        throw new Error('Valhalla route 400: {"error_code":171,"error":"No suitable edges near location"}')
      }) as any,
    } as any)
    expect(noRoute.status).toBe(404)
    const body = (await noRoute.json()) as { code: string; error: string }
    expect(body.code).toBe('no_route')
    expect(JSON.stringify(body)).not.toContain('suitable edges')

    const outage = await handleBikeRoute(make(), makeEnv({ STADIA_API_KEY: '' }), {
      routeLocations: (async () => {
        throw new Error('Valhalla route 503: busy')
      }) as any,
    } as any)
    expect(outage.status).toBe(502)
  })
})

describe('Stadia → Valhalla público', () => {
  const shape = encodePolyline([[6.13, 45.9], [6.15, 45.88], [6.2, 45.82]])
  const trip = {
    trip: {
      summary: { length: 12, time: 1800 },
      legs: [{ shape, summary: { length: 12 }, elevation: Array.from({ length: 400 }, (_, i) => 400 + i), elevation_interval: 30, maneuvers: [] }],
    },
  }
  const goodEdges = { edges: [{ length: 12, surface: 'paved_smooth', road_class: 'secondary', use: 'road' }] }

  function req() {
    return new Request('https://worker.test/valhalla/bike-route', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ waypoints: [{ lat: 45.9, lng: 6.13 }, { lat: 45.82, lng: 6.2 }], bikeType: 'road' }),
    })
  }

  it('si Stadia falla al trazar la ruta, la calcula el servidor público', async () => {
    const calls: string[] = []
    vi.stubGlobal('fetch', vi.fn(async (url: string) => {
      calls.push(url)
      if (url.includes('stadiamaps')) return new Response('quota', { status: 429 })
      if (url.endsWith('/route')) return new Response(JSON.stringify(trip))
      return new Response(JSON.stringify(goodEdges))
    }))
    const res = await handleBikeRoute(req(), makeEnv())
    expect(res.status).toBe(200)
    const body = (await res.json()) as { edges: unknown[]; elevationProfile: unknown[] }
    expect(body.edges.length).toBe(1)
    expect(body.elevationProfile.length).toBeGreaterThan(100)
    expect(calls.some((u) => u.includes('stadiamaps'))).toBe(true)
    expect(calls.some((u) => u.includes('valhalla1.openstreetmap.de/route'))).toBe(true)
    vi.unstubAllGlobals()
  })

  it('si Stadia devuelve tramos sin firme, pide el firme al servidor público', async () => {
    vi.stubGlobal('fetch', vi.fn(async (url: string) => {
      if (url.includes('stadiamaps.com/route')) return new Response(JSON.stringify(trip))
      if (url.includes('stadiamaps.com/trace_attributes')) {
        return new Response(JSON.stringify({ edges: [{ length: 12, road_class: 'secondary' }] }))
      }
      return new Response(JSON.stringify(goodEdges))
    }))
    vi.useFakeTimers({ shouldAdvanceTime: true, advanceTimeDelta: 200 })
    const res = await handleBikeRoute(req(), makeEnv())
    vi.useRealTimers()
    const body = (await res.json()) as { edges: Array<{ surface?: string }> }
    expect(body.edges[0]?.surface).toBe('paved_smooth')
    vi.unstubAllGlobals()
  })
})
