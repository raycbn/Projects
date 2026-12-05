import { afterEach, describe, expect, it, vi } from 'vitest'
import { handleStripeReadiness } from './stripe'
import type { Env } from './types'

const originalFetch = globalThis.fetch

const liveEnv = {
  STRIPE_SECRET_KEY: 'sk_live_readiness_test_secret',
  STRIPE_WEBHOOK_SECRET: 'whsec_readiness_test_secret',
  STRIPE_PRICE_MONTHLY: 'price_solo_month',
  STRIPE_PRICE_YEARLY: 'price_solo_year',
  STRIPE_PRICE_GRUPETA_MONTHLY: 'price_group_month',
  STRIPE_PRICE_GRUPETA_YEARLY: 'price_group_year',
} as Env

const expectedPriceDetails: Record<
  string,
  { currency: string; unit_amount: number; recurring: { interval: string; interval_count: number } }
> = {
  price_solo_month: { currency: 'eur', unit_amount: 499, recurring: { interval: 'month', interval_count: 1 } },
  price_solo_year: { currency: 'eur', unit_amount: 3999, recurring: { interval: 'year', interval_count: 1 } },
  price_group_month: { currency: 'eur', unit_amount: 1499, recurring: { interval: 'month', interval_count: 1 } },
  price_group_year: { currency: 'eur', unit_amount: 11999, recurring: { interval: 'year', interval_count: 1 } },
}

afterEach(() => {
  globalThis.fetch = originalFetch
  vi.restoreAllMocks()
})

