import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  adminGetDocument: vi.fn(),
  writeUserPlan: vi.fn(),
  recordBusinessEvent: vi.fn(),
}))

vi.mock('./firestore', () => ({
  adminGetDocument: mocks.adminGetDocument,
  writeUserPlan: mocks.writeUserPlan,
  getAccessToken: vi.fn().mockResolvedValue('token'),
  parseServiceAccount: vi.fn().mockReturnValue({ project_id: 'p' }),
  fieldString: vi.fn(),
}))
vi.mock('./businessEvents', () => ({ recordBusinessEvent: mocks.recordBusinessEvent }))

import { REVERSE_TRIAL_DAYS, isReverseTrialEnabled, startReverseTrial } from './reverseTrial'
import { evaluatePlan } from './entitlementRules'

const env = { FIREBASE_SERVICE_ACCOUNT: '{}', FIREBASE_PROJECT_ID: 'p', REVERSE_TRIAL_ENABLED: 'true' } as any
const NOW = Date.parse('2026-12-11T10:00:00Z')
const UNTIL = '2026-12-25T10:00:00.000Z'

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
  docs({})
})
afterEach(() => vi.unstubAllGlobals())

describe('S12 · prueba inversa', () => {
  it('está apagada salvo REVERSE_TRIAL_ENABLED="true"', async () => {
    expect(isReverseTrialEnabled({})).toBe(false)
    expect(isReverseTrialEnabled({ REVERSE_TRIAL_ENABLED: 'false' })).toBe(false)
    const out = await startReverseTrial({ ...env, REVERSE_TRIAL_ENABLED: undefined }, 'u1', NOW)
    expect(out).toEqual({ started: false, reason: 'disabled' })
    expect(fetchMock).not.toHaveBeenCalled()
    expect(mocks.writeUserPlan).not.toHaveBeenCalled()
  })

  it('da 14 días de Premium una sola vez, sin tocar Stripe', async () => {
    expect(REVERSE_TRIAL_DAYS).toBe(14)
    const out = await startReverseTrial(env, 'u1', NOW)
    expect(out).toEqual({ started: true, premiumUntil: UNTIL })
    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(String(fetchMock.mock.calls[0][0])).toContain('firestore.googleapis.com')
    const body = JSON.parse(fetchMock.mock.calls[0][1].body)
    expect(body.writes[0].update.name).toMatch(/reverseTrials\/u1$/)
    expect(body.writes[0].currentDocument).toEqual({ exists: false })
    expect(body.writes[1].update.fields.trialPremiumUntil.timestampValue).toBe(UNTIL)
    expect(body.writes[1].updateMask.fieldPaths).toEqual(['userId', 'trialPremiumUntil', 'updatedAt'])
    expect(mocks.writeUserPlan).toHaveBeenCalledWith(env, 'u1', 'premium')
    expect(mocks.recordBusinessEvent).toHaveBeenCalledWith(env, expect.objectContaining({ type: 'reverse_trial_started', uid: 'u1' }))
  })

  it('no repite la prueba', async () => {
    docs({ 'reverseTrials/u1': { fields: {} } })
    expect(await startReverseTrial(env, 'u1', NOW)).toEqual({ started: false, reason: 'already_started' })
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('respeta la suscripción existente (precondición updateTime) y reintenta si cambia', async () => {
    docs({ 'subscriptions/u1': { fields: {}, updateTime: 't1' } })
    fetchMock.mockResolvedValueOnce(res(409)).mockResolvedValueOnce(res(200))
    const out = await startReverseTrial(env, 'u1', NOW)
    expect(out.started).toBe(true)
    const body = JSON.parse(fetchMock.mock.calls[0][1].body)
    expect(body.writes[1].currentDocument).toEqual({ updateTime: 't1' })
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  it('el plan efectivo es Premium durante la prueba y Free al acabar', () => {
    const base = { allowlisted: false, stripeSubs: [], emailVerified: true, hasGrupetaSeat: false }
    const during = evaluatePlan({ ...base, sub: { trialPremiumUntil: UNTIL }, nowMs: NOW })
    expect(during.plan).toBe('premium')
    expect(during.trialPremium).toBe(true)
    const after = evaluatePlan({ ...base, sub: { trialPremiumUntil: UNTIL }, nowMs: Date.parse(UNTIL) + 1 })
    expect(after.plan).toBe('free')
  })

  it('un regalo vigente manda sobre la prueba', () => {
    const base = { allowlisted: false, stripeSubs: [], emailVerified: true, hasGrupetaSeat: false }
    const out = evaluatePlan({
      ...base,
      sub: { trialPremiumUntil: UNTIL, giftPremiumUntil: '2027-12-01T00:00:00.000Z' },
      nowMs: NOW,
    })
    expect(out.giftPremium).toBe(true)
    expect(out.trialPremium).toBeUndefined()
  })
})
