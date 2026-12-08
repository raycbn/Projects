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
