import { describe, expect, it } from 'vitest'
import { evaluatePlan, type EvaluatePlanInput } from './entitlementRules'

const baseInput: EvaluatePlanInput = {
  allowlisted: false,
  sub: null,
  customerId: undefined,
  stripeSubs: [],
  stripeLookupSucceeded: false,
  email: null,
  emailVerified: false,
  hasGrupetaSeat: false,
  annualTrialUsed: false,
}

describe('evaluatePlan', () => {
  it('firestore activo → premium', () => {
    const result = evaluatePlan({
      ...baseInput,
      sub: {
        status: 'active',
        soloStatus: 'active',
        soloSubscriptionId: 'sub_solo_123',
        plan: 'premium',
      },
    })
    expect(result.plan).toBe('premium')
    expect(result.shouldUpsert).toBe(false)
    expect(result.shouldWritePlan).toBe(false)
    expect(result.product).toBe('solo')
  })

  it('preserves cached Premium when Stripe lookup did not succeed', () => {
    const result = evaluatePlan({
      ...baseInput,
      sub: {
        plan: 'premium',
        status: 'active',
        product: 'solo',
        soloSubscriptionId: 'sub_existing',
        soloStatus: 'active',
      },
      customerId: 'cus_123',
      stripeLookupSucceeded: false,
      stripeSubs: [],
    })

    expect(result.plan).toBe('premium')
    expect(result.shouldUpsert).toBe(false)
    expect(result.shouldWritePlan).toBe(false)
  })

  it('Stripe canceled overrides stale Firestore Premium after a successful lookup', () => {
    const result = evaluatePlan({
      ...baseInput,
      sub: {
        plan: 'premium',
        status: 'active',
        product: 'solo',
        soloSubscriptionId: 'sub_stale_active',
        soloStatus: 'active',
        annualTrialUsed: true,
      },
      customerId: 'cus_123',
      stripeLookupSucceeded: true,
      stripeSubs: [
        { status: 'canceled', product: 'solo', id: 'sub_stale_active', hasTrialed: true },
      ],
      annualTrialUsed: true,
    })

    expect(result.plan).toBe('free')
    expect(result.status).toBe('canceled')
    expect(result.shouldUpsert).toBe(true)
    expect(result.shouldWritePlan).toBe(true)
    expect(result.soloSubscriptionId).toBe('sub_stale_active')
    expect(result.soloStatus).toBe('canceled')
    expect(result.annualTrialUsed).toBe(true)
  })

  it('keeps the current Premium state without repeated writes when Stripe agrees', () => {
    const result = evaluatePlan({
      ...baseInput,
      sub: {
        plan: 'premium',
        status: 'active',
        product: 'solo',
        soloSubscriptionId: 'sub_active',
        soloStatus: 'active',
        annualTrialUsed: false,
      },
      customerId: 'cus_123',
      stripeLookupSucceeded: true,
      stripeSubs: [
        { status: 'active', product: 'solo', id: 'sub_active', hasTrialed: false },
      ],
    })

    expect(result.plan).toBe('premium')
    expect(result.shouldUpsert).toBe(false)
    expect(result.shouldWritePlan).toBe(false)
  })

  it('Stripe active overrides stale Firestore cancellation after a successful lookup', () => {
    const result = evaluatePlan({
      ...baseInput,
      sub: {
        plan: 'free',
        status: 'canceled',
        product: 'solo',
        soloSubscriptionId: 'sub_old',
        soloStatus: 'canceled',
      },
      customerId: 'cus_123',
      stripeLookupSucceeded: true,
      stripeSubs: [
        { status: 'active', product: 'solo', id: 'sub_current', hasTrialed: false },
      ],
    })

    expect(result.plan).toBe('premium')
    expect(result.stripeSubscriptionId).toBe('sub_current')
    expect(result.soloStatus).toBe('active')
    expect(result.shouldUpsert).toBe(true)
    expect(result.shouldWritePlan).toBe(true)
  })

  it('firestore vacío + stripe activo → premium + shouldUpsert', () => {
    const result = evaluatePlan({
      ...baseInput,
      customerId: 'cus_123',
      stripeSubs: [
        { status: 'active', product: 'solo', id: 'sub_123', hasTrialed: false },
      ],
    })
    expect(result.plan).toBe('premium')
    expect(result.shouldUpsert).toBe(true)
    expect(result.shouldWritePlan).toBe(true)
    expect(result.product).toBe('solo')
    expect(result.stripeSubscriptionId).toBe('sub_123')
  })

  it('firestore + stripe sin suscripción de pago → free', () => {
    const result = evaluatePlan({
      ...baseInput,
      sub: { status: 'canceled' },
      customerId: 'cus_123',
      stripeSubs: [
        { status: 'canceled', product: 'solo', id: 'sub_123', hasTrialed: false },
      ],
    })
    expect(result.plan).toBe('free')
    expect(result.shouldUpsert).toBe(false)
    expect(result.shouldWritePlan).toBe(true)
  })

  it('usuario free sin customer → free', () => {
    const result = evaluatePlan({
      ...baseInput,
      sub: null,
      customerId: undefined,
      stripeSubs: [],
    })
    expect(result.plan).toBe('free')
    expect(result.shouldUpsert).toBe(false)
    expect(result.shouldWritePlan).toBe(true)
  })
})

describe('evaluatePlan · tarjeta regalo (S08)', () => {
  const now = Date.parse('2027-01-10T00:00:00Z')
  const base = { allowlisted: false, stripeSubs: [], emailVerified: true, hasGrupetaSeat: false, nowMs: now }

  it('un regalo vigente da Premium sin suscripción', () => {
    const out = evaluatePlan({ ...base, sub: { giftPremiumUntil: '2027-12-24T00:00:00Z' } })
    expect(out.plan).toBe('premium')
    expect(out.giftPremium).toBe(true)
    expect(out.shouldWritePlan).toBe(true)
  })

  it('un regalo caducado vuelve a Free', () => {
    const out = evaluatePlan({ ...base, sub: { plan: 'premium', giftPremiumUntil: '2027-01-01T00:00:00Z' } })
    expect(out.plan).toBe('free')
    expect(out.giftPremium).toBeUndefined()
  })

  it('el regalo mantiene Premium aunque Stripe diga que la suscripción se canceló', () => {
    const out = evaluatePlan({
      ...base,
      customerId: 'cus_1',
      stripeLookupSucceeded: true,
      stripeSubs: [{ id: 'sub_1', status: 'canceled', product: 'solo', hasTrialed: false }],
      sub: { plan: 'premium', soloSubscriptionId: 'sub_1', soloStatus: 'active', giftPremiumUntil: '2027-06-01T00:00:00Z' },
    })
    expect(out.plan).toBe('premium')
    expect(out.status).toBe('canceled')
    expect(out.giftPremium).toBe(true)
  })

  it('con suscripción de pago no marca el Premium como regalo', () => {
    const out = evaluatePlan({
      ...base,
      customerId: 'cus_1',
      stripeLookupSucceeded: true,
      stripeSubs: [{ id: 'sub_1', status: 'active', product: 'solo', hasTrialed: false }],
      sub: { giftPremiumUntil: '2027-06-01T00:00:00Z' },
    })
    expect(out.plan).toBe('premium')
    expect(out.giftPremium).toBeUndefined()
  })
})
