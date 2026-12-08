import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  adminGetDocument: vi.fn(),
  writeUserPlan: vi.fn(),
  recordBusinessEvent: vi.fn(),
  verifyFirebaseIdToken: vi.fn(),
}))

vi.mock('./firestore', () => ({
  adminGetDocument: mocks.adminGetDocument,
  writeUserPlan: mocks.writeUserPlan,
  getAccessToken: vi.fn().mockResolvedValue('token'),
  parseServiceAccount: vi.fn().mockReturnValue({ project_id: 'p' }),
  fieldString: vi.fn(),
}))
vi.mock('./businessEvents', () => ({ recordBusinessEvent: mocks.recordBusinessEvent }))
vi.mock('./firebaseAuth', () => ({ verifyFirebaseIdToken: mocks.verifyFirebaseIdToken }))

import { BETA_MAX_TESTERS, claimBetaReward, handleBetaClaim } from './betaProgram'

const env = { FIREBASE_SERVICE_ACCOUNT: '{}', FIREBASE_PROJECT_ID: 'p' } as any
const NOW = Date.parse('2026-12-10T10:00:00Z')

function res(status: number) {
  return { ok: status >= 200 && status < 300, status, json: async () => ({}), text: async () => '' }
}

function docs(map: Record<string, unknown>) {
  mocks.adminGetDocument.mockImplementation(async (_p: string, _t: string, path: string) => map[path] ?? null)
}

let fetchMock: ReturnType<typeof vi.fn>
beforeEach(() => {
  vi.clearAllMocks()
  fetchMock = vi.fn().mockResolvedValue(res(200))
  vi.stubGlobal('fetch', fetchMock)
})
afterEach(() => vi.unstubAllGlobals())

describe('beta Android · premio', () => {
  it('concede 90 días una sola vez y cuenta la plaza', async () => {
    docs({ 'betaProgram/android': { fields: { claims: { integerValue: '3' } }, updateTime: 't1' } })
    const out = await claimBetaReward(env, 'u1', NOW)
    expect(out).toEqual({ ok: true, premiumUntil: '2027-03-10T10:00:00.000Z', alreadyClaimed: false })
    const body = JSON.parse(fetchMock.mock.calls[0][1].body)
    expect(body.writes[0].currentDocument).toEqual({ exists: false })
    expect(body.writes[1].update.fields.claims.integerValue).toBe('4')
    expect(body.writes[2].update.fields.giftPremiumUntil.timestampValue).toBe('2027-03-10T10:00:00.000Z')
    expect(mocks.writeUserPlan).toHaveBeenCalledWith(env, 'u1', 'premium')
  })

  it('suma a un regalo que aún no ha caducado', async () => {
    docs({ 'subscriptions/u1': { fields: { giftPremiumUntil: { timestampValue: '2027-01-10T10:00:00.000Z' } }, updateTime: 's' } })
    const out = await claimBetaReward(env, 'u1', NOW)
    expect(out.ok && out.premiumUntil).toBe('2027-04-10T10:00:00.000Z')
  })

  it('no repite el premio', async () => {
    docs({ 'betaTesters/u1': { fields: { premiumUntil: { timestampValue: '2027-03-10T10:00:00.000Z' } } } })
    const out = await claimBetaReward(env, 'u1', NOW)
    expect(out).toEqual({ ok: true, premiumUntil: '2027-03-10T10:00:00.000Z', alreadyClaimed: true })
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('respeta plazas y fecha de cierre', async () => {
    docs({ 'betaProgram/android': { fields: { claims: { integerValue: String(BETA_MAX_TESTERS) } } } })
    expect(await claimBetaReward(env, 'u1', NOW)).toEqual({ ok: false, code: 'beta_full' })
    docs({})
    expect(await claimBetaReward(env, 'u1', Date.parse('2027-04-02T00:00:00Z'))).toEqual({ ok: false, code: 'beta_closed' })
  })

  it('solo se reclama desde la app Android con cuenta', async () => {
    mocks.verifyFirebaseIdToken.mockResolvedValue({ uid: 'u1', isAnonymous: false })
    const web = await handleBetaClaim(new Request('https://x/beta/claim', { method: 'POST', headers: { Authorization: 'Bearer t' } }), env)
    expect(web.status).toBe(403)
    mocks.verifyFirebaseIdToken.mockResolvedValue({ uid: 'u1', isAnonymous: true })
    const anon = await handleBetaClaim(
      new Request('https://x/beta/claim', { method: 'POST', headers: { Authorization: 'Bearer t', 'X-PedalMap-Platform': 'android' } }),
      env,
    )
    expect(anon.status).toBe(403)
  })
})
