import { normalizeEmailLocale, type EmailLocale } from './emailLocale'
import type { Env } from './types'
import { hasLiveStripeSecret } from './stripeKey'
import { json, resolveAppUrl } from './types'
import { verifyFirebaseIdToken, type FirebaseIdentity } from './firebaseAuth'
import {
  adminGetDocument,
  fieldString,
  getAccessToken,
  parseServiceAccount,
  writeUserPlan,
} from './firestore'
import { recordBusinessEvent } from './businessEvents'
import { sendMail, type MailMessage } from './mail'

/**
 * Tarjeta regalo de PedalMap Premium (S08, backend).
 *
 * - Compra: Stripe Checkout de pago único (39,99 €) con `price_data`; no crea
 *   precios en Stripe ni toca los publicados.
 * - Emisión: el webhook (o la consulta del comprador si el webhook llega tarde)
 *   crea un código aleatorio `PM-XXXX-XXXX-XXXX` una sola vez por sesión de Checkout.
 * - Canje: suma 365 días a `subscriptions/{uid}.giftPremiumUntil` (desde hoy o desde
 *   la fecha fin actual si aún no ha vencido) y marca el código como usado, en una
 *   única escritura atómica de Firestore.
 * - Todo va detrás de `GIFT_CARDS_ENABLED=true` (encendido en S09 junto a la página `/regalo`).
 * - Email (S09): al emitir el código se envía al comprador con Resend si hay
 *   `RESEND_API_KEY`; sin clave no pasa nada y el código se ve igualmente en `/regalo`.
 * - `giftCards` y `giftCheckoutSessions` solo los usa el Worker (reglas cerradas).
 */

export const GIFT_PRICE_CENTS = 3999
export const GIFT_CURRENCY = 'eur'
export const GIFT_DURATION_DAYS = 365
export const GIFT_KIND = 'gift_card'
const DAY_MS = 24 * 60 * 60 * 1000

/** Crockford base32 without I, L, O, U: easy to read aloud and to type. */
const CODE_ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ'
const CODE_RE = /^PM-[0-9A-HJKMNP-TV-Z]{4}-[0-9A-HJKMNP-TV-Z]{4}-[0-9A-HJKMNP-TV-Z]{4}$/

export function isGiftCardsEnabled(env: Pick<Env, 'GIFT_CARDS_ENABLED'>): boolean {
  return env.GIFT_CARDS_ENABLED?.trim().toLowerCase() === 'true'
}

/** 60 random bits formatted as PM-XXXX-XXXX-XXXX. */
export function generateGiftCode(random: (bytes: Uint8Array) => Uint8Array = (b) => crypto.getRandomValues(b)): string {
  const bytes = random(new Uint8Array(12))
  const chars = [...bytes].map((b) => CODE_ALPHABET[b & 31])
  return `PM-${chars.slice(0, 4).join('')}-${chars.slice(4, 8).join('')}-${chars.slice(8, 12).join('')}`
}

/** Accepts lowercase, spaces, missing dashes and the usual O/0, I/L/1 confusions. */
export function normalizeGiftCode(input: unknown): string | null {
  if (typeof input !== 'string') return null
  let raw = input.toUpperCase().replace(/[\s-]/g, '')
  if (raw.startsWith('PM')) raw = raw.slice(2)
  raw = raw.replace(/O/g, '0').replace(/[IL]/g, '1')
  if (raw.length !== 12) return null
  const code = `PM-${raw.slice(0, 4)}-${raw.slice(4, 8)}-${raw.slice(8, 12)}`
  return CODE_RE.test(code) ? code : null
}

export function isGiftPremiumActive(until: string | null | undefined, nowMs = Date.now()): boolean {
  if (!until) return false
  const ms = Date.parse(until)
  return Number.isFinite(ms) && ms > nowMs
}

