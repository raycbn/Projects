import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const activate = vi.fn(async () => undefined)
const deactivate = vi.fn(async () => undefined)
const issue = vi.fn(async () => ({ code: 'PM-REGALO-1', created: true }))
const mail = vi.fn(async () => undefined)

vi.mock('./grupetaPack', () => ({
  activateGrupetaPack: (...a: unknown[]) => activate(...(a as [])),
  deactivateGrupetaPack: (...a: unknown[]) => deactivate(...(a as [])),
}))
vi.mock('./giftCards', () => ({
  issueGiftCardForSession: (...a: unknown[]) => issue(...(a as [])),
  giftCodeEmail: () => ({}),
  isGiftCardsEnabled: (env: { GIFT_CARDS_ENABLED?: string }) => env.GIFT_CARDS_ENABLED === 'true',
  GIFT_DURATION_DAYS: 365,
}))
vi.mock('./mail', () => ({ sendMail: (...a: unknown[]) => mail(...(a as [])) }))

import { issuePlayGiftCard, obfuscatedAccountIdFor, verifyAndStorePlayPurchase } from './playBilling'
import type { Env } from './types'

const originalImportKey = globalThis.crypto.subtle.importKey
const originalSign = globalThis.crypto.subtle.sign
const originalFetch = globalThis.fetch

const env = {
  FIREBASE_SERVICE_ACCOUNT: JSON.stringify({
    client_email: 'x@example.invalid',
    private_key: '-----BEGIN PRIVATE KEY-----AQID-----END PRIVATE KEY-----',
    project_id: 'p',
    token_uri: 'https://oauth2.googleapis.com/token',
  }),
  FIREBASE_PROJECT_ID: 'p',
  GIFT_CARDS_ENABLED: 'true',
} as Env

let product: Record<string, unknown>
let consumed: number
const sub = async (uid: string) => ({
  subscriptionState: 'SUBSCRIPTION_STATE_ACTIVE',
  acknowledgementState: 'ACKNOWLEDGEMENT_STATE_ACKNOWLEDGED',
  externalAccountIdentifiers: { obfuscatedExternalAccountId: await obfuscatedAccountIdFor(uid) },
  lineItems: [{ productId: 'pedalmap_grupeta', expiryTime: '2099-01-01T00:00:00Z', offerDetails: { basePlanId: 'mensual' } }],
})

function response(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })
}

beforeEach(async () => {
  globalThis.crypto.subtle.importKey = (async () => ({})) as typeof globalThis.crypto.subtle.importKey
  globalThis.crypto.subtle.sign = (async () => new ArrayBuffer(0)) as typeof globalThis.crypto.subtle.sign
  activate.mockClear()
  deactivate.mockClear()
  issue.mockClear()
  mail.mockClear()
  consumed = 0
  product = { purchaseState: 0, consumptionState: 0, obfuscatedExternalAccountId: await obfuscatedAccountIdFor('u1') }
  const subscription = await sub('u1')
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input)
    if (url.includes('oauth2.googleapis.com')) return response({ access_token: 'tok' })
    if (url.includes('/subscriptionsv2/tokens/')) return response(subscription)
    if (url.endsWith(':consume')) {
      consumed += 1
      return response({})
    }
    if (url.includes('/purchases/products/')) return response(product)
    if (url.includes('/documents/playPurchases/')) return response({}, 404)
    if (url.endsWith(':commit')) return response({})
    if (url.includes('/documents/users/') && (init?.method ?? 'GET') === 'GET') {
      return response({ fields: { email: { stringValue: 'titular@example.com' } } })
    }
    return response({})
  }) as typeof globalThis.fetch
})

afterEach(() => {
  globalThis.crypto.subtle.importKey = originalImportKey
  globalThis.crypto.subtle.sign = originalSign
  globalThis.fetch = originalFetch
})

describe('Pack Grupeta con Google Play', () => {
  it('activa el pack del titular con su email y el intervalo del plan', async () => {
    const v = await verifyAndStorePlayPurchase(env, 'u1', 'tok-grupeta')
    expect(v.productId).toBe('pedalmap_grupeta')
    expect(activate).toHaveBeenCalledWith(env, expect.objectContaining({ ownerUid: 'u1', ownerEmail: 'titular@example.com', status: 'active', interval: 'month' }))
  })
})

describe('Tarjeta regalo con Google Play', () => {
  it('emite el código, consume la compra y lo manda por email', async () => {
    const r = await issuePlayGiftCard(env, 'u1', 'u1@example.com', 'tok-gift')
    expect(r.code).toBe('PM-REGALO-1')
    expect(consumed).toBe(1)
    expect(mail).toHaveBeenCalled()
  })

  it('no emite nada si el pago está pendiente', async () => {
    product.purchaseState = 2
    await expect(issuePlayGiftCard(env, 'u1', null, 'tok-gift')).rejects.toMatchObject({ code: 'invalid_token' })
    expect(issue).not.toHaveBeenCalled()
  })

  it('rechaza una compra de otra cuenta', async () => {
    await expect(issuePlayGiftCard(env, 'u2', null, 'tok-gift')).rejects.toMatchObject({ code: 'account_mismatch' })
  })
})
