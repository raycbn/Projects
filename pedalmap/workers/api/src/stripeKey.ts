import type { Env } from './types'

/**
 * Live Stripe credentials: secret (sk_live_) or restricted (rk_live_) keys.
 * Restricted keys are what Stripe recommends for servers, so both must work.
 */
export function stripeKeyMode(env: Pick<Env, 'STRIPE_SECRET_KEY'>): 'live' | 'test' | 'unknown' {
  const key = env.STRIPE_SECRET_KEY?.trim() ?? ''
  if (/^(sk|rk)_live_/.test(key)) return 'live'
  if (/^(sk|rk)_test_/.test(key)) return 'test'
  return 'unknown'
}

export function hasLiveStripeSecret(env: Pick<Env, 'STRIPE_SECRET_KEY'>): boolean {
  return stripeKeyMode(env) === 'live'
}

/**
 * Public billing health: only whether web payments can work (live key and
 * webhook secret present). Never exposes which key, prices or ids.
 */
export function billingHealth(
  env: Pick<Env, 'STRIPE_SECRET_KEY' | 'STRIPE_WEBHOOK_SECRET'>,
): { ok: boolean } {
  return { ok: hasLiveStripeSecret(env) && Boolean(env.STRIPE_WEBHOOK_SECRET?.trim()) }
}