/** New end date: `days` after today, or after the current end date if it has not expired yet. */
export function extendGiftPremiumUntil(
  current: string | null | undefined,
  nowMs = Date.now(),
  days = GIFT_DURATION_DAYS,
): string {
  const currentMs = current ? Date.parse(current) : NaN
  const base = Number.isFinite(currentMs) && currentMs > nowMs ? currentMs : nowMs
  return new Date(base + days * DAY_MS).toISOString()
}

// --- Firestore (REST, service account) ----------------------------------------------

export type Ctx = { projectId: string; token: string }

export async function adminCtx(env: Env): Promise<Ctx | null> {
  const sa = parseServiceAccount(env)
  if (!sa) return null
  return { projectId: sa.project_id || env.FIREBASE_PROJECT_ID, token: await getAccessToken(sa) }
}

export function docsBase(ctx: Ctx): string {
  return `https://firestore.googleapis.com/v1/projects/${ctx.projectId}/databases/(default)/documents`
}

export function docName(ctx: Ctx, path: string): string {
  return `projects/${ctx.projectId}/databases/(default)/documents/${path}`
}

async function createOnly(ctx: Ctx, path: string, fields: Record<string, unknown>): Promise<'created' | 'exists'> {
  const res = await fetch(`${docsBase(ctx)}/${path}?currentDocument.exists=false`, {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${ctx.token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ fields }),
  })
  if (res.ok) return 'created'
  await res.text().catch(() => '')
  if (res.status === 409 || res.status === 412) return 'exists'
  throw new Error(`gift create failed: ${res.status}`)
}

export type GiftSessionInput = {
  sessionId: string
  buyerUid?: string
  amountCents?: number
  currency?: string
}

/**
 * Idempotent: one code per Checkout session, whatever the number of webhook
 * retries or buyer polls. The session index is written first and decides the code.
 */
export async function issueGiftCardForSession(
  env: Env,
  input: GiftSessionInput,
  makeCode: () => string = () => generateGiftCode(),
): Promise<{ code: string; created: boolean }> {
  const ctx = await adminCtx(env)
  if (!ctx) throw new Error('FIREBASE_SERVICE_ACCOUNT missing')
  const now = new Date().toISOString()
  const sessionPath = `giftCheckoutSessions/${encodeURIComponent(input.sessionId)}`
  let code = makeCode()
  const index = await createOnly(ctx, sessionPath, {
    code: { stringValue: code },
    createdAt: { timestampValue: now },
  })
  let created = index === 'created'
  if (!created) {
    const existing = await adminGetDocument(ctx.projectId, ctx.token, sessionPath)
    const stored = fieldString(existing, 'code')
    if (!stored) throw new Error('gift session index without code')
    code = stored
  }
  const card = await createOnly(ctx, `giftCards/${code}`, {
    code: { stringValue: code },
    status: { stringValue: 'issued' },
    checkoutSessionId: { stringValue: input.sessionId },
    ...(input.buyerUid ? { buyerUid: { stringValue: input.buyerUid } } : {}),
    amountCents: { integerValue: String(input.amountCents ?? GIFT_PRICE_CENTS) },
    currency: { stringValue: input.currency ?? GIFT_CURRENCY },
    durationDays: { integerValue: String(GIFT_DURATION_DAYS) },
    createdAt: { timestampValue: now },
  })
  created = created && card === 'created'
  return { code, created }
}

type GiftCardDoc = {
  status: string
  redeemedBy: string | null
  durationDays: number
  updateTime: string
}

async function readGiftCard(ctx: Ctx, code: string): Promise<GiftCardDoc | null> {
  const doc = await adminGetDocument(ctx.projectId, ctx.token, `giftCards/${code}`)
  if (!doc || typeof doc.updateTime !== 'string') return null
  const fields = doc.fields as Record<string, { integerValue?: string }> | undefined
  const days = Number(fields?.durationDays?.integerValue ?? GIFT_DURATION_DAYS)
  return {
    status: fieldString(doc, 'status') || 'issued',
    redeemedBy: fieldString(doc, 'redeemedBy'),
    durationDays: Number.isFinite(days) && days > 0 && days <= 3 * 366 ? days : GIFT_DURATION_DAYS,
    updateTime: doc.updateTime,
  }
}

