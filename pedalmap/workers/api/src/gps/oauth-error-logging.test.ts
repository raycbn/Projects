import { afterEach, describe, expect, it, vi } from 'vitest'
import { handleGarminOAuthCallback } from './garmin'
import { makeGarminState } from './garminState'
import { handleIgpsportOAuthCallback } from './igpsport'
import { makeOAuthState } from './oauthState'
import { handleWahooOAuthCallback } from './wahoo'
import type { Env } from '../types'

const originalFetch = globalThis.fetch
const oauthAccessFixture = 'oauth-access-token-fixture-do-not-log'
const oauthRefreshFixture = 'oauth-refresh-token-fixture-do-not-log'

afterEach(() => {
  globalThis.fetch = originalFetch
  vi.restoreAllMocks()
})

function failedTokenResponse(): Response {
  return new Response(JSON.stringify({
    access_token: oauthAccessFixture,
    refresh_token: oauthRefreshFixture,
    error: 'invalid_client',
  }), {
    status: 400,
    headers: { 'Content-Type': 'application/json' },
  })
}

describe('GPS OAuth token-exchange error logging', () => {
  it.each([
    {
      provider: 'Garmin',
      logLabel: '[garmin] token exchange failed',
      makeRequest: async () => {
        const state = await makeGarminState('garmin-test-secret', 'gps-test-user', 'pkce-verifier-fixture')
        return new Request(`https://worker.test/gps/garmin/oauth/callback?code=test-code&state=${encodeURIComponent(state)}`)
      },
      env: {
        GARMIN_CLIENT_ID: 'garmin-test-client',
        GARMIN_CLIENT_SECRET: 'garmin-test-secret',
        APP_URL: 'https://app.test',
      } as Env,
      invoke: (request: Request, env: Env) => handleGarminOAuthCallback(request, env),
    },
    {
      provider: 'iGPSPORT',
      logLabel: '[igpsport] token exchange failed',
      makeRequest: async () => {
        const state = await makeOAuthState('igpsport-test-secret', 'gps-test-user', 'igpsport')
        return new Request(`https://worker.test/gps/igpsport/oauth/callback?code=test-code&state=${encodeURIComponent(state)}`)
      },
      env: {
        IGPSPORT_CLIENT_ID: 'igpsport-test-client',
        IGPSPORT_CLIENT_SECRET: 'igpsport-test-secret',
        APP_URL: 'https://app.test',
      } as Env,
      invoke: (request: Request, env: Env) => handleIgpsportOAuthCallback(request, env),
    },
    {
      provider: 'Wahoo',
      logLabel: '[wahoo] token exchange failed',
      makeRequest: async () => {
        const state = await makeOAuthState('wahoo-test-secret', 'gps-test-user', 'wahoo')
        return new Request(`https://worker.test/gps/wahoo/oauth/callback?code=test-code&state=${encodeURIComponent(state)}`)
      },
      env: {
        WAHOO_CLIENT_ID: 'wahoo-test-client',
        WAHOO_CLIENT_SECRET: 'wahoo-test-secret',
        APP_URL: 'https://app.test',
      } as Env,
      invoke: (request: Request, env: Env) => handleWahooOAuthCallback(request, env),
    },
  ])('$provider does not log token response bodies on exchange failure', async ({ logLabel, makeRequest, env, invoke }) => {
    globalThis.fetch = vi.fn().mockResolvedValue(failedTokenResponse()) as typeof globalThis.fetch
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {})

    const response = await invoke(await makeRequest(), env)

    expect(response.status).toBe(302)
    expect(response.headers.get('Location')).toContain('reason=token')
    expect(consoleError).toHaveBeenCalledWith(logLabel, { status: 400 })
    expect(JSON.stringify(consoleError.mock.calls)).not.toContain(oauthAccessFixture)
    expect(JSON.stringify(consoleError.mock.calls)).not.toContain(oauthRefreshFixture)
  })

  it('normalizes untrusted Wahoo OAuth error parameters before redirecting', async () => {
    const response = await handleWahooOAuthCallback(
      new Request('https://worker.test/gps/wahoo/oauth/callback?error=token%3Ddo-not-disclose'),
      {
        WAHOO_CLIENT_ID: 'wahoo-test-client',
        WAHOO_CLIENT_SECRET: 'wahoo-test-secret',
        APP_URL: 'https://app.test',
      } as Env,
    )
    const location = new URL(response.headers.get('Location')!)

    expect(response.status).toBe(302)
    expect(location.searchParams.get('reason')).toBe('oauth_error')
    expect(location.toString()).not.toContain('do-not-disclose')
  })
})
