import { afterEach, describe, expect, it, vi } from 'vitest'
import { StripeService } from './StripeService'

vi.mock('@/lib/firebase', () => ({
  getFirebaseAuth: () => ({
    currentUser: { getIdToken: async () => 'unit-test-firebase-token' },
  }),
  isFirebaseConfigured: () => true,
}))

afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

describe('StripeService hosted checkout configuration', () => {
  it('does not require Stripe.js publishable key for Worker-hosted Checkout', () => {
    vi.stubEnv('VITE_STRIPE_ENABLED', 'true')
    vi.stubEnv('VITE_PEDALMAP_API_URL', 'https://pedalmap-api.broken-dietician.workers.dev')
    vi.stubEnv('VITE_ROUTING_PROXY_URL', '')
    vi.stubEnv('VITE_STRIPE_PUBLISHABLE_KEY', '')

    expect(new StripeService().isConfigured()).toBe(true)
  })

  it('keeps hosted Checkout disabled when its explicit feature flag is off', () => {
    vi.stubEnv('VITE_STRIPE_ENABLED', 'false')
    vi.stubEnv('VITE_PEDALMAP_API_URL', 'https://pedalmap-api.broken-dietician.workers.dev')
    vi.stubEnv('VITE_ROUTING_PROXY_URL', '')

    expect(new StripeService().isConfigured()).toBe(false)
  })

  it('accepts official Stripe Checkout URLs and rejects external hosts', async () => {
    vi.stubEnv('VITE_STRIPE_ENABLED', 'true')
    vi.stubEnv('VITE_PEDALMAP_API_URL', 'https://pedalmap-api.broken-dietician.workers.dev')
    vi.stubEnv('VITE_ROUTING_PROXY_URL', '')
    const service = new StripeService()

    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ url: 'https://checkout.stripe.com/cs_test' }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
      ),
    )
    await expect(service.startCheckout()).resolves.toEqual({
      url: 'https://checkout.stripe.com/cs_test',
    })

    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ url: 'https://attacker.example/pay' }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
      ),
    )
    await expect(service.startCheckout()).rejects.toThrow(
      'La URL de Checkout recibida no es válida.',
    )
  })

  it('accepts official billing portal URLs and rejects external hosts', async () => {
    vi.stubEnv('VITE_STRIPE_ENABLED', 'true')
    vi.stubEnv('VITE_PEDALMAP_API_URL', 'https://pedalmap-api.broken-dietician.workers.dev')
    vi.stubEnv('VITE_ROUTING_PROXY_URL', '')
    const service = new StripeService()

    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ url: 'https://billing.stripe.com/p/session_test' }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
      ),
    )
    await expect(service.openCustomerPortal()).resolves.toEqual({
      url: 'https://billing.stripe.com/p/session_test',
    })

    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ url: 'https://attacker.example/billing' }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
      ),
    )
    await expect(service.openCustomerPortal()).rejects.toThrow(
      'La URL del portal de facturación recibida no es válida.',
    )
  })
})