export type RedeemResult =
  | { ok: true; premiumUntil: string; alreadyRedeemed: boolean }
  | { ok: false; code: 'gift_invalid' | 'gift_used' | 'gift_busy' }

/** Atomic redeem: the card and the user's end date change together or not at all. */
export async function redeemGiftCard(
  env: Env,
  uid: string,
  code: string,
  nowMs = Date.now(),
): Promise<RedeemResult> {
  const ctx = await adminCtx(env)
  if (!ctx) throw new Error('FIREBASE_SERVICE_ACCOUNT missing')
  for (let attempt = 0; attempt < 2; attempt += 1) {
    const card = await readGiftCard(ctx, code)
    if (!card) return { ok: false, code: 'gift_invalid' }
    const subPath = `subscriptions/${uid}`
    const sub = await adminGetDocument(ctx.projectId, ctx.token, subPath)
    const subFields = sub?.fields as Record<string, { timestampValue?: string }> | undefined
    const currentUntil = subFields?.giftPremiumUntil?.timestampValue ?? null
    if (card.status === 'redeemed') {
      return card.redeemedBy === uid && currentUntil
        ? { ok: true, premiumUntil: currentUntil, alreadyRedeemed: true }
        : { ok: false, code: 'gift_used' }
    }
    const premiumUntil = extendGiftPremiumUntil(currentUntil, nowMs, card.durationDays)
    const nowIso = new Date(nowMs).toISOString()
    const res = await fetch(`${docsBase(ctx)}:commit`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${ctx.token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        writes: [
          {
            update: {
              name: docName(ctx, `giftCards/${code}`),
              fields: {
                status: { stringValue: 'redeemed' },
                redeemedBy: { stringValue: uid },
                redeemedAt: { timestampValue: nowIso },
              },
            },
            updateMask: { fieldPaths: ['status', 'redeemedBy', 'redeemedAt'] },
            currentDocument: { updateTime: card.updateTime },
          },
          {
            update: {
              name: docName(ctx, subPath),
              fields: {
                userId: { stringValue: uid },
                giftPremiumUntil: { timestampValue: premiumUntil },
                giftLastCode: { stringValue: code },
                updatedAt: { timestampValue: nowIso },
              },
            },
            updateMask: { fieldPaths: ['userId', 'giftPremiumUntil', 'giftLastCode', 'updatedAt'] },
            currentDocument:
              typeof sub?.updateTime === 'string' ? { updateTime: sub.updateTime } : { exists: false },
          },
        ],
      }),
    })
    if (res.ok) {
      await writeUserPlan(env, uid, 'premium')
      return { ok: true, premiumUntil, alreadyRedeemed: false }
    }
    await res.text().catch(() => '')
    if (res.status !== 409 && res.status !== 412 && res.status !== 400) {
      throw new Error(`gift redeem commit failed: ${res.status}`)
    }
    // Precondition failed: someone touched the card or the subscription; re-read once.
  }
  return { ok: false, code: 'gift_busy' }
}

// --- Stripe ----------------------------------------------------------------------------


function disabledResponse(): Response {
  return json({ error: 'La tarjeta regalo aún no está disponible.', code: 'gift_disabled' }, 404, {
    'Cache-Control': 'no-store',
  })
}

