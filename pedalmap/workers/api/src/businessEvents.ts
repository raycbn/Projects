import type { Env } from './types'
import { getAccessToken, isoWeekKey, parseServiceAccount, toFirestoreValue } from './firestore'

/**
 * Embudo de negocio (S06): hechos de servidor en `businessEvents/{id}`.
 *
 * - Solo el Worker escribe (service account); las reglas niegan lectura y escritura a clientes.
 * - Nunca se guarda email ni nombre: uid, producto, intervalo, estados e importes.
 * - Los ids son deterministas y la escritura es create-only, así que los reintentos
 *   de Stripe o un doble clic no duplican filas.
 * - Registrar es best-effort: un fallo aquí jamás rompe el webhook ni el registro.
 */

export type BusinessEventType =
  | 'signup'
  | 'checkout_completed'
  | 'trial_started'
  | 'subscription_started'
  | 'trial_converted'
  | 'subscription_canceled'
  | 'payment_succeeded'
  | 'payment_failed'
  | 'gift_purchased'
  | 'gift_redeemed'
  | 'beta_reward'
  | 'reverse_trial_started'

export const BUSINESS_EVENT_TYPES: readonly BusinessEventType[] = [
  'signup',
  'checkout_completed',
  'trial_started',
  'subscription_started',
  'trial_converted',
  'subscription_canceled',
  'payment_succeeded',
  'payment_failed',
  'gift_purchased',
  'gift_redeemed',
  'beta_reward',
  'reverse_trial_started',
]

export type BusinessEvent = {
  id: string
  type: BusinessEventType
  source: 'stripe' | 'app'
  uid: string
  product?: string
  interval?: string
  status?: string
  previousStatus?: string
  amountCents?: number
  currency?: string
  stripeEventType?: string
  method?: string
  campaign?: string
  from?: string
}

function isPaying(status?: string): boolean {
  return status === 'active' || status === 'trialing' || status === 'past_due'
}

/** Firestore document ids cannot contain «/»; keep them short and predictable. */
export function safeDocIdPart(value: string): string {
  return value.replace(/[^A-Za-z0-9_-]/g, '_').slice(0, 120)
}

export type StripeFunnelInput = {
  eventId: string
  eventType: string
  uid: string
  status?: string
  previousStatus?: string
  product?: string
  interval?: string
  invoiceId?: string
  amountCents?: number
  currency?: string
}

/** Pure mapping from a processed Stripe event to funnel facts (0, 1 or 2 rows). */
export function businessEventsFromStripe(input: StripeFunnelInput): BusinessEvent[] {
  const base = {
    source: 'stripe' as const,
    uid: input.uid,
    product: input.product,
    interval: input.interval,
    status: input.status,
    previousStatus: input.previousStatus,
    stripeEventType: input.eventType,
  }
  const id = (type: BusinessEventType) => `stripe_${safeDocIdPart(input.eventId)}_${type}`
  const out: BusinessEvent[] = []
  const { eventType, status, previousStatus } = input

  if (eventType === 'checkout.session.completed') {
    out.push({ ...base, id: id('checkout_completed'), type: 'checkout_completed' })
  }

  if (
    eventType === 'checkout.session.completed' ||
    eventType === 'customer.subscription.created' ||
    eventType === 'customer.subscription.updated'
  ) {
    const wasPaying = isPaying(previousStatus)
    if (!wasPaying && status === 'trialing') {
      out.push({ ...base, id: id('trial_started'), type: 'trial_started' })
    } else if (!wasPaying && isPaying(status)) {
      out.push({ ...base, id: id('subscription_started'), type: 'subscription_started' })
    } else if (previousStatus === 'trialing' && status === 'active') {
      out.push({ ...base, id: id('trial_converted'), type: 'trial_converted' })
    } else if (wasPaying && status && !isPaying(status)) {
      out.push({ ...base, id: id('subscription_canceled'), type: 'subscription_canceled' })
    }
  }

  if (eventType === 'customer.subscription.deleted' && (previousStatus === undefined || isPaying(previousStatus))) {
    out.push({ ...base, status: 'canceled', id: id('subscription_canceled'), type: 'subscription_canceled' })
  }

  const invoiceKey = input.invoiceId ? `stripe_invoice_${safeDocIdPart(input.invoiceId)}` : null
  if (eventType === 'invoice.payment_failed') {
    out.push({
      ...base,
      // One row per failed attempt (Stripe sends a new event on every retry).
      id: id('payment_failed'),
      type: 'payment_failed',
      amountCents: input.amountCents,
      currency: input.currency,
    })
  }
  if (
    (eventType === 'invoice.paid' || eventType === 'invoice.payment_succeeded') &&
    typeof input.amountCents === 'number' &&
    input.amountCents > 0
  ) {
    out.push({
      ...base,
      // invoice.paid and invoice.payment_succeeded describe the same money: one row per invoice.
      id: invoiceKey ? `${invoiceKey}_payment_succeeded` : id('payment_succeeded'),
      type: 'payment_succeeded',
      amountCents: input.amountCents,
      currency: input.currency,
    })
  }
  return out
}

/** Extract invoice id and amount (cents) from a Stripe invoice object. */
export function invoiceAmountFromObject(
  eventType: string,
  obj: Record<string, unknown>,
): { invoiceId?: string; amountCents?: number; currency?: string } {
  if (!eventType.startsWith('invoice.')) return {}
  const invoiceId = typeof obj.id === 'string' ? obj.id : undefined
  const raw = eventType === 'invoice.payment_failed' ? obj.amount_due : obj.amount_paid
  const amountCents = typeof raw === 'number' && Number.isFinite(raw) ? Math.round(raw) : undefined
  const currency = typeof obj.currency === 'string' ? obj.currency.toLowerCase().slice(0, 3) : undefined
  return { invoiceId, amountCents, currency }
}

