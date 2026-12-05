import { describe, expect, it, vi, beforeEach } from 'vitest'
import { handleClaimGpx, resolveEffectivePlan } from './entitlements'
import * as firestore from './firestore'
import * as stripe from './stripe'
import * as premiumAllowlist from './premiumAllowlist'
import * as grupetaPack from './grupetaPack'
import type { Env } from './types'

const mockEnv = (): Env => ({
  ORS_API_KEY: '',
  STRIPE_SECRET_KEY: 'sk_test',
  STRIPE_WEBHOOK_SECRET: '',
  FIREBASE_SERVICE_ACCOUNT: JSON.stringify({
    client_email: 'sa@test',
    private_key: '-----BEGIN PRIVATE KEY-----\ntest\n-----END PRIVATE KEY-----',
    project_id: 'test',
    token_uri: 'https://oauth2.googleapis.com/token',
  }),
  FIREBASE_PROJECT_ID: 'test',
  STRIPE_PRICE_MONTHLY: 'price_month',
  STRIPE_PRICE_YEARLY: 'price_year',
  STRIPE_PRICE_GRUPETA_MONTHLY: 'price_g_month',
  STRIPE_PRICE_GRUPETA_YEARLY: 'price_g_year',
  APP_URL: 'https://pedalmap.es',
  ALLOWED_ORIGINS: '',
  PREMIUM_ALLOWLIST: '',
  RECONCILE_OPS_TOKEN: 'secret-token',
})