export async function requireAccount(env: Env, request: Request): Promise<FirebaseIdentity | Response> {
  try {
    const identity = await verifyFirebaseIdToken(env, request.headers.get('Authorization'))
    if (identity.isAnonymous) {
      return json({ error: 'Se requiere una cuenta autenticada.', code: 'registration_required' }, 403)
    }
    return identity
  } catch {
    return json({ error: 'Inicia sesión para continuar.', code: 'auth_required' }, 401)
  }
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

/** Checkout params for a one-off 39,99 € payment (pure, for tests). */
export function giftCheckoutParams(input: { uid: string; email?: string | null; appUrl: string; locale?: string }): Record<string, string> {
  return {
    mode: 'payment',
    'line_items[0][quantity]': '1',
    'line_items[0][price_data][currency]': GIFT_CURRENCY,
    'line_items[0][price_data][unit_amount]': String(GIFT_PRICE_CENTS),
    'line_items[0][price_data][product_data][name]': 'Tarjeta regalo PedalMap Premium · 1 año',
    'line_items[0][price_data][product_data][description]':
      'Un código para activar 12 meses de PedalMap Premium (incluye Fuel). Sin renovación automática.',
    success_url: `${input.appUrl}/regalo?checkout=success&session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${input.appUrl}/regalo?checkout=cancel`,
    'metadata[kind]': GIFT_KIND,
    'metadata[firebaseUid]': input.uid,
    'metadata[durationDays]': String(GIFT_DURATION_DAYS),
    'metadata[locale]': normalizeEmailLocale(input.locale),
    'payment_intent_data[metadata][kind]': GIFT_KIND,
    'payment_intent_data[metadata][firebaseUid]': input.uid,
    ...(input.email ? { customer_email: input.email } : {}),
    // Stripe Checkout no tiene catalán: es el idioma más cercano.
    locale: normalizeEmailLocale(input.locale) === 'ca' ? 'es' : normalizeEmailLocale(input.locale),
  }
}

/** POST /gift/checkout → { url } */
export async function handleGiftCheckout(request: Request, env: Env): Promise<Response> {
  if (!isGiftCardsEnabled(env)) return disabledResponse()
  const identity = await requireAccount(env, request)
  if (identity instanceof Response) return identity
  if (!hasLiveStripeSecret(env)) {
    return json({ error: 'La facturación no está disponible temporalmente.', code: 'billing_unavailable' }, 503)
  }
  const reqBody = (await request.json().catch(() => ({}))) as { locale?: unknown }
  const params = giftCheckoutParams({
    uid: identity.uid,
    email: identity.email,
    appUrl: resolveAppUrl(env, request),
    locale: typeof reqBody.locale === 'string' ? reqBody.locale : undefined,
  })
  const res = await fetch('https://api.stripe.com/v1/checkout/sessions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.STRIPE_SECRET_KEY}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: new URLSearchParams(params),
  })
  const session = (await res.json().catch(() => ({}))) as { id?: string; url?: string }
  if (!res.ok || !session.id || !isStripeCheckoutUrl(session.url)) {
    return json({ error: 'No se pudo iniciar el pago de la tarjeta regalo.', code: 'checkout_unavailable' }, 502)
  }
  return json({ url: session.url, amountCents: GIFT_PRICE_CENTS, currency: GIFT_CURRENCY })
}

type CheckoutSessionObject = {
  id?: unknown
  mode?: unknown
  payment_status?: unknown
  amount_total?: unknown
  currency?: unknown
  metadata?: unknown
  customer_email?: unknown
  customer_details?: unknown
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] as string)
}

