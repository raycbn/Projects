import { describe, expect, it } from 'vitest'
import { hasLiveStripeSecret, stripeKeyMode } from './stripeKey'

describe('stripeKeyMode', () => {
  it('accepts secret and restricted live keys', () => {
    expect(hasLiveStripeSecret({ STRIPE_SECRET_KEY: 'sk_live_abc' })).toBe(true)
    expect(hasLiveStripeSecret({ STRIPE_SECRET_KEY: ' rk_live_abc ' })).toBe(true)
  })
  it('rejects test or missing keys', () => {
    expect(hasLiveStripeSecret({ STRIPE_SECRET_KEY: 'sk_test_abc' })).toBe(false)
    expect(hasLiveStripeSecret({ STRIPE_SECRET_KEY: 'rk_test_abc' })).toBe(false)
    expect(hasLiveStripeSecret({ STRIPE_SECRET_KEY: undefined })).toBe(false)
    expect(stripeKeyMode({ STRIPE_SECRET_KEY: 'rk_test_x' })).toBe('test')
    expect(stripeKeyMode({ STRIPE_SECRET_KEY: 'whsec_x' })).toBe('unknown')
  })
})

describe('billingHealth', () => {
  it('is ok only with a live key and a webhook secret', async () => {
    const { billingHealth } = await import('./stripeKey')
    expect(billingHealth({ STRIPE_SECRET_KEY: 'sk_live_x', STRIPE_WEBHOOK_SECRET: 'whsec_x' })).toEqual({ ok: true })
    expect(billingHealth({ STRIPE_SECRET_KEY: 'sk_test_x', STRIPE_WEBHOOK_SECRET: 'whsec_x' })).toEqual({ ok: false })
    expect(billingHealth({ STRIPE_SECRET_KEY: 'rk_live_x', STRIPE_WEBHOOK_SECRET: '' })).toEqual({ ok: false })
    expect(billingHealth({ STRIPE_SECRET_KEY: undefined, STRIPE_WEBHOOK_SECRET: undefined })).toEqual({ ok: false })
  })
})
