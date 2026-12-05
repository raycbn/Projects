import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  routingAuthHeaders: vi.fn(),
}))

vi.mock('@/lib/routingAuth', () => ({
  routingAuthHeaders: mocks.routingAuthHeaders,
}))

import {
  claimServerGpxExport,
  fetchServerEntitlements,
  syncServerPlan,
} from '@/lib/planSync'

const entitlements = {
  ok: true,
  plan: 'free' as const,
  allowlisted: false,
  gpxExport: true,
  freeGpxRemaining: 1,
  maxRoutesSaved: 5,
  routesSaved: 0,
}

let fetchMock: ReturnType<typeof vi.fn>

beforeEach(() => {
  vi.stubEnv('VITE_PEDALMAP_API_URL', 'https://qa-api.example.test/')
  vi.stubEnv('VITE_ROUTING_PROXY_URL', '')
  mocks.routingAuthHeaders.mockReset().mockImplementation(async (extra = {}) => ({
    ...extra,
    Authorization: 'Bearer synthetic-id-token',
  }))
  fetchMock = vi.fn()
  vi.stubGlobal('fetch', fetchMock)
})

afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('planSync', () => {
  it('posts authenticated sync-plan request to the configured API base', async () => {
    fetchMock.mockResolvedValue(new Response(JSON.stringify(entitlements), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    }))

    await expect(syncServerPlan()).resolves.toMatchObject(entitlements)
    expect(mocks.routingAuthHeaders).toHaveBeenCalledOnce()
    expect(fetchMock).toHaveBeenCalledWith(
      'https://qa-api.example.test/me/sync-plan',
      {
        method: 'POST',
        headers: { Authorization: 'Bearer synthetic-id-token' },
      },
    )
  })

  it('returns null and logs only the status for an unsuccessful sync-plan response', async () => {
    fetchMock.mockResolvedValue(new Response('private provider detail', { status: 503 }))
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})

    await expect(syncServerPlan()).resolves.toBeNull()

    expect(warn).toHaveBeenCalledWith('[planSync] sync-plan', 503)
    expect(JSON.stringify(warn.mock.calls)).not.toContain('private provider detail')
  })

  it('does not log the raw network exception when sync-plan fails', async () => {
    fetchMock.mockRejectedValue(new Error('synthetic-private-token-detail'))
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})

    await expect(syncServerPlan()).resolves.toBeNull()

    expect(warn).toHaveBeenCalledWith('[planSync] sync-plan failed', {
      errorName: 'Error',
    })
    expect(JSON.stringify(warn.mock.calls)).not.toContain('synthetic-private-token-detail')
  })

  it('fetches entitlements with an authorization header and accepts', async () => {
    fetchMock.mockResolvedValue(new Response(JSON.stringify(entitlements), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    }))

    await expect(fetchServerEntitlements()).resolves.toMatchObject(entitlements)
    expect(fetchMock).toHaveBeenCalledWith(
      'https://qa-api.example.test/me/entitlements',
      {
        method: 'GET',
        headers: {
          Authorization: 'Bearer synthetic-id-token',
          Accept: 'application/json',
        },
      },
    )
  })

  it('does not log raw API error messages from a failed GPX claim', async () => {
    fetchMock.mockResolvedValue(new Response(JSON.stringify({
      error: 'synthetic-private-provider-detail',
      code: 'unauthorized',
    }), { status: 401 }))
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})

    await claimServerGpxExport()

    expect(warn).toHaveBeenCalledWith('[planSync] claim-gpx unauthorized', {
      status: 401,
    })
    expect(JSON.stringify(warn.mock.calls)).not.toContain('synthetic-private-provider-detail')
    expect(JSON.stringify(warn.mock.calls)).not.toContain('synthetic-id-token')
  })

  it('fails closed and logs only the error name when GPX claim networking fails', async () => {
    fetchMock.mockRejectedValue(new Error('synthetic-private-token-detail'))
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})

    await expect(claimServerGpxExport()).resolves.toEqual({
      allowed: false,
      remaining: 0,
      error: 'quota_unavailable',
    })
    expect(warn).toHaveBeenCalledWith('[planSync] claim-gpx failed', {
      errorName: 'Error',
    })
    expect(JSON.stringify(warn.mock.calls)).not.toContain('synthetic-private-token-detail')
  })
})