const GIFT_EMAIL: Record<EmailLocale, {
  thanks: string; code: string; value: string; valueHtml: string; redeem: string; redeemShort: string
  cta: string; keep: string; kicker: string; subject: string; lang: string
}> = {
  es: {
    thanks: '¡Gracias por regalar PedalMap Premium!',
    code: 'Código',
    value: 'Vale por 12 meses de PedalMap Premium (incluye Fuel), sin renovación automática.',
    valueHtml: 'Vale por <strong>12 meses de PedalMap Premium</strong> (incluye Fuel), sin renovación automática.',
    redeem: 'Para canjearlo, la persona a la que se lo regalas entra en pedalmap.es, crea su cuenta gratis y lo pega en Premium → «Canjear tarjeta regalo»:',
    redeemShort: 'Para canjearlo: entra en pedalmap.es, crea una cuenta gratis y pega el código en Premium → «Canjear tarjeta regalo».',
    cta: 'Canjear el código',
    keep: 'Guarda este correo: el código solo se puede usar una vez.',
    kicker: 'Tarjeta regalo',
    subject: 'Tu tarjeta regalo de PedalMap Premium',
    lang: 'es',
  },
  ca: {
    thanks: 'Gràcies per regalar PedalMap Premium!',
    code: 'Codi',
    value: 'Val per 12 mesos de PedalMap Premium (inclou Fuel), sense renovació automàtica.',
    valueHtml: 'Val per <strong>12 mesos de PedalMap Premium</strong> (inclou Fuel), sense renovació automàtica.',
    redeem: 'Per bescanviar-lo, la persona a qui el regales entra a pedalmap.es, crea el seu compte gratuït i l’enganxa a Premium → «Bescanviar targeta regal»:',
    redeemShort: 'Per bescanviar-lo: entra a pedalmap.es, crea un compte gratuït i enganxa el codi a Premium → «Bescanviar targeta regal».',
    cta: 'Bescanviar el codi',
    keep: 'Guarda aquest correu: el codi només es pot fer servir una vegada.',
    kicker: 'Targeta regal',
    subject: 'La teva targeta regal de PedalMap Premium',
    lang: 'ca',
  },
  pt: {
    thanks: 'Obrigado por ofereceres PedalMap Premium!',
    code: 'Código',
    value: 'Vale 12 meses de PedalMap Premium (inclui Fuel), sem renovação automática.',
    valueHtml: 'Vale <strong>12 meses de PedalMap Premium</strong> (inclui Fuel), sem renovação automática.',
    redeem: 'Para o resgatar, a pessoa a quem o ofereces entra em pedalmap.es, cria a sua conta grátis e cola-o em Premium → «Resgatar cartão-presente»:',
    redeemShort: 'Para o resgatar: entra em pedalmap.es, cria uma conta grátis e cola o código em Premium → «Resgatar cartão-presente».',
    cta: 'Resgatar o código',
    keep: 'Guarda este email: o código só pode ser usado uma vez.',
    kicker: 'Cartão-presente',
    subject: 'O teu cartão-presente PedalMap Premium',
    lang: 'pt',
  },
  fr: {
    thanks: 'Merci d’offrir PedalMap Premium !',
    code: 'Code',
    value: 'Valable pour 12 mois de PedalMap Premium (Fuel inclus), sans renouvellement automatique.',
    valueHtml: 'Valable pour <strong>12 mois de PedalMap Premium</strong> (Fuel inclus), sans renouvellement automatique.',
    redeem: 'Pour l’utiliser, la personne à qui vous l’offrez se rend sur pedalmap.es, crée un compte gratuit et colle le code dans Premium → « Utiliser une carte cadeau » :',
    redeemShort: 'Pour l’utiliser : rendez-vous sur pedalmap.es, créez un compte gratuit et collez le code dans Premium → « Utiliser une carte cadeau ».',
    cta: 'Utiliser le code',
    keep: 'Conservez cet e-mail : le code n’est utilisable qu’une seule fois.',
    kicker: 'Carte cadeau',
    subject: 'Votre carte cadeau PedalMap Premium',
    lang: 'fr',
  },
  en: {
    thanks: 'Thanks for gifting PedalMap Premium!',
    code: 'Code',
    value: 'Good for 12 months of PedalMap Premium (Fuel included), no auto-renewal.',
    valueHtml: 'Good for <strong>12 months of PedalMap Premium</strong> (Fuel included), no auto-renewal.',
    redeem: 'To redeem it, the person you give it to goes to pedalmap.es, creates a free account and pastes it in Premium → "Redeem gift card":',
    redeemShort: 'To redeem it: go to pedalmap.es, create a free account and paste the code in Premium → "Redeem gift card".',
    cta: 'Redeem the code',
    keep: 'Keep this email: the code can only be used once.',
    kicker: 'Gift card',
    subject: 'Your PedalMap Premium gift card',
    lang: 'en',
  },
}