describe('resolveEffectivePlan fallback', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
    vi.clearAllMocks()
    vi.resetAllMocks()
    vi.spyOn(firestore, 'writeUserPlan').mockResolvedValue(undefined)
    vi.spyOn(firestore, 'upsertSubscriptionAndPlan').mockResolvedValue(undefined)
    vi.spyOn(firestore, 'readUserEntitlements').mockResolvedValue(null)
  })

  it('firestore activo -> premium', async () => {
    vi.spyOn(firestore, 'readSubscriptionRecord').mockResolvedValue({ status: 'active', soloStatus: 'active', soloSubscriptionId: 'sub_123' })
    vi.spyOn(firestore, 'readSubscriptionCustomerId').mockResolvedValue(undefined)
    vi.spyOn(stripe, 'findCustomerByFirebaseUid').mockResolvedValue(undefined)
    vi.spyOn(stripe, 'listCustomerSubscriptions').mockResolvedValue([])
    vi.spyOn(premiumAllowlist, 'isAllowlistedPremiumEmail').mockReturnValue(false)
    vi.spyOn(grupetaPack, 'grantPremiumFromGrupetaSeat').mockResolvedValue(false)
    vi.spyOn(firestore, 'readSeatIndex').mockResolvedValue(null)

    const result = await resolveEffectivePlan(mockEnv(), { uid: 'uid_123', emailVerified: true, isAnonymous: false })
    expect(result.plan).toBe('premium')
  })

  it('reconciles cached Premium to Free when Stripe confirms the stored subscription is canceled', async () => {
    vi.spyOn(firestore, 'readSubscriptionRecord').mockResolvedValue({
      status: 'active',
      plan: 'premium',
      product: 'solo',
      stripeSubscriptionId: 'sub_stale_123',
      stripeCustomerId: 'cus_123',
      soloSubscriptionId: 'sub_stale_123',
      soloStatus: 'active',
    })
    vi.spyOn(firestore, 'readSubscriptionCustomerId').mockResolvedValue('cus_123')
    vi.spyOn(stripe, 'listCustomerSubscriptions').mockResolvedValue([
      { status: 'canceled', product: 'solo', id: 'sub_stale_123', hasTrialed: false },
    ])
    vi.spyOn(premiumAllowlist, 'isAllowlistedPremiumEmail').mockReturnValue(false)
    vi.spyOn(grupetaPack, 'grantPremiumFromGrupetaSeat').mockResolvedValue(false)
    vi.spyOn(firestore, 'readSeatIndex').mockResolvedValue(null)

    const result = await resolveEffectivePlan(mockEnv(), {
      uid: 'uid_stale_premium',
      email: 'free-user@example.test',
      emailVerified: true,
      isAnonymous: false,
    })

    expect(result).toMatchObject({ plan: 'free', allowlisted: false, grupetaSeat: false })
    expect(firestore.upsertSubscriptionAndPlan).toHaveBeenCalledWith(
      expect.any(Object),
      expect.objectContaining({
        uid: 'uid_stale_premium',
        plan: 'free',
        status: 'canceled',
        stripeCustomerId: 'cus_123',
        stripeSubscriptionId: 'sub_stale_123',
        soloStatus: 'canceled',
      }),
    )
    expect(firestore.writeUserPlan).toHaveBeenCalledWith(expect.any(Object), 'uid_stale_premium', 'free')
  })
  it('reconciles stale cached Premium to Free when Stripe definitively reports a missing customer', async () => {
    vi.spyOn(firestore, 'readSubscriptionRecord').mockResolvedValue({
      status: 'active',
      plan: 'premium',
      product: 'solo',
      stripeSubscriptionId: 'sub_stale_missing_customer',
      stripeCustomerId: 'cus_missing_in_live_mode',
      soloSubscriptionId: 'sub_stale_missing_customer',
      soloStatus: 'active',
    })
    vi.spyOn(firestore, 'readSubscriptionCustomerId').mockResolvedValue('cus_missing_in_live_mode')
    vi.spyOn(stripe, 'listCustomerSubscriptions').mockRejectedValue(
      new Error('Stripe subscription lookup failed: 400:resource_missing'),
    )
    vi.spyOn(premiumAllowlist, 'isAllowlistedPremiumEmail').mockReturnValue(false)
    vi.spyOn(grupetaPack, 'grantPremiumFromGrupetaSeat').mockResolvedValue(false)
    vi.spyOn(firestore, 'readSeatIndex').mockResolvedValue(null)

    const result = await resolveEffectivePlan(mockEnv(), {
      uid: 'uid_missing_stripe_customer',
      email: 'free-user@example.test',
      emailVerified: true,
      isAnonymous: false,
    })

    expect(result).toMatchObject({
      plan: 'free',
      allowlisted: false,
      grupetaSeat: false,
      stripeLookupSucceeded: false,
      stripeLookupError: 'http_400_resource_missing',
      cachedStatus: 'active',
      cachedPlan: 'premium',
    })
    expect(firestore.upsertSubscriptionAndPlan).toHaveBeenCalledWith(
      expect.any(Object),
      expect.objectContaining({
        uid: 'uid_missing_stripe_customer',
        plan: 'free',
        status: 'canceled',
        stripeCustomerId: 'cus_missing_in_live_mode',
        clearStripeCustomerId: true,
        soloStatus: 'canceled',
      }),
    )
    expect(firestore.writeUserPlan).toHaveBeenCalledWith(expect.any(Object), 'uid_missing_stripe_customer', 'free')
  })
  it('firestore vacio + stripe activo via fallback -> premium', async () => {
    vi.spyOn(firestore, 'readSubscriptionRecord').mockResolvedValue(null)
    vi.spyOn(firestore, 'readSubscriptionCustomerId').mockResolvedValue(undefined)
    vi.spyOn(stripe, 'findCustomerByFirebaseUid').mockResolvedValue('cus_123')
    vi.spyOn(stripe, 'listCustomerSubscriptions').mockResolvedValue([{ status: 'active', product: 'solo', id: 'sub_123', hasTrialed: false }])
    vi.spyOn(premiumAllowlist, 'isAllowlistedPremiumEmail').mockReturnValue(false)
    vi.spyOn(grupetaPack, 'grantPremiumFromGrupetaSeat').mockResolvedValue(false)
    vi.spyOn(firestore, 'readSeatIndex').mockResolvedValue(null)

    const result = await resolveEffectivePlan(mockEnv(), { uid: 'uid_123', emailVerified: true, isAnonymous: false })
    expect(result.plan).toBe('premium')
  })

  it('firestore vacio + stripe customer no recuperable -> free', async () => {
    vi.spyOn(firestore, 'readSubscriptionRecord').mockResolvedValue(null)
    vi.spyOn(firestore, 'readSubscriptionCustomerId').mockResolvedValue(undefined)
    vi.spyOn(stripe, 'findCustomerByFirebaseUid').mockResolvedValue(undefined)
    vi.spyOn(stripe, 'listCustomerSubscriptions').mockResolvedValue([])
    vi.spyOn(premiumAllowlist, 'isAllowlistedPremiumEmail').mockReturnValue(false)
    vi.spyOn(grupetaPack, 'grantPremiumFromGrupetaSeat').mockResolvedValue(false)
    vi.spyOn(firestore, 'readSeatIndex').mockResolvedValue(null)

    const result = await resolveEffectivePlan(mockEnv(), { uid: 'uid_123', emailVerified: true, isAnonymous: false })
    expect(result.plan).toBe('free')
  })

  it('does not log the uid when a Grupeta seat awaits email verification', async () => {
    vi.spyOn(firestore, 'readSubscriptionRecord').mockResolvedValue(null)
    vi.spyOn(firestore, 'readSubscriptionCustomerId').mockResolvedValue(undefined)
    vi.spyOn(stripe, 'findCustomerByFirebaseUid').mockResolvedValue(undefined)
    vi.spyOn(stripe, 'listCustomerSubscriptions').mockResolvedValue([])
    vi.spyOn(premiumAllowlist, 'isAllowlistedPremiumEmail').mockReturnValue(false)
    vi.spyOn(grupetaPack, 'grantPremiumFromGrupetaSeat').mockResolvedValue(false)
    vi.spyOn(firestore, 'readSeatIndex').mockResolvedValue({ status: 'active' } as any)
    const consoleInfo = vi.spyOn(console, 'info').mockImplementation(() => {})
    const privateUid = 'private-user-id-fixture'

    await resolveEffectivePlan(mockEnv(), {
      uid: privateUid,
      email: 'private-recipient@example.test',
      emailVerified: false,
      isAnonymous: false,
    })

    expect(consoleInfo).toHaveBeenCalledWith('[plan] seat pending email verification')
    expect(JSON.stringify(consoleInfo.mock.calls)).not.toContain(privateUid)
    expect(JSON.stringify(consoleInfo.mock.calls)).not.toContain('private-recipient@example.test')
  })

  it('stripe cancelado -> free', async () => {
    vi.spyOn(firestore, 'readSubscriptionRecord').mockResolvedValue(null)
    vi.spyOn(firestore, 'readSubscriptionCustomerId').mockResolvedValue(undefined)
    vi.spyOn(stripe, 'findCustomerByFirebaseUid').mockResolvedValue('cus_123')
    vi.spyOn(stripe, 'listCustomerSubscriptions').mockResolvedValue([{ status: 'canceled', product: 'solo', id: 'sub_123', hasTrialed: false }])
    vi.spyOn(premiumAllowlist, 'isAllowlistedPremiumEmail').mockReturnValue(false)
    vi.spyOn(grupetaPack, 'grantPremiumFromGrupetaSeat').mockResolvedValue(false)
    vi.spyOn(firestore, 'readSeatIndex').mockResolvedValue(null)

    const result = await resolveEffectivePlan(mockEnv(), { uid: 'uid_123', emailVerified: true, isAnonymous: false })
    expect(result.plan).toBe('free')
  })
})

