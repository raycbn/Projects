import { afterEach, describe, expect, it, vi } from 'vitest'
import { handleOrsProxy } from './ors'
import type { Env } from './types'

const originalFetch = globalThis.fetch

afterEach(() => {
  globalThis.fetch = originalFetch
  vi.restoreAllMocks()
})

describe('handleOrsProxy', () => {
  it('strips PedalMap quota metadata before forwarding to OpenRouteService', async () => {
    let forwardedBody = ''
    globalThis.fetch = vi.fn(async (_input: RequestInfo | URL, init?: RequestInit) => {
      forwardedBody = String(init?.body ?? '')
      return new Response(JSON.stringify({ features: [] }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })
    }) as typeof globalThis.fetch

    const env = { ORS_API_KEY: 'test-api-key' } as Env
    const request = new Request(
      'https://api.test/v2/directions/cycling-road/geojson',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          coordinates: [[-3.7, 40.4], [-3.6, 40.5]],
          pedalmapPreferences: ['avoid_hills', 'avoid_unpaved'],
        }),
      },
    )

    const response = await handleOrsProxy(request, env, '/v2/directions/cycling-road/geojson')

    expect(response.status).toBe(200)
    expect(JSON.parse(forwardedBody)).toEqual({
      coordinates: [[-3.7, 40.4], [-3.6, 40.5]],
    })
    expect(globalThis.fetch).toHaveBeenCalledWith(
      expect.stringContaining('/v2/directions/cycling-road/geojson'),
      expect.objectContaining({ headers: expect.objectContaining({ Authorization: 'test-api-key' }) }),
    )
  })

  it('does not expose upstream network error details', async () => {
    const sensitiveDetail = 'connection failed with Authorization: do-not-disclose'
    globalThis.fetch = vi.fn().mockRejectedValue(new Error(sensitiveDetail)) as typeof globalThis.fetch

    const env = { ORS_API_KEY: 'test-api-key' } as Env
    const request = new Request(
      'https://api.test/v2/directions/cycling-road/geojson',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ coordinates: [[-3.7, 40.4], [-3.6, 40.5]] }),
      },
    )

    const response = await handleOrsProxy(request, env, '/v2/directions/cycling-road/geojson')
    const body = await response.json()

    expect(response.status).toBe(502)
    expect(body).toEqual({
      error: 'ORS network error',
      message: 'No se pudo conectar con el proveedor de rutas.',
      code: 'provider_unavailable',
      profile: 'cycling-road',
      maintenance: false,
    })
    expect(JSON.stringify(body)).not.toContain(sensitiveDetail)
  })

  it('does not forward upstream HTTP error bodies', async () => {
    const sensitiveDetail = 'Provider diagnostics token=do-not-disclose'
    globalThis.fetch = vi.fn().mockResolvedValue(new Response(
      JSON.stringify({ error: sensitiveDetail, apiKey: 'do-not-disclose' }),
      { status: 500, headers: { 'Content-Type': 'application/json' } },
    )) as typeof globalThis.fetch

    const env = { ORS_API_KEY: 'test-api-key' } as Env
    const request = new Request(
      'https://api.test/v2/directions/cycling-road/geojson',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ coordinates: [[-3.7, 40.4], [-3.6, 40.5]] }),
      },
    )

    const response = await handleOrsProxy(request, env, '/v2/directions/cycling-road/geojson')
    const body = await response.json()

    expect(response.status).toBe(502)
    expect(body).toEqual({
      error: 'Routing provider request failed',
      code: 'provider_error',
      profile: 'cycling-road',
      maintenance: false,
    })
    expect(JSON.stringify(body)).not.toContain(sensitiveDetail)
    expect(JSON.stringify(body)).not.toContain('do-not-disclose')
  })
})
