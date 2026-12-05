import { afterEach, describe, expect, it, vi } from 'vitest'
import { handleValhallaProxy } from './valhalla'
import type { Env } from './types'

const originalFetch = globalThis.fetch

afterEach(() => {
  globalThis.fetch = originalFetch
  vi.restoreAllMocks()
})

describe('handleValhallaProxy', () => {
  it('does not expose upstream network error details', async () => {
    const sensitiveDetail = 'https://api.stadiamaps.com/route/v1?api_key=do-not-disclose'
    globalThis.fetch = vi.fn().mockRejectedValue(new Error(sensitiveDetail)) as typeof globalThis.fetch

    const request = new Request('https://api.test/valhalla/route', {
      method: 'POST',
      body: JSON.stringify({ locations: [{ lat: 40.4, lon: -3.7 }] }),
    })
    const response = await handleValhallaProxy(
      request,
      { STADIA_API_KEY: 'test-key' } as Env,
      'route',
    )
    const body = await response.json()

    expect(response.status).toBe(502)
    expect(body).toEqual({
      error: 'Valhalla network error',
      code: 'provider_unavailable',
    })
    expect(JSON.stringify(body)).not.toContain(sensitiveDetail)
  })

  it('does not forward upstream HTTP error bodies', async () => {
    const sensitiveDetail = 'Provider diagnostics token=do-not-disclose'
    globalThis.fetch = vi.fn().mockResolvedValue(new Response(
      JSON.stringify({ error: sensitiveDetail, apiKey: 'do-not-disclose' }),
      { status: 500, headers: { 'Content-Type': 'application/json' } },
    )) as typeof globalThis.fetch

    const response = await handleValhallaProxy(
      new Request('https://api.test/valhalla/route', { method: 'POST', body: '{}' }),
      { STADIA_API_KEY: 'test-key' } as Env,
      'route',
    )
    const body = await response.json()

    expect(response.status).toBe(502)
    expect(body).toEqual({
      error: 'Routing provider request failed',
      code: 'provider_error',
    })
    expect(JSON.stringify(body)).not.toContain(sensitiveDetail)
    expect(JSON.stringify(body)).not.toContain('do-not-disclose')
  })
})
