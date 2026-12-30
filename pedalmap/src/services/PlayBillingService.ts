import { playIntegrityHeaders } from '@/lib/playIntegrity'
import { Capacitor, registerPlugin } from '@capacitor/core'
import { getFirebaseAuth } from '@/lib/firebase'
import { track } from '@/lib/analytics'
import { apiErrorMessage } from '@/i18n/apiError'
import { getLocale, t } from '@/i18n/i18n'

/** Suscripción de Play Console: producto y planes base (ver store/play/FICHA_PLAY_STORE.md). */
export const PLAY_PRODUCT_ID = 'pedalmap_premium'
export const PLAY_GRUPETA_PRODUCT_ID = 'pedalmap_grupeta'
export const PLAY_GIFT_PRODUCT_ID = 'pedalmap_regalo_anual'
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

type ProductType = 'subs' | 'inapp'

interface PlayBillingPlugin {
  getProducts(opts: { productId: string; productType?: ProductType }): Promise<{ offers: PlayOffer[] }>
  purchase(opts: { productId: string; offerToken?: string; obfuscatedAccountId: string }): Promise<PlayPurchase>
  restore(opts?: { productType?: ProductType }): Promise<{ purchases: PlayPurchase[] }>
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

export async function loadPlayOffers(productId: string = PLAY_PRODUCT_ID): Promise<PlayOffer[]> {
  const { offers } = await PlayBilling.getProducts({ productId, productType: 'subs' })
  return offers
}

async function verifyOnServer(purchaseToken: string): Promise<{ plan: 'premium' | 'free'; premiumUntil: string | null }> {
  const base = apiBase()
  const user = getFirebaseAuth().currentUser
  if (!base || !user) throw new Error(t('err.signInForPremium'))
  const res = await fetch(`${base}/play/verify`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${await user.getIdToken()}`,
      'Content-Type': 'application/json',
      ...(await playIntegrityHeaders('play_verify', user.uid)),
    },
    body: JSON.stringify({ purchaseToken }),
  })
  const data = (await res.json().catch(() => ({}))) as { error?: string; plan?: 'premium' | 'free'; premiumUntil?: string | null }
  if (!res.ok) throw new Error(apiErrorMessage(data, 'svcErr.playActivate'))
  return { plan: data.plan ?? 'free', premiumUntil: data.premiumUntil ?? null }
}

/** Abre el pago de Google Play y activa Premium en el servidor. */
export async function purchasePremium(offer: PlayOffer): Promise<{ plan: 'premium' | 'free' }> {
  const user = getFirebaseAuth().currentUser
  if (!user || user.isAnonymous) throw new Error(t('err.accountToSubscribe'))
  track('premium_clicked', {
    source: 'play_billing',
    interval: offer.basePlanId,
    product: offer.productId === PLAY_GRUPETA_PRODUCT_ID ? 'grupeta' : 'solo',
  })
  const purchase = await PlayBilling.purchase({
    productId: offer.productId,
    offerToken: offer.offerToken,
    obfuscatedAccountId: await obfuscatedAccountId(user.uid),
  })
  return verifyOnServer(purchase.purchaseToken)
}

/** Reenvía al servidor las suscripciones activas del dispositivo (renovaciones, otro móvil…). */
export async function restorePlayPurchases(): Promise<{ restored: number; premium: boolean }> {
  const { purchases } = await PlayBilling.restore({ productType: 'subs' })
  let restored = 0
  let premium = false
  for (const p of purchases) {
    const known = p.products.includes(PLAY_PRODUCT_ID) || p.products.includes(PLAY_GRUPETA_PRODUCT_ID)
    if (!known || p.purchaseState !== 1) continue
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

// --- Tarjeta regalo (compra única) ---------------------------------------------

export async function loadGiftOffer(): Promise<PlayOffer | null> {
  const { offers } = await PlayBilling.getProducts({ productId: PLAY_GIFT_PRODUCT_ID, productType: 'inapp' })
  return offers[0] ?? null
}

async function issueGiftOnServer(purchaseToken: string): Promise<string> {
  const base = apiBase()
  const user = getFirebaseAuth().currentUser
  if (!base || !user) throw new Error(t('apiErr.auth_required'))
  const res = await fetch(`${base}/play/gift`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${await user.getIdToken()}`,
      'Content-Type': 'application/json',
      ...(await playIntegrityHeaders('play_gift', user.uid)),
    },
    body: JSON.stringify({ purchaseToken, locale: getLocale() }),
  })
  const data = (await res.json().catch(() => ({}))) as { error?: string; giftCode?: string }
  if (!res.ok || !data.giftCode) throw new Error(apiErrorMessage(data, 'apiErr.gift_unavailable'))
  return data.giftCode
}

/** Compra el regalo con Google Play y devuelve el código para regalar. */
export async function purchaseGiftCard(offer: PlayOffer): Promise<string> {
  const user = getFirebaseAuth().currentUser
  if (!user || user.isAnonymous) throw new Error(t('err.accountToGift'))
  const purchase = await PlayBilling.purchase({
    productId: offer.productId,
    obfuscatedAccountId: await obfuscatedAccountId(user.uid),
  })
  return issueGiftOnServer(purchase.purchaseToken)
}

/** Regalos pagados que no llegaron a canjearse en el servidor (cierre de la app, sin red…). */
export async function recoverPendingGiftCards(): Promise<string[]> {
  const { purchases } = await PlayBilling.restore({ productType: 'inapp' })
  const codes: string[] = []
  for (const p of purchases) {
    if (!p.products.includes(PLAY_GIFT_PRODUCT_ID) || p.purchaseState !== 1) continue
    try {
      codes.push(await issueGiftOnServer(p.purchaseToken))
    } catch {
      /* se reintenta en la próxima apertura */
    }
  }
  return codes
}
