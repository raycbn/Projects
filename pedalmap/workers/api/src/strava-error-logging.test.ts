import { afterEach, describe, expect, it, vi } from 'vitest'
import * as firestore from './firestore'
import {
  handleStravaListActivities,
  handleStravaOAuthCallback,
  handleStravaOAuthStart,
} from './strava'
import type { Env, FirebaseIdentity } from './types'

const originalFetch = globalThis.fetch
const accessFixture = 'strava-access-token-fixture-do-not-log'
const refreshFixture = 'strava-refresh-token-fixture-do-not-log'
const env = {
  STRAVA_CLIENT_ID: 'strava-client-fixture',
  STRAVA_CLIENT_SECRET: 'strava-secret-fixture',
  APP_URL: 'https://app.example.test',
} as Env
const identity = {
  uid: 'strava-test-user',
  email: undefined,
  emailVerified: false,
  isAnonymous: false,
} satisfies FirebaseIdentity

afterEach(() => {
  globalThis.fetch = originalFetch
  vi.restoreAllMocks()
})

async function validState(): Promise<string> {
  const response = await handleStravaOAuthStart(
    new Request('https://worker.example.test/strava/oauth/start'),
    env,
    identity,
  )
  const body = await response.json() as { url: string }
  return new URL(body.url).searchParams.get('state')!
}

function callbackRequest(state: string): Request {
  return new Request(
    `https://worker.example.test/strava/oauth/callback?code=fixture-code&state=${encodeURIComponent(state)}&scope=activity:read`,
  )
}

describe('Strava OAuth error log sanitization', () => {
  it('does not log provider token response bodies when exchange fails', async () => {
    const state = await validState()
    globalThis.fetch = vi.fn().mockResolvedValue(new Response(JSON.stringify({
      access_token: accessFixture,
      refresh_token: refreshFixture,
      error: 'invalid_client',
    }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    })) as typeof globalThis.fetch
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {})

    const response = await handleStravaOAuthCallback(callbackRequest(state), env)

    expect(response.status).toBe(302)
    expect(response.headers.get('Location')).toContain('reason=token')
    expect(consoleError).toHaveBeenCalledWith('[strava] token exchange failed', { status: 400 })
    expect(JSON.stringify(consoleError.mock.calls)).not.toContain(accessFixture)
    expect(JSON.stringify(consoleError.mock.calls)).not.toContain(refreshFixture)
  })

  it('does not log provider error bodies when the post-auth probe fails', async () => {
    const state = await validState()
    const sensitiveDetail = 'provider says token=do-not-disclose'
    vi.spyOn(firestore, 'writeStravaConnection').mockResolvedValue()
    vi.spyOn(firestore, 'deleteStravaConnection').mockResolvedValue()
    globalThis.fetch = vi.fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({
        access_token: accessFixture,
        refresh_token: refreshFixture,
        expires_at: Math.floor(Date.now() / 1000) + 3600,
        athlete: { id: 123 },
        scope: 'activity:read',
      }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }))
      .mockResolvedValueOnce(new Response(JSON.stringify({
        message: sensitiveDetail,
        errors: [{ resource: 'activity', field: 'read', code: 'forbidden' }],
      }), {
        status: 403,
        headers: { 'Content-Type': 'application/json' },
      })) as unknown as typeof globalThis.fetch
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {})

    const response = await handleStravaOAuthCallback(callbackRequest(state), env)

    expect(response.status).toBe(302)
    expect(response.headers.get('Location')).toContain('reason=forbidden_probe')
    expect(consoleError).toHaveBeenCalledWith('[strava] post-auth probe failed', 403)
    expect(JSON.stringify(consoleError.mock.calls)).not.toContain(sensitiveDetail)
  })

  it('does not log raw exceptions while refreshing a Strava connection', async () => {
    const sensitiveDetail = 'refresh provider token=do-not-disclose'
    vi.spyOn(firestore, 'readStravaConnection').mockResolvedValue({
      athleteId: 123,
      accessToken: accessFixture,
      refreshToken: refreshFixture,
      expiresAt: 1,
      scope: 'activity:read',
    })
    globalThis.fetch = vi.fn().mockRejectedValue(new Error(sensitiveDetail)) as typeof globalThis.fetch
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {})

    const response = await handleStravaListActivities(
      env,
      identity,
      new Request('https://worker.example.test/strava/activities'),
    )

    expect(response.status).toBe(401)
    expect(await response.json()).toMatchObject({ code: 'strava_reauth' })
    expect(consoleError).toHaveBeenCalledWith('[strava] refresh failed', { errorName: 'Error' })
    expect(JSON.stringify(consoleError.mock.calls)).not.toContain(sensitiveDetail)
  })

  it.each([
    {
      status: 500,
      payload: {
        message: 'Provider internal stack token=do-not-disclose',
        errors: [{ resource: 'server', field: 'request', code: 'internal' }],
      },
      expectedStatus: 502,
      expectedBody: { error: 'Strava no pudo completar la solicitud.', code: 'strava_provider_error' },
    },
    {
      status: 403,
      payload: {
        message: 'OAuth diagnostic token=do-not-disclose',
        errors: [{ resource: 'activity', field: 'activity:read', code: 'missing' }],
      },
      expectedStatus: 403,
      expectedBody: {
        error: 'Falta permiso de actividades en Strava. Desactiva la sync y vuelve a activarla; acepta «Ver tus actividades».',
        code: 'strava_missing_activity_scope',
      },
    },
    {
      status: 403,
      payload: {
        message: 'Application diagnostic token=do-not-disclose',
        errors: [{ resource: 'application', field: 'status', code: 'inactive' }],
      },
      expectedStatus: 403,
      expectedBody: {
        error: 'Strava exige suscripción de pago en la cuenta del dueño de la API (Standard Tier). Activa Strava Premium en la cuenta que creó la app y vuelve a intentar.',
        code: 'strava_app_inactive_subscription',
      },
    },
  ])('returns a sanitized Strava API error for HTTP $status', async ({ status, payload, expectedStatus, expectedBody }) => {
    vi.spyOn(firestore, 'readStravaConnection').mockResolvedValue({
      athleteId: 123,
      accessToken: accessFixture,
      refreshToken: refreshFixture,
      expiresAt: Math.floor(Date.now() / 1000) + 3600,
      scope: 'activity:read',
    })
    globalThis.fetch = vi.fn().mockResolvedValue(new Response(JSON.stringify(payload), {
      status,
      headers: { 'Content-Type': 'application/json' },
    })) as typeof globalThis.fetch

    const response = await handleStravaListActivities(
      env,
      identity,
      new Request('https://worker.example.test/strava/activities'),
    )
    const body = await response.json()

    expect(response.status).toBe(expectedStatus)
    expect(body).toEqual(expectedBody)
    expect(JSON.stringify(body)).not.toContain('do-not-disclose')
    expect(JSON.stringify(body)).not.toContain('stravaErrors')
    expect(JSON.stringify(body)).not.toContain('stravaMessage')
  })

  it.each([
    ['access_denied', 'access_denied'],
    ['token=do-not-disclose', 'oauth_error'],
  ])('normalizes untrusted OAuth error %s before redirecting', async (oauthError, expectedReason) => {
    const response = await handleStravaOAuthCallback(
      new Request(`https://worker.example.test/strava/oauth/callback?error=${encodeURIComponent(oauthError)}`),
      env,
    )
    const location = new URL(response.headers.get('Location')!)

    expect(response.status).toBe(302)
    expect(location.searchParams.get('reason')).toBe(expectedReason)
    expect(location.toString()).not.toContain('do-not-disclose')
  })
})
