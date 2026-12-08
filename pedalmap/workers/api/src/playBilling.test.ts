import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import {
  handlePlayRtdn,
  interpretSubscription,
  obfuscatedAccountIdFor,
  verifyAndStorePlayPurchase,
} from './playBilling'
import { evaluatePlan } from './entitlementRules'
import type { Env } from './types'

const originalImportKey = globalThis.crypto.subtle.importKey
const originalSign = globalThis.crypto.subtle.sign
const originalFetch = globalThis.fetch

const env = {
  FIREBASE_SERVICE_ACCOUNT: JSON.stringify({
    client_email: 'play-test@example.invalid',
    private_key: '-----BEGIN PRIVATE KEY-----AQID-----END PRIVATE KEY-----',
    project_id: 'pedalmap-play-test',
    token_uri: 'https://oauth2.googleapis.com/token',
  }),
  FIREBASE_PROJECT_ID: 'pedalmap-play-test',
  PLAY_RTDN_TOKEN: 'rtdn-secret',
} as Env

const NOW = Date.parse('2026-12-08T12:00:00Z')
const FUTURE = '2027-01-08T12:00:00Z'

let playResponse: Record<string, unknown>
let indexOwner: string | null
let commits: Array<Record<string, any>>
let acks: number
let userPlanWrites: string[]

function response(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })
}

beforeEach(async () => {
  globalThis.crypto.subtle.importKey = (async () => ({})) as typeof globalThis.crypto.subtle.importKey
  globalThis.crypto.subtle.sign = (async () => new ArrayBuffer(0)) as typeof globalThis.crypto.subtle.sign
  commits = []
  acks = 0
  userPlanWrites = []
  indexOwner = null
  playResponse = {
    subscriptionState: 'SUBSCRIPTION_STATE_ACTIVE',
    acknowledgementState: 'ACKNOWLEDGEMENT_STATE_PENDING',
    externalAccountIdentifiers: { obfuscatedExternalAccountId: await obfuscatedAccountIdFor('u1') },
    lineItems: [{ productId: 'pedalmap_premium', expiryTime: FUTURE, offerDetails: { basePlanId: 'anual' } }],
  }
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input)
    const method = init?.method ?? 'GET'
    if (url.includes('oauth2.googleapis.com')) return response({ access_token: 'tok' })
    if (url.includes('/purchases/subscriptionsv2/tokens/')) return response(playResponse)
    if (url.includes(':acknowledge')) {
      acks += 1
      return response({})
    }
    if (url.includes('/documents/playPurchases/')) {
      return indexOwner ? response({ fields: { uid: { stringValue: indexOwner } } }) : response({}, 404)
    }
    if (url.endsWith(':commit')) {
      commits.push(JSON.parse(String(init?.body)))
      return response({})
    }
    if (url.includes('/documents/users/') && method === 'PATCH') {
      userPlanWrites.push(JSON.parse(String(init?.body)).fields.plan.stringValue)
      return response({})
    }
    if (url.includes('/documents/subscriptions/') || url.includes('/documents/users/')) return response({}, 404)
    return response({ error: `unexpected ${method} ${url}` }, 500)
  }) as typeof globalThis.fetch
})

afterEach(() => {
  globalThis.crypto.subtle.importKey = originalImportKey
  globalThis.crypto.subtle.sign = originalSign
  globalThis.fetch = originalFetch
})

describe('interpretSubscription', () => {
  it('activa, en gracia y cancelada-pero-pagada dan acceso hasta expiryTime', () => {
    for (const state of ['SUBSCRIPTION_STATE_ACTIVE', 'SUBSCRIPTION_STATE_IN_GRACE_PERIOD', 'SUBSCRIPTION_STATE_CANCELED']) {
      const v = interpretSubscription(
        { subscriptionState: state, lineItems: [{ productId: 'pedalmap_premium', expiryTime: FUTURE }] },
        NOW,
      )
      expect(v.entitled).toBe(true)
      expect(v.premiumUntil).toBe(new Date(FUTURE).toISOString())
    }
  })

  it('en espera, caducada o con fecha pasada no dan acceso', () => {
    expect(interpretSubscription({ subscriptionState: 'SUBSCRIPTION_STATE_ON_HOLD', lineItems: [{ productId: 'pedalmap_premium', expiryTime: FUTURE }] }, NOW).entitled).toBe(false)
    expect(interpretSubscription({ subscriptionState: 'SUBSCRIPTION_STATE_EXPIRED', lineItems: [{ productId: 'pedalmap_premium', expiryTime: FUTURE }] }, NOW).entitled).toBe(false)
    expect(interpretSubscription({ subscriptionState: 'SUBSCRIPTION_STATE_ACTIVE', lineItems: [{ productId: 'pedalmap_premium', expiryTime: '2026-01-01T00:00:00Z' }] }, NOW).entitled).toBe(false)
  })
})

describe('verifyAndStorePlayPurchase', () => {
  it('reconoce la compra, guarda el fin del periodo y da Premium', async () => {
    const v = await verifyAndStorePlayPurchase(env, 'u1', 'token-abc')
    expect(v.entitled).toBe(true)
    expect(acks).toBe(1)
    const subWrite = commits[0].writes[1].update
    expect(subWrite.name).toContain('/subscriptions/u1')
    expect(subWrite.fields.playPremiumUntil.timestampValue).toBe(new Date(FUTURE).toISOString())
    expect(userPlanWrites).toEqual(['premium'])
  })

  it('rechaza una compra hecha desde otra cuenta de PedalMap', async () => {
    await expect(verifyAndStorePlayPurchase(env, 'u2', 'token-abc')).rejects.toMatchObject({ code: 'account_mismatch' })
    expect(commits).toHaveLength(0)
  })

  it('rechaza un token ya ligado a otra cuenta', async () => {
    indexOwner = 'otra'
    await expect(verifyAndStorePlayPurchase(env, 'u1', 'token-abc')).rejects.toMatchObject({ code: 'token_in_use' })
  })
})

describe('evaluatePlan con Google Play', () => {
  it('playPremiumUntil vigente convierte free en premium con origen Play', () => {
    const r = evaluatePlan({
      allowlisted: false,
      sub: { playPremiumUntil: FUTURE },
      stripeSubs: [],
      emailVerified: true,
      hasGrupetaSeat: false,
      nowMs: NOW,
    })
    expect(r.plan).toBe('premium')
    expect(r.playPremium).toBe(true)
  })
})

describe('handlePlayRtdn', () => {
  it('exige el token secreto', async () => {
    const res = await handlePlayRtdn(new Request('https://x/play/rtdn?token=mal', { method: 'POST', body: '{}' }), env)
    expect(res.status).toBe(403)
  })

  it('refresca una compra conocida', async () => {
    indexOwner = 'u1'
    const data = btoa(JSON.stringify({ packageName: 'com.pedalmap.app', subscriptionNotification: { purchaseToken: 'token-abc' } }))
    const res = await handlePlayRtdn(
      new Request('https://x/play/rtdn?token=rtdn-secret', { method: 'POST', body: JSON.stringify({ message: { data } }) }),
      env,
    )
    expect(res.status).toBe(200)
    expect(commits).toHaveLength(1)
  })
})
