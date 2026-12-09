import { getFirebaseAuth, isFirebaseConfigured } from '@/lib/firebase'
import { track } from '@/lib/analytics'
import { apiErrorMessage } from '@/i18n/apiError'
import { t } from '@/i18n/i18n'

export type CheckoutInterval = 'month' | 'year'
export type CheckoutProduct = 'solo' | 'grupeta'

function apiBase(): string {
  const url =
    import.meta.env.VITE_PEDALMAP_API_URL ||
    import.meta.env.VITE_ROUTING_PROXY_URL ||
    ''
  return typeof url === 'string' ? url.replace(/\/+$/, '') : ''
}

function isHostedStripeUrl(
  value: unknown,
  host: 'checkout.stripe.com' | 'billing.stripe.com',
): value is string {
  if (typeof value !== 'string') return false
  try {
    const url = new URL(value)
    return url.origin === `https://${host}` && !url.username && !url.password
  } catch {
    return false
  }
}

async function authHeader(): Promise<HeadersInit> {
  const user = getFirebaseAuth().currentUser
  if (!user) throw new Error(t('apiErr.auth_required'))
  const token = await user.getIdToken()
  return {
    Authorization: `Bearer ${token}`,
    'Content-Type': 'application/json',
  }
}

/**
 * Stripe via Cloudflare Worker (free tier) — no Firebase Blaze / Functions.
 */
export class StripeService {
  isConfigured(): boolean {
    return (
      isFirebaseConfigured() &&
      String(import.meta.env.VITE_STRIPE_ENABLED || '').toLowerCase() === 'true' &&
      Boolean(apiBase())
    )
  }

  async startCheckout(
    interval: CheckoutInterval = 'month',
    product: CheckoutProduct = 'solo',
  ): Promise<{ url: string }> {
    if (!this.isConfigured()) {
      throw new Error('Stripe aún no está activado (Worker API + VITE_STRIPE_ENABLED)')
    }
    track('premium_clicked', { source: 'stripe_checkout', interval, product })
    const response = await fetch(`${apiBase()}/stripe/checkout`, {
      method: 'POST',
      headers: await authHeader(),
      body: JSON.stringify({ interval, product }),
    })
    const data = (await response.json()) as { url?: string; error?: string }
    if (!response.ok) {
      throw new Error(apiErrorMessage(data, 'gift.startError'))
    }
    if (!isHostedStripeUrl(data.url, 'checkout.stripe.com')) {
      throw new Error('La URL de Checkout recibida no es válida.')
    }
    return { url: data.url }
  }

  async openCustomerPortal(): Promise<{ url: string }> {
    if (!this.isConfigured()) {
      throw new Error('Stripe aún no está activado (Worker API + VITE_STRIPE_ENABLED)')
    }
    const response = await fetch(`${apiBase()}/stripe/portal`, {
      method: 'POST',
      headers: await authHeader(),
      body: '{}',
    })
    const data = (await response.json()) as { url?: string; error?: string }
    if (!response.ok) {
      throw new Error(apiErrorMessage(data, 'apiErr.portal_unavailable'))
    }
    if (!isHostedStripeUrl(data.url, 'billing.stripe.com')) {
      throw new Error('La URL del portal de facturación recibida no es válida.')
    }
    return { url: data.url }
  }
}

export const stripeService = new StripeService()