/** Email the buyer gets once the code exists (pure, for tests). */
export function giftCodeEmail(input: { to: string; code: string; appUrl: string; locale?: string }): MailMessage {
  const c = GIFT_EMAIL[normalizeEmailLocale(input.locale)]
  const appUrl = (input.appUrl || 'https://pedalmap.es').replace(/\/+$/, '')
  const redeemUrl = `${appUrl}/premium?codigo=${encodeURIComponent(input.code)}#canjear`
  const text = [
    c.thanks,
    '',
    `${c.code}: ${input.code}`,
    '',
    c.value,
    c.redeem,
    redeemUrl,
    '',
    c.keep,
    '',
    '— PedalMap',
  ].join('\n')
  const code = escapeHtml(input.code)
  const url = escapeHtml(redeemUrl)
  const html = `<!doctype html><html lang="${c.lang}"><body style="margin:0;background:#f4f1ea;font-family:Arial,Helvetica,sans-serif;color:#1f3a2e">
<div style="max-width:520px;margin:0 auto;padding:28px 20px">
<p style="font-size:13px;letter-spacing:.12em;text-transform:uppercase;color:#b4572a;margin:0">${c.kicker}</p>
<h1 style="font-size:26px;margin:8px 0 12px">${c.thanks}</h1>
<p style="font-size:15px;line-height:1.5;margin:0 0 18px">${c.valueHtml}</p>
<div style="background:#1f3a2e;color:#fff;border-radius:18px;padding:22px;text-align:center">
<p style="margin:0 0 6px;font-size:12px;letter-spacing:.14em;text-transform:uppercase;opacity:.7">${c.code}</p>
<p style="margin:0;font-size:26px;font-weight:bold;letter-spacing:.08em;font-family:'Courier New',monospace">${code}</p>
</div>
<p style="font-size:15px;line-height:1.5;margin:18px 0">${c.redeemShort}</p>
<p style="margin:0 0 18px"><a href="${url}" style="display:inline-block;background:#b4572a;color:#fff;text-decoration:none;border-radius:999px;padding:12px 20px;font-weight:bold">${c.cta}</a></p>
<p style="font-size:13px;color:#5b6b62;margin:0">${c.keep}</p>
</div></body></html>`
  return {
    to: input.to,
    subject: `${c.subject}: ${input.code}`,
    text,
    html,
  }
}

function buyerEmail(obj: CheckoutSessionObject): string | null {
  const details = (obj.customer_details || {}) as Record<string, unknown>
  const candidate = typeof details.email === 'string' ? details.email : obj.customer_email
  if (typeof candidate !== 'string') return null
  const email = candidate.trim()
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && email.length <= 254 ? email : null
}

export function isGiftCheckoutSession(obj: CheckoutSessionObject): boolean {
  const metadata = (obj.metadata || {}) as Record<string, unknown>
  return obj.mode === 'payment' && metadata.kind === GIFT_KIND
}

/**
 * Webhook branch for checkout.session.completed / async_payment_succeeded of a
 * gift. Issues only paid sessions; returns null when nothing had to be issued.
 */
export async function processGiftCheckoutSession(
  env: Env,
  obj: CheckoutSessionObject,
  stripeEventType?: string,
): Promise<{ code: string; created: boolean } | null> {
  if (!isGiftCheckoutSession(obj) || typeof obj.id !== 'string') return null
  if (obj.payment_status !== 'paid') return null
  const metadata = (obj.metadata || {}) as Record<string, unknown>
  const buyerUid = typeof metadata.firebaseUid === 'string' ? metadata.firebaseUid : undefined
  const amountCents = typeof obj.amount_total === 'number' ? obj.amount_total : undefined
  const currency = typeof obj.currency === 'string' ? obj.currency : undefined
  const issued = await issueGiftCardForSession(env, { sessionId: obj.id, buyerUid, amountCents, currency })
  const to = buyerEmail(obj)
  if (issued.created && to) {
    // Only the call that issued the code sends it, so webhook retries never duplicate the email.
    try {
      await sendMail(env, giftCodeEmail({
        to,
        code: issued.code,
        appUrl: env.APP_URL || 'https://pedalmap.es',
        locale: typeof metadata.locale === 'string' ? metadata.locale : undefined,
      }))
    } catch {
      console.warn('[gift] code email failed')
    }
  }
  if (buyerUid) {
    await recordBusinessEvent(env, {
      id: `stripe_${obj.id.replace(/[^A-Za-z0-9_-]/g, '_').slice(0, 120)}_gift_purchased`,
      type: 'gift_purchased',
      source: 'stripe',
      uid: buyerUid,
      product: 'gift',
      amountCents,
      currency,
      stripeEventType,
    })
  }
  return issued
}

