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
