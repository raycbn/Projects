import { Capacitor, registerPlugin } from '@capacitor/core'
import { getFirebaseAuth } from '@/lib/firebase'
import { track } from '@/lib/analytics'

/** Suscripción de Play Console: producto y planes base (ver store/play/FICHA_PLAY_STORE.md). */
export const PLAY_PRODUCT_ID = 'pedalmap_premium'
export const PLAY_BASE_PLANS = { month: 'mensual', year: 'anual' } as const

export type PlayPricingPhase = {
  formattedPrice: string
  priceAmountMicros: number
  currency: string
  billingPeriod: string
  recurrenceMode: number
}

export type PlayOffer = {
  productId: string
  basePlanId: string
  offerId?: string | null
  offerToken: string
  pricingPhases: PlayPricingPhase[]
}

type PlayPurchase = {
  purchaseToken: string
  products: string[]
  purchaseState: number
  acknowledged: boolean
}

interface PlayBillingPlugin {
  getProducts(opts: { productId: string }): Promise<{ offers: PlayOffer[] }>
  purchase(opts: { offerToken: string; obfuscatedAccountId: string }): Promise<PlayPurchase>
  restore(): Promise<{ purchases: PlayPurchase[] }>
}

const PlayBilling = registerPlugin<PlayBillingPlugin>('PlayBilling')

function apiBase(): string {
  const url = import.meta.env.VITE_PEDALMAP_API_URL || import.meta.env.VITE_ROUTING_PROXY_URL || ''
  return typeof url === 'string' ? url.replace(/\/+$/, '') : ''
}

export function isPlayBillingAvailable(): boolean {
  return Capacitor.getPlatform() === 'android'
}

/** Mismo cálculo que el Worker (sha256("pedalmap:" + uid)): liga la compra a la cuenta. */
export async function obfuscatedAccountId(uid: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`pedalmap:${uid}`))
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('')
}

/** Precio recurrente (última fase) y fase gratuita inicial si la hay. */
export function describeOffer(offer: PlayOffer): { price: string; trialPeriod: string | null } {
  const phases = offer.pricingPhases
  const recurring = phases[phases.length - 1]
  const trial = phases.find((p) => p.priceAmountMicros === 0)
  return { price: recurring?.formattedPrice ?? '', trialPeriod: trial?.billingPeriod ?? null }
}

/** Para cada plan base, la oferta con prueba gratis si existe; si no, el plan base. */
export function pickOffers(offers: PlayOffer[]): Partial<Record<'month' | 'year', PlayOffer>> {
  const pick = (basePlanId: string) => {
    const matching = offers.filter((o) => o.basePlanId === basePlanId)
    return matching.find((o) => o.offerId && o.pricingPhases.some((p) => p.priceAmountMicros === 0)) ?? matching.find((o) => !o.offerId) ?? matching[0]
  }
  return { month: pick(PLAY_BASE_PLANS.month), year: pick(PLAY_BASE_PLANS.year) }
}

export async function loadPlayOffers(): Promise<PlayOffer[]> {
  const { offers } = await PlayBilling.getProducts({ productId: PLAY_PRODUCT_ID })
  return offers
}

async function verifyOnServer(purchaseToken: string): Promise<{ plan: 'premium' | 'free'; premiumUntil: string | null }> {
  const base = apiBase()
  const user = getFirebaseAuth().currentUser
  if (!base || !user) throw new Error('Inicia sesión para activar Premium.')
  const res = await fetch(`${base}/play/verify`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${await user.getIdToken()}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ purchaseToken }),
  })
  const data = (await res.json().catch(() => ({}))) as { error?: string; plan?: 'premium' | 'free'; premiumUntil?: string | null }
  if (!res.ok) throw new Error(data.error || 'No se pudo activar la compra.')
  return { plan: data.plan ?? 'free', premiumUntil: data.premiumUntil ?? null }
}

/** Abre el pago de Google Play y activa Premium en el servidor. */
export async function purchasePremium(offer: PlayOffer): Promise<{ plan: 'premium' | 'free' }> {
  const user = getFirebaseAuth().currentUser
  if (!user || user.isAnonymous) throw new Error('Crea una cuenta gratis para suscribirte.')
  track('premium_clicked', { source: 'play_billing', interval: offer.basePlanId })
  const purchase = await PlayBilling.purchase({
    offerToken: offer.offerToken,
    obfuscatedAccountId: await obfuscatedAccountId(user.uid),
  })
  return verifyOnServer(purchase.purchaseToken)
}

/** Reenvía al servidor las suscripciones activas del dispositivo (renovaciones, otro móvil…). */
export async function restorePlayPurchases(): Promise<{ restored: number; premium: boolean }> {
  const { purchases } = await PlayBilling.restore()
  let restored = 0
  let premium = false
  for (const p of purchases) {
    if (!p.products.includes(PLAY_PRODUCT_ID) || p.purchaseState !== 1) continue
    try {
      const r = await verifyOnServer(p.purchaseToken)
      restored += 1
      premium = premium || r.plan === 'premium'
    } catch {
      // Compra de otra cuenta de PedalMap u error puntual: se ignora.
    }
  }
  return { restored, premium }
}

export const PLAY_MANAGE_SUBSCRIPTION_URL =
  `https://play.google.com/store/account/subscriptions?sku=${PLAY_PRODUCT_ID}&package=com.pedalmap.app`