describe('server-side guest GPX quota', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
    vi.clearAllMocks()
    vi.resetAllMocks()
  })

  it('allows anonymous visitors to claim the server-side Free GPX credit', async () => {
    const claimSpy = vi.spyOn(firestore, 'claimFreeGpxExport').mockResolvedValue({
      allowed: true,
      plan: 'free',
      remaining: 0,
    })

    const response = await handleClaimGpx(mockEnv(), {
      uid: 'anonymous-uid',
      email: undefined,
      emailVerified: false,
      isAnonymous: true,
    })

    expect(response.status).toBe(200)
    await expect(response.json()).resolves.toMatchObject({ ok: true, allowed: true, plan: 'free' })
    expect(claimSpy).toHaveBeenCalledWith(expect.any(Object), 'anonymous-uid')
  })

  it('returns the Free GPX weekly limit for an anonymous visitor who has used it', async () => {
    vi.spyOn(firestore, 'claimFreeGpxExport').mockResolvedValue({
      allowed: false,
      plan: 'free',
      remaining: 0,
      reason: 'gpx_week_limit',
    })

    const response = await handleClaimGpx(mockEnv(), {
      uid: 'anonymous-uid',
      email: undefined,
      emailVerified: false,
      isAnonymous: true,
    })

    expect(response.status).toBe(403)
    await expect(response.json()).resolves.toMatchObject({ allowed: false, code: 'gpx_week_limit' })
  })
})