describe('read-only Stripe readiness', () => {
  it('validates every configured product price is active and in live mode', async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input)
      if (url.includes('/webhook_endpoints?')) {
        return new Response(JSON.stringify({
          data: [{
            id: 'we_live_billing',
            url: 'https://pedalmap-api.broken-dietician.workers.dev/stripe/webhook',
            status: 'enabled',
            livemode: true,
            enabled_events: [
              'checkout.session.completed',
              'customer.subscription.created',
              'customer.subscription.updated',
              'customer.subscription.deleted',
              'invoice.paid',
              'invoice.payment_succeeded',
              'invoice.payment_failed',
            ],
          }],
          has_more: false,
        }), { status: 200, headers: { 'Content-Type': 'application/json' } })
      }
      const id = url.split('/').pop() || ''
      return new Response(JSON.stringify({ id, active: true, livemode: true, ...expectedPriceDetails[id] }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })
    })
    globalThis.fetch = fetchMock as typeof globalThis.fetch

    const response = await handleStripeReadiness(liveEnv)

    expect(response.status).toBe(200)
    await expect(response.json()).resolves.toMatchObject({
      ok: true,
      mode: 'live',
      secretConfigured: true,
      webhookSecretConfigured: true,
      webhook: { valid: true, endpointConfigured: true, missingEvents: [] },
      prices: [
        { name: 'soloMonthly', valid: true },
        { name: 'soloYearly', valid: true },
        { name: 'grupetaMonthly', valid: true },
        { name: 'grupetaYearly', valid: true },
      ],
    })
    expect(fetchMock).toHaveBeenCalledTimes(5)
  })

  it('fails readiness when the V1 endpoint is missing a required billing event', async () => {
    globalThis.fetch = (async (input: RequestInfo | URL) => {
      const url = String(input)
      if (url.includes('/webhook_endpoints?')) {
        return new Response(JSON.stringify({
          data: [{
            id: 'we_live_incomplete',
            url: 'https://pedalmap-api.broken-dietician.workers.dev/stripe/webhook',
            status: 'enabled',
            livemode: true,
            enabled_events: [
              'checkout.session.completed',
              'customer.subscription.created',
              'customer.subscription.updated',
              'customer.subscription.deleted',
              'invoice.paid',
              'invoice.payment_succeeded',
            ],
          }],
          has_more: false,
        }), { status: 200, headers: { 'Content-Type': 'application/json' } })
      }
      const id = url.split('/').pop() || ''
      return new Response(JSON.stringify({ id, active: true, livemode: true, ...expectedPriceDetails[id] }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })
    }) as typeof globalThis.fetch

    const response = await handleStripeReadiness(liveEnv)
    const body = await response.json() as {
      ok: boolean
      webhook: { valid: boolean; endpointConfigured: boolean; missingEvents: string[] }
    }

    expect(response.status).toBe(503)
    expect(body.ok).toBe(false)
    expect(body.webhook).toMatchObject({ valid: false, endpointConfigured: true })
    expect(body.webhook.missingEvents).toContain('invoice.payment_failed')
  })

  it('fails readiness when no enabled Live V1 billing endpoint exists', async () => {
    globalThis.fetch = (async (input: RequestInfo | URL) => {
      const url = String(input)
      if (url.includes('/webhook_endpoints?')) {
        return new Response(JSON.stringify({ data: [], has_more: false }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        })
      }
      const id = url.split('/').pop() || ''
      return new Response(JSON.stringify({ id, active: true, livemode: true, ...expectedPriceDetails[id] }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })
    }) as typeof globalThis.fetch

    const response = await handleStripeReadiness(liveEnv)
    const body = await response.json() as {
      ok: boolean
      webhook: { valid: boolean; endpointConfigured: boolean; missingEvents: string[] }
    }

    expect(response.status).toBe(503)
    expect(body.ok).toBe(false)
    expect(body.webhook.endpointConfigured).toBe(false)
    expect(body.webhook.missingEvents).toContain('checkout.session.completed')
  })

  it('fails readiness when the webhook signing secret is missing', async () => {
    const fetchMock = vi.fn()
    globalThis.fetch = fetchMock as typeof globalThis.fetch

    const response = await handleStripeReadiness({ ...liveEnv, STRIPE_WEBHOOK_SECRET: '' } as Env)

    expect(response.status).toBe(503)
    await expect(response.json()).resolves.toMatchObject({
      ok: false,
      mode: 'live',
      secretConfigured: true,
      webhookSecretConfigured: false,
    })
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('fails closed for a test-mode Stripe key without making API calls', async () => {
    const fetchMock = vi.fn()
    globalThis.fetch = fetchMock as typeof globalThis.fetch

    const response = await handleStripeReadiness({
      ...liveEnv,
      STRIPE_SECRET_KEY: 'sk_test_readiness_test_secret',
    } as Env)

    expect(response.status).toBe(503)
    await expect(response.json()).resolves.toMatchObject({
      ok: false,
      mode: 'test',
      secretConfigured: true,
    })
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('fails when Stripe accepts the request but a configured price is inactive or not live', async () => {
    globalThis.fetch = (async (input: RequestInfo | URL) => {
      const id = String(input).split('/').pop() || ''
      return new Response(
        JSON.stringify({ id, active: id !== 'price_group_year', livemode: true, ...expectedPriceDetails[id] }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      )
    }) as typeof globalThis.fetch

    const response = await handleStripeReadiness(liveEnv)

    expect(response.status).toBe(503)
    await expect(response.json()).resolves.toMatchObject({
      ok: false,
      mode: 'live',
      prices: expect.arrayContaining([{ name: 'grupetaYearly', valid: false }]),
    })
  })

  it.each([
    { scenario: 'amount', override: { unit_amount: 100 } },
    { scenario: 'currency', override: { currency: 'usd' } },
    { scenario: 'recurring interval', override: { recurring: { interval: 'year', interval_count: 1 } } },
    { scenario: 'recurring interval count', override: { recurring: { interval: 'month', interval_count: 3 } } },
  ])('fails closed when a configured Live price has an incorrect $scenario', async ({ override }) => {
    globalThis.fetch = (async (input: RequestInfo | URL) => {
      const id = String(input).split('/').pop() || ''
      const details = expectedPriceDetails[id]
      return new Response(
        JSON.stringify({
          id,
          active: true,
          livemode: true,
          ...details,
          ...(id === 'price_solo_month' ? override : {}),
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      )
    }) as typeof globalThis.fetch

    const response = await handleStripeReadiness(liveEnv)
    expect(response.status).toBe(503)
    const body = (await response.json()) as { prices: Array<{ name: string; valid: boolean }> }
    expect(body.prices).toEqual(expect.arrayContaining([{ name: 'soloMonthly', valid: false }]))
  })
})
