import { describe, expect, it } from 'vitest'
import { requireStripeReadinessOpsAuth } from './index'
import type { Env } from './types'

describe('Stripe readiness endpoint access', () => {
  const env = { RECONCILE_OPS_TOKEN: 'test-ops-token' } as Env

  it('hides readiness details when the caller omits the operations token', async () => {
    const response = requireStripeReadinessOpsAuth(
      new Request('https://pedalmap-api.test/health/stripe'),
      env,
    )

    expect(response?.status).toBe(404)
    await expect(response?.json()).resolves.toEqual({ error: 'Not found' })
  })

  it('hides readiness details for an incorrect operations token', () => {
    const response = requireStripeReadinessOpsAuth(
      new Request('https://pedalmap-api.test/health/stripe', {
        headers: { 'X-PedalMap-Ops-Token': 'wrong-token' },
      }),
      env,
    )

    expect(response?.status).toBe(404)
  })

  it('allows the existing operations token without returning it', () => {
    const response = requireStripeReadinessOpsAuth(
      new Request('https://pedalmap-api.test/health/stripe', {
        headers: { 'X-PedalMap-Ops-Token': 'test-ops-token' },
      }),
      env,
    )

    expect(response).toBeNull()
  })

  it('fails closed if no operations token is configured', () => {
    const response = requireStripeReadinessOpsAuth(
      new Request('https://pedalmap-api.test/health/stripe', {
        headers: { 'X-PedalMap-Ops-Token': 'test-ops-token' },
      }),
      {} as Env,
    )

    expect(response?.status).toBe(404)
  })
})
