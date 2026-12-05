import { afterEach, describe, expect, it, vi } from 'vitest'
import * as firestore from '../firestore'
import { syncWahooRecent } from './wahoo'
import type { FirebaseIdentity } from '../firebaseAuth'
import type { Env } from '../types'

const originalFetch = globalThis.fetch

afterEach(() => {
  globalThis.fetch = originalFetch
  vi.restoreAllMocks()
})

describe('syncWahooRecent error sanitization', () => {
  it('does not expose upstream activity-list errors', async () => {
    const sensitiveDetail = 'OAuth provider diagnostic token=do-not-disclose'
    vi.spyOn(firestore, 'readGpsConnection').mockResolvedValue({
      provider: 'wahoo',
      externalUserId: 'wahoo-test-user',
      accessToken: 'wahoo-access-fixture',
      refreshToken: 'wahoo-refresh-fixture',
      expiresAt: Math.floor(Date.now() / 1000) + 3600,
      scope: 'workouts_read',
    })
    globalThis.fetch = vi.fn().mockResolvedValue(new Response(JSON.stringify({
      message: sensitiveDetail,
      access_token: 'response-access-fixture',
    }), {
      status: 502,
      headers: { 'Content-Type': 'application/json' },
    })) as typeof globalThis.fetch
    const identity = {
      uid: 'wahoo-test-user',
      email: undefined,
      emailVerified: false,
      isAnonymous: false,
    } satisfies FirebaseIdentity

    const response = await syncWahooRecent({
      WAHOO_CLIENT_ID: 'wahoo-test-client',
      WAHOO_CLIENT_SECRET: 'wahoo-test-secret',
    } as Env, identity)
    const body = await response.json()

    expect(response.status).toBe(502)
    expect(body).toEqual({
      error: 'No se pudieron consultar las actividades de Wahoo.',
      code: 'gps_provider_error',
    })
    expect(JSON.stringify(body)).not.toContain(sensitiveDetail)
    expect(JSON.stringify(body)).not.toContain('response-access-fixture')
  })
})
