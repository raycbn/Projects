import { getFirebaseAuth } from '@/lib/firebase'
import { APP_LOCALE } from '@/lib/locale'
import { apiErrorMessage } from '@/i18n/apiError'
import { getLocale, t } from '@/i18n/i18n'

/**
 * Tarjeta regalo PedalMap Premium (S09): habla con el Worker (`/gift/*`, S08).
 * Pago único de 39,99 € en Stripe Checkout; el código se ve en `/regalo` y se canjea en `/premium`.
 */

export type GiftConfig = {
  enabled: boolean
  amountCents: number
  currency: string
  durationDays: number
}

export type GiftCodeResult =
  | { status: 'ready'; code: string; durationDays: number }
  | { status: 'pending' }

export class GiftError extends Error {
  constructor(
    message: string,
    readonly code?: string,
  ) {
    super(message)
    this.name = 'GiftError'
  }
}

function apiBase(): string {
  const url = import.meta.env.VITE_PEDALMAP_API_URL || import.meta.env.VITE_ROUTING_PROXY_URL || ''
  return typeof url === 'string' ? url.replace(/\/+$/, '') : ''
}

async function authHeader(): Promise<Record<string, string>> {
  const user = getFirebaseAuth().currentUser
  if (!user || user.isAnonymous) throw new GiftError('Inicia sesión para continuar.', 'auth_required')
  return { Authorization: `Bearer ${await user.getIdToken()}`, 'Content-Type': 'application/json' }
}

function isStripeCheckoutUrl(value: unknown): value is string {
  if (typeof value !== 'string') return false
  try {
    const url = new URL(value)
    return url.origin === 'https://checkout.stripe.com' && !url.username && !url.password
  } catch {
    return false
  }
}

/** Formato visible de un código mientras se escribe: PM-XXXX-XXXX-XXXX. */
export function formatGiftCodeInput(input: string): string {
  let raw = input.toUpperCase().replace(/[^0-9A-Z]/g, '')
  if (raw.startsWith('PM')) raw = raw.slice(2)
  raw = raw.slice(0, 12)
  const groups = raw.match(/.{1,4}/g) ?? []
  return groups.length ? `PM-${groups.join('-')}` : ''
}

export function isCompleteGiftCode(value: string): boolean {
  return /^PM-[0-9A-Z]{4}-[0-9A-Z]{4}-[0-9A-Z]{4}$/.test(value)
}

async function readJson(res: Response): Promise<Record<string, unknown>> {
  return ((await res.json().catch(() => ({}))) ?? {}) as Record<string, unknown>
}

export const giftService = {
  isConfigured(): boolean {
    return Boolean(apiBase())
  },

  async getConfig(): Promise<GiftConfig | null> {
    if (!apiBase()) return null
    try {
      const res = await fetch(`${apiBase()}/gift/config`, { headers: { Accept: 'application/json' } })
      if (!res.ok) return null
      const data = await readJson(res)
      return {
        enabled: data.enabled === true,
        amountCents: typeof data.amountCents === 'number' ? data.amountCents : 3999,
        currency: typeof data.currency === 'string' ? data.currency : 'eur',
        durationDays: typeof data.durationDays === 'number' ? data.durationDays : 365,
      }
    } catch {
      return null
    }
  },

  async startCheckout(): Promise<{ url: string }> {
    const res = await fetch(`${apiBase()}/gift/checkout`, {
      method: 'POST',
      headers: await authHeader(),
      body: JSON.stringify({ locale: getLocale() }),
    })
    const data = await readJson(res)
    if (!res.ok) {
      throw new GiftError(apiErrorMessage(data, 'gift.startError'), String(data.code || ''))
    }
    if (!isStripeCheckoutUrl(data.url)) throw new GiftError(t('apiErr.checkout_unavailable'))
    return { url: data.url }
  },

  async getCode(sessionId: string): Promise<GiftCodeResult> {
    const res = await fetch(`${apiBase()}/gift/code?session_id=${encodeURIComponent(sessionId)}`, {
      headers: await authHeader(),
    })
    const data = await readJson(res)
    if (res.status === 202) return { status: 'pending' }
    if (!res.ok || typeof data.giftCode !== 'string') {
      throw new GiftError(apiErrorMessage(data, 'gift.codeError'), String(data.code || ''))
    }
    return {
      status: 'ready',
      code: data.giftCode,
      durationDays: typeof data.durationDays === 'number' ? data.durationDays : 365,
    }
  },

  async redeem(code: string): Promise<{ premiumUntil: string; alreadyRedeemed: boolean }> {
    const res = await fetch(`${apiBase()}/gift/redeem`, {
      method: 'POST',
      headers: await authHeader(),
      body: JSON.stringify({ code }),
    })
    const data = await readJson(res)
    if (!res.ok || typeof data.premiumUntil !== 'string') {
      throw new GiftError(apiErrorMessage(data, 'giftRedeem.error'), String(data.code || ''))
    }
    return { premiumUntil: data.premiumUntil, alreadyRedeemed: data.alreadyRedeemed === true }
  },
}

export function formatPremiumUntil(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return iso
  return date.toLocaleDateString(APP_LOCALE, { day: 'numeric', month: 'long', year: 'numeric' })
}