const SIGNUP_METHODS = new Set(['email', 'email_link', 'google', 'google_link'])

/** Normalise the optional client hints of a signup (never trust free text). */
export function signupEventFor(
  uid: string,
  body: unknown,
): BusinessEvent {
  const raw = (body && typeof body === 'object' ? body : {}) as Record<string, unknown>
  const method = typeof raw.method === 'string' && SIGNUP_METHODS.has(raw.method) ? raw.method : 'unknown'
  const campaign =
    typeof raw.campaign === 'string' && /^[a-z0-9_.-]{1,40}$/i.test(raw.campaign)
      ? raw.campaign.toLowerCase()
      : undefined
  // Which gated action sent the visitor to sign up (planner, save, follow…).
  const from = typeof raw.from === 'string' && /^[a-z_]{1,30}$/.test(raw.from) ? raw.from : undefined
  return {
    id: `signup_${safeDocIdPart(uid)}`,
    type: 'signup',
    source: 'app',
    uid,
    method,
    campaign,
    from,
  }
}

/** True when a Firestore user profile was created within `maxAgeMs` (new account). */
export function isRecentProfile(
  doc: Record<string, unknown> | null,
  now = Date.now(),
  maxAgeMs = 48 * 60 * 60 * 1000,
): boolean {
  const fields = doc?.fields as Record<string, { timestampValue?: string; stringValue?: string; integerValue?: string }> | undefined
  const created = fields?.createdAt
  if (!created) return false
  let ms = NaN
  if (created.timestampValue) ms = Date.parse(created.timestampValue)
  else if (created.stringValue) ms = Date.parse(created.stringValue)
  else if (created.integerValue) ms = Number(created.integerValue)
  if (!Number.isFinite(ms)) return false
  return now - ms >= -5 * 60 * 1000 && now - ms <= maxAgeMs
}

export function businessEventFields(event: BusinessEvent, at = new Date()): Record<string, unknown> {
  const fields: Record<string, unknown> = {}
  const plain: Record<string, unknown> = {
    type: event.type,
    source: event.source,
    uid: event.uid,
    product: event.product,
    interval: event.interval,
    status: event.status,
    previousStatus: event.previousStatus,
    amountCents: event.amountCents,
    currency: event.currency,
    stripeEventType: event.stripeEventType,
    method: event.method,
    campaign: event.campaign,
    from: event.from,
    week: isoWeekKey(at),
  }
  for (const [k, v] of Object.entries(plain)) {
    if (v === undefined) continue
    fields[k] = toFirestoreValue(v)
  }
  fields.createdAt = { timestampValue: at.toISOString() }
  return fields
}

export type RecordResult = 'recorded' | 'duplicate' | 'skipped' | 'failed'

/** Create-only write; never throws. */
export async function recordBusinessEvent(env: Env, event: BusinessEvent, at = new Date()): Promise<RecordResult> {
  try {
    const sa = parseServiceAccount(env)
    if (!sa) return 'skipped'
    const projectId = sa.project_id || env.FIREBASE_PROJECT_ID
    const token = await getAccessToken(sa)
    const url = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/businessEvents/${event.id}?currentDocument.exists=false`
    const res = await fetch(url, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ fields: businessEventFields(event, at) }),
    })
    if (res.ok) return 'recorded'
    await res.text().catch(() => '')
    if (res.status === 409 || res.status === 412) return 'duplicate'
    console.warn('[businessEvents] write failed', { status: res.status, type: event.type })
    return 'failed'
  } catch (err) {
    console.warn('[businessEvents] write threw', {
      type: event.type,
      errorName: err instanceof Error ? err.name : 'UnknownError',
    })
    return 'failed'
  }
}

export async function recordBusinessEvents(env: Env, events: BusinessEvent[], at = new Date()): Promise<RecordResult[]> {
  const out: RecordResult[] = []
  for (const ev of events) out.push(await recordBusinessEvent(env, ev, at))
  return out
}

/** POST /me/signup-event — records the funnel «signup» once per new account. */
export async function handleSignupEvent(
  env: Env,
  uid: string,
  body: unknown,
  now = new Date(),
): Promise<{ recorded: boolean; reason?: string }> {
  const sa = parseServiceAccount(env)
  if (!sa) return { recorded: false, reason: 'not_configured' }
  try {
    const projectId = sa.project_id || env.FIREBASE_PROJECT_ID
    const token = await getAccessToken(sa)
    const res = await fetch(
      `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/users/${encodeURIComponent(uid)}`,
      { headers: { Authorization: `Bearer ${token}` } },
    )
    if (res.status === 404) {
      await res.text().catch(() => '')
      return { recorded: false, reason: 'no_profile' }
    }
    if (!res.ok) {
      await res.text().catch(() => '')
      return { recorded: false, reason: 'profile_unavailable' }
    }
    const doc = (await res.json()) as Record<string, unknown>
    // Google sign-in reports «signup_completed» on every login: only new profiles count.
    if (!isRecentProfile(doc, now.getTime())) return { recorded: false, reason: 'not_new' }
  } catch {
    return { recorded: false, reason: 'profile_unavailable' }
  }
  const result = await recordBusinessEvent(env, signupEventFor(uid, body), now)
  return result === 'recorded' ? { recorded: true } : { recorded: false, reason: result }
}
