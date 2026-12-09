import type { Env } from './types'

async function post(env: Env, params: Record<string, string>, idempotencyKey?: string): Promise<Response> {
  return fetch('https://api.stripe.com/v1/checkout/sessions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.STRIPE_SECRET_KEY}`,
      'Content-Type': 'application/x-www-form-urlencoded',
      ...(idempotencyKey ? { 'Idempotency-Key': idempotencyKey } : {}),
    },
    body: new URLSearchParams(params),
  })
}

/**
 * Crea la sesión de Checkout con precio en la moneda local del comprador
 * (adaptive_pricing). Si la cuenta de Stripe rechazara ese parámetro, repite sin él:
 * el pago nunca se rompe por la moneda local.
 */
export async function createCheckoutSessionWithLocalCurrency(
  env: Env,
  params: Record<string, string>,
  idempotencyKey?: string,
): Promise<Response> {
  const res = await post(env, params, idempotencyKey && `${idempotencyKey}-lc`)
  if (res.ok || res.status !== 400 || !('adaptive_pricing[enabled]' in params)) return res
  const err = (await res.clone().json().catch(() => ({}))) as { error?: { param?: string } }
  if (!String(err.error?.param ?? '').startsWith('adaptive_pricing')) return res
  console.warn('[stripe] adaptive_pricing rejected; retrying without local currency')
  const rest = { ...params }
  delete rest['adaptive_pricing[enabled]']
  return post(env, rest, idempotencyKey && `${idempotencyKey}-eur`)
}