/** GET /gift/config → public: is the gift card on sale, and for how much. */
export function handleGiftConfig(env: Env): Response {
  return json(
    {
      enabled: isGiftCardsEnabled(env),
      amountCents: GIFT_PRICE_CENTS,
      currency: GIFT_CURRENCY,
      durationDays: GIFT_DURATION_DAYS,
    },
    200,
    { 'Cache-Control': 'public, max-age=300' },
  )
}

/** GET /gift/code?session_id=cs_… → the buyer sees their code right after paying. */
export async function handleGiftCode(request: Request, env: Env): Promise<Response> {
  if (!isGiftCardsEnabled(env)) return disabledResponse()
  const identity = await requireAccount(env, request)
  if (identity instanceof Response) return identity
  const sessionId = new URL(request.url).searchParams.get('session_id') ?? ''
  if (!/^cs_(live|test)_[A-Za-z0-9]{10,200}$/.test(sessionId)) {
    return json({ error: 'Sesión de pago no válida.', code: 'gift_session_invalid' }, 400)
  }
  const res = await fetch(`https://api.stripe.com/v1/checkout/sessions/${encodeURIComponent(sessionId)}`, {
    headers: { Authorization: `Bearer ${env.STRIPE_SECRET_KEY}` },
  })
  const session = (await res.json().catch(() => ({}))) as CheckoutSessionObject
  const metadata = (session.metadata || {}) as Record<string, unknown>
  if (!res.ok || !isGiftCheckoutSession(session) || metadata.firebaseUid !== identity.uid) {
    return json({ error: 'No encontramos esa compra.', code: 'gift_session_invalid' }, 404)
  }
  if (session.payment_status !== 'paid') {
    return json({ ok: false, status: 'pending', code: 'gift_payment_pending' }, 202, { 'Cache-Control': 'no-store' })
  }
  const issued = await processGiftCheckoutSession(env, { ...session, id: sessionId })
  if (!issued) return json({ error: 'No se pudo emitir el código.', code: 'gift_unavailable' }, 503)
  return json(
    { ok: true, giftCode: issued.code, durationDays: GIFT_DURATION_DAYS },
    200,
    { 'Cache-Control': 'no-store' },
  )
}

/** POST /gift/redeem { code } → Premium until the new end date. */
export async function handleGiftRedeem(request: Request, env: Env): Promise<Response> {
  if (!isGiftCardsEnabled(env)) return disabledResponse()
  const identity = await requireAccount(env, request)
  if (identity instanceof Response) return identity
  const body = (await request.json().catch(() => ({}))) as { code?: unknown }
  const code = normalizeGiftCode(body.code)
  if (!code) return json({ error: 'Ese código no es válido.', code: 'gift_invalid' }, 400)
  const result = await redeemGiftCard(env, identity.uid, code)
  if (!result.ok) {
    const messages = {
      gift_invalid: ['Ese código no existe.', 404],
      gift_used: ['Ese código ya se ha usado.', 409],
      gift_busy: ['No se pudo canjear ahora. Inténtalo de nuevo.', 409],
    } as const
    const [error, status] = messages[result.code]
    return json({ error, code: result.code }, status)
  }
  if (!result.alreadyRedeemed) {
    await recordBusinessEvent(env, {
      id: `app_gift_${code.replace(/-/g, '')}_gift_redeemed`,
      type: 'gift_redeemed',
      source: 'app',
      uid: identity.uid,
      product: 'gift',
    })
  }
  return json({ ok: true, plan: 'premium', premiumUntil: result.premiumUntil, alreadyRedeemed: result.alreadyRedeemed })
}
