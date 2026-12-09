/**
 * S10 · Emails de ciclo de vida (Resend, nivel gratuito).
 *
 * Cinco correos: bienvenida, primera ruta (día 2 sin rutas), fin de prueba
 * (Stripe `customer.subscription.trial_will_end`), win-back de cancelados y aviso de pago fallido.
 *
 * - Detrás de `LIFECYCLE_EMAILS_ENABLED` (apagado) y de `RESEND_API_KEY`: sin ambos no se envía nada.
 * - Cada envío reserva antes `lifecycleEmails/{uid}_{tipo}_{clave}` con escritura create-only,
 *   así que reintentos de Stripe, dobles clics o el cron diario nunca duplican un correo.
 *   El documento no guarda el email: solo uid, tipo, clave y fecha. Reglas: cerrado a clientes.
 * - Baja: `users/{uid}.notifications.lifecycleEmails === false` corta todos menos el de pago fallido,
 *   que es transaccional (afecta al servicio contratado).
 * - Best-effort: un fallo aquí jamás rompe el webhook, el registro ni el cron.
 */
import type { Env } from './types'
import { adminGetDocument, getAccessToken, parseServiceAccount } from './firestore'
import { sendMail, type MailMessage } from './mail'
import { userLocale, type EmailLocale } from './emailLocale'
import { lifecycleEmailTranslated } from './lifecycleEmailsI18n'

export type LifecycleKind = 'welcome' | 'first_route' | 'trial_ending' | 'winback' | 'payment_failed' | 'android_beta'

export const LIFECYCLE_KINDS: readonly LifecycleKind[] = [
  'welcome',
  'first_route',
  'trial_ending',
  'winback',
  'payment_failed',
  'android_beta',
]

/** Correos que no se pueden desactivar porque informan del servicio contratado. */
const TRANSACTIONAL: ReadonlySet<LifecycleKind> = new Set(['payment_failed'])

export function isLifecycleEmailsEnabled(env: Pick<Env, 'LIFECYCLE_EMAILS_ENABLED'>): boolean {
  return String(env.LIFECYCLE_EMAILS_ENABLED || '').trim().toLowerCase() === 'true'
}

export type LifecycleVars = {
  appUrl: string
  /** Fin de la prueba (segundos Unix, como Stripe). */
  trialEnd?: number | null
  amountCents?: number
  currency?: string
}

const DATE_FMT = new Intl.DateTimeFormat('es-ES', {
  day: 'numeric',
  month: 'long',
  timeZone: 'Europe/Madrid',
})

export function formatTrialEnd(trialEnd?: number | null): string | null {
  if (typeof trialEnd !== 'number' || !Number.isFinite(trialEnd) || trialEnd <= 0) return null
  return DATE_FMT.format(new Date(trialEnd * 1000))
}

export function formatAmount(amountCents?: number, currency = 'eur'): string | null {
  if (typeof amountCents !== 'number' || !Number.isFinite(amountCents) || amountCents <= 0) return null
  const value = (amountCents / 100).toFixed(2).replace('.', ',')
  return currency.toLowerCase() === 'eur' ? `${value} €` : `${value} ${currency.toUpperCase()}`
}

const FOOTER_OPT_OUT = (appUrl: string) =>
  `Si no quieres recibir estos correos, desactívalos en tu perfil: ${appUrl}/perfil`

/** Plantillas puras (texto plano; Resend genera el multipart). */
export function lifecycleEmail(
  kind: LifecycleKind,
  vars: LifecycleVars,
  locale: EmailLocale = 'es',
): Pick<MailMessage, 'subject' | 'text'> {
  if (locale !== 'es') return lifecycleEmailTranslated(locale, kind, vars)
  const app = vars.appUrl.replace(/\/+$/, '')
  const sign = ['', '— El equipo de PedalMap']
  switch (kind) {
    case 'welcome':
      return {
        subject: 'Bienvenido a PedalMap 🚴',
        text: [
          'Hola,',
          '',
          'Ya tienes cuenta en PedalMap. Tres cosas para empezar:',
          '',
          `1. Traza tu primera ruta en el planificador: ${app}/route-planner`,
          `2. Mira rutas de otros ciclistas en Explorar: ${app}/explorar`,
          `3. Calcula qué comer y beber en la salida con Fuel: ${app}/fuel`,
          '',
          'Las rutas se exportan a GPX para tu Garmin, Wahoo o el móvil.',
          ...sign,
          '',
          FOOTER_OPT_OUT(app),
        ].join('\n'),
      }
    case 'first_route':
      return {
        subject: 'Tu primera ruta en PedalMap, en 5 minutos',
        text: [
          'Hola,',
          '',
          'Hace un par de días que creaste tu cuenta y aún no has trazado ninguna ruta.',
          '',
          `Abre el planificador: ${app}/route-planner`,
          'Elige salida y destino (o una ruta circular por distancia), revisa el desnivel y el viento previsto y guárdala o expórtala a GPX.',
          '',
          `¿Prefieres verlo antes? Prueba la demo sin tocar nada: ${app}/planificador-demo`,
          ...sign,
          '',
          FOOTER_OPT_OUT(app),
        ].join('\n'),
      }
    case 'trial_ending': {
      const when = formatTrialEnd(vars.trialEnd)
      return {
        subject: when ? `Tu prueba de PedalMap Premium termina el ${when}` : 'Tu prueba de PedalMap Premium termina pronto',
        text: [
          'Hola,',
          '',
          when
            ? `Tu prueba gratuita de Premium termina el ${when}. A partir de ese día se cobrará el plan que elegiste, salvo que lo canceles antes.`
            : 'Tu prueba gratuita de Premium termina en unos días. Después se cobrará el plan que elegiste, salvo que lo canceles antes.',
          '',
          'Con Premium sigues teniendo rutas ilimitadas, avisos de viento en todas tus rutas y Fuel incluido.',
          '',
          `Puedes revisar o cancelar tu suscripción cuando quieras en ${app}/premium`,
          ...sign,
          '',
          FOOTER_OPT_OUT(app),
        ].join('\n'),
      }
    }
    case 'winback':
      return {
        subject: 'Tus rutas siguen en PedalMap',
        text: [
          'Hola,',
          '',
          'Tu suscripción Premium se ha cancelado. Tus rutas guardadas siguen en tu cuenta y puedes seguir usando PedalMap gratis.',
          '',
          `Si te apetece volver a Premium, los planes están en ${app}/premium`,
          '',
          '¿Algo no te convenció? Responde a este correo y cuéntanoslo: lo leemos todo.',
          ...sign,
          '',
          FOOTER_OPT_OUT(app),
        ].join('\n'),
      }
    case 'android_beta':
      return {
        subject: '¿Tienes Android? Prueba la app de PedalMap y llévate 3 meses de Premium',
        text: [
          'Hola,',
          '',
          'La app de PedalMap para Android está casi lista. Antes de publicarla en Google Play, Google nos pide que un grupo de ciclistas la pruebe durante 14 días, y nos encantaría que fueras uno de ellos.',
          '',
          'Como agradecimiento, te regalamos 3 meses de PedalMap Premium: rutas y GPX ilimitados, avisos de viento en todas tus rutas y Fuel incluido.',
          '',
          'Apuntarte lleva 2 minutos:',
          `1. Entra en ${app}/android-beta desde tu móvil Android.`,
          '2. Únete al grupo de probadores y acepta la invitación de Google Play.',
          '3. Instala PedalMap y entra con tu cuenta: los 3 meses de Premium se activan solos.',
          '',
          'Solo te pedimos que la uses como siempre y que no la desinstales durante 14 días. Si ves algo raro, responde a este correo.',
          '',
          'Las plazas con premio son limitadas. ¿Usas iPhone? Ignora este correo: te avisaremos cuando llegue la versión para iOS.',
          ...sign,
          '',
          FOOTER_OPT_OUT(app),
        ].join('\n'),
      }
    case 'payment_failed': {
      const amount = formatAmount(vars.amountCents, vars.currency)
      return {
        subject: 'No hemos podido cobrar tu suscripción de PedalMap',
        text: [
          'Hola,',
          '',
          amount
            ? `El último cobro de tu suscripción Premium (${amount}) no se ha podido completar.`
            : 'El último cobro de tu suscripción Premium no se ha podido completar.',
          'Stripe lo reintentará en los próximos días. Para no perder Premium, revisa tu método de pago:',
          '',
          `${app}/premium`,
          '',
          'Si ya lo has actualizado, ignora este correo.',
          ...sign,
        ].join('\n'),
      }
    }
  }
}

/** Id determinista del registro de envío (Firestore no admite «/»). */
export function lifecycleDocId(uid: string, kind: LifecycleKind, key = 'once'): string {
  const safe = (v: string) => v.replace(/[^A-Za-z0-9_-]/g, '_').slice(0, 80)
  return `${safe(uid)}_${kind}_${safe(key)}`
}

type UserDoc = { fields?: Record<string, unknown> } | null

export function userEmail(doc: UserDoc): string | null {
  const email = (doc?.fields?.email as { stringValue?: string } | undefined)?.stringValue?.trim()
  return email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? email : null
}

/** true si el usuario se ha dado de baja de los correos de ciclo de vida. */
export function hasLifecycleOptOut(doc: UserDoc): boolean {
  const notif = (doc?.fields?.notifications as { mapValue?: { fields?: Record<string, { booleanValue?: boolean }> } } | undefined)
    ?.mapValue?.fields
  return notif?.lifecycleEmails?.booleanValue === false
}

export type LifecycleResult =
  | 'sent'
  | 'disabled'
  | 'not_configured'
  | 'no_email'
  | 'opted_out'
  | 'duplicate'
  | 'failed'

export type LifecycleRequest = {
  uid: string
  kind: LifecycleKind
  /** Clave de idempotencia: subscriptionId, invoiceId, eventId… («once» por defecto). */
  key?: string
  /** Email ya conocido (p. ej. del cliente de Stripe) si el perfil no lo tiene. */
  fallbackEmail?: string | null
  vars?: Omit<LifecycleVars, 'appUrl'>
}

/** Envía un correo de ciclo de vida una sola vez. Nunca lanza. */
export async function sendLifecycleEmail(env: Env, req: LifecycleRequest, now = new Date()): Promise<LifecycleResult> {
  if (!isLifecycleEmailsEnabled(env)) return 'disabled'
  if (!env.RESEND_API_KEY?.trim()) return 'not_configured'
  const sa = parseServiceAccount(env)
  if (!sa) return 'not_configured'
  try {
    const projectId = sa.project_id || env.FIREBASE_PROJECT_ID
    const token = await getAccessToken(sa)
    const user = await adminGetDocument(projectId, token, `users/${encodeURIComponent(req.uid)}`)
    if (!TRANSACTIONAL.has(req.kind) && hasLifecycleOptOut(user)) return 'opted_out'
    const fallback = req.fallbackEmail?.trim()
    const to = userEmail(user) || (fallback && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fallback) ? fallback : null)
    if (!to) return 'no_email'

    const docId = lifecycleDocId(req.uid, req.kind, req.key)
    const docUrl = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/lifecycleEmails/${docId}`
    const claim = await fetch(`${docUrl}?currentDocument.exists=false`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fields: {
          uid: { stringValue: req.uid },
          kind: { stringValue: req.kind },
          key: { stringValue: req.key || 'once' },
          createdAt: { timestampValue: now.toISOString() },
        },
      }),
    })
    if (!claim.ok) {
      await claim.text().catch(() => '')
      if (claim.status === 409 || claim.status === 412) return 'duplicate'
      console.warn('[lifecycle] claim failed', { status: claim.status, kind: req.kind })
      return 'failed'
    }

    const appUrl = (env.APP_URL || 'https://pedalmap.es').replace(/\/+$/, '')
    const result = await sendMail(env, { to, ...lifecycleEmail(req.kind, { appUrl, ...req.vars }, userLocale(user)) })
    if (result.sent) return 'sent'
    // Libera la reserva para que un reintento posterior pueda enviarlo.
    await fetch(docUrl, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } }).catch(() => undefined)
    return 'failed'
  } catch (err) {
    console.warn('[lifecycle] send threw', {
      kind: req.kind,
      errorName: err instanceof Error ? err.name : 'UnknownError',
    })
    return 'failed'
  }
}

export type StripeLifecycleInput = {
  eventId: string
  eventType: string
  uid: string
  status?: string
  previousStatus?: string
  subscriptionId?: string
  invoiceId?: string
  trialEnd?: number | null
  amountCents?: number
  currency?: string
  ownerEmail?: string | null
}

function isPaying(status?: string): boolean {
  return status === 'active' || status === 'trialing' || status === 'past_due'
}

/** Qué correos dispara un evento de Stripe ya procesado (puro). */
export function lifecycleRequestsFromStripe(input: StripeLifecycleInput): LifecycleRequest[] {
  const out: LifecycleRequest[] = []
  const base = { uid: input.uid, fallbackEmail: input.ownerEmail }
  const subKey = input.subscriptionId || input.eventId

  if (input.eventType === 'customer.subscription.trial_will_end') {
    out.push({ ...base, kind: 'trial_ending', key: subKey, vars: { trialEnd: input.trialEnd } })
  }
  if (input.eventType === 'invoice.payment_failed') {
    out.push({
      ...base,
      kind: 'payment_failed',
      // Un correo por factura, aunque Stripe reintente el cobro varias veces.
      key: input.invoiceId || input.eventId,
      vars: { amountCents: input.amountCents, currency: input.currency },
    })
  }
  const canceledNow =
    (input.eventType === 'customer.subscription.deleted' &&
      (input.previousStatus === undefined || isPaying(input.previousStatus))) ||
    (input.eventType === 'customer.subscription.updated' &&
      isPaying(input.previousStatus) &&
      input.status === 'canceled')
  if (canceledNow) {
    out.push({ ...base, kind: 'winback', key: subKey })
  }
  return out
}

export async function sendLifecycleEmails(env: Env, requests: LifecycleRequest[]): Promise<LifecycleResult[]> {
  const out: LifecycleResult[] = []
  for (const req of requests) out.push(await sendLifecycleEmail(env, req))
  return out
}

function intField(fields: Record<string, unknown> | undefined, key: string): number {
  const v = fields?.[key] as { integerValue?: string; doubleValue?: number } | undefined
  const n = Number(v?.integerValue ?? v?.doubleValue ?? 0)
  return Number.isFinite(n) ? n : 0
}

/** Perfil creado hace exactamente `days` días naturales (UTC) y sin rutas creadas ni guardadas. */
export function needsFirstRouteNudge(doc: UserDoc, now = new Date(), days = 2): boolean {
  const fields = doc?.fields
  const created = fields?.createdAt as { timestampValue?: string; stringValue?: string } | undefined
  const ms = Date.parse(created?.timestampValue || created?.stringValue || '')
  if (!Number.isFinite(ms)) return false
  const age = Math.floor((now.getTime() - ms) / 86_400_000)
  if (age !== days) return false
  const usage = (fields?.usage as { mapValue?: { fields?: Record<string, unknown> } } | undefined)?.mapValue?.fields
  return intField(usage, 'routesCreatedThisMonth') === 0 && intField(usage, 'routesSaved') === 0
}

/** Cron diario: correo «primera ruta» a quien se registró hace 2 días y no ha trazado nada. */
export async function runLifecycleCron(env: Env, now = new Date()): Promise<{ firstRoute: number; skipped?: string }> {
  if (!isLifecycleEmailsEnabled(env)) return { firstRoute: 0, skipped: 'lifecycle_emails_disabled' }
  if (!env.RESEND_API_KEY?.trim()) return { firstRoute: 0, skipped: 'resend_not_configured' }
  const sa = parseServiceAccount(env)
  if (!sa) return { firstRoute: 0, skipped: 'no_service_account' }
  const projectId = sa.project_id || env.FIREBASE_PROJECT_ID
  const token = await getAccessToken(sa)
  const res = await fetch(
    `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents:runQuery`,
    {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        structuredQuery: {
          from: [{ collectionId: 'users' }],
          orderBy: [{ field: { fieldPath: 'createdAt' }, direction: 'DESCENDING' }],
          limit: 60,
        },
      }),
    },
  )
  if (!res.ok) {
    await res.text().catch(() => '')
    return { firstRoute: 0, skipped: `query_${res.status}` }
  }
  const rows = (await res.json()) as Array<{ document?: { name?: string; fields?: Record<string, unknown> } }>
  let firstRoute = 0
  for (const row of rows) {
    const doc = row.document
    const uid = doc?.name?.split('/').pop()
    if (!uid || !needsFirstRouteNudge(doc ?? null, now)) continue
    if ((await sendLifecycleEmail(env, { uid, kind: 'first_route' }, now)) === 'sent') firstRoute += 1
  }
  return { firstRoute }
}

/** Campaña de la beta Android: desde esta fecha y hasta el cierre de la beta. */
export const ANDROID_BETA_EMAIL_FROM = '2026-12-09T07:00:00Z'
export const ANDROID_BETA_EMAIL_UNTIL = '2027-03-31T23:59:59Z'
/** Resend gratis: 100 correos al día; se deja margen para bienvenida y demás. */
export const ANDROID_BETA_DAILY_CAP = 70

/**
 * Cron diario: invita a la beta Android a los usuarios (una vez cada uno, respetando la baja),
 * en tandas para no pasar del cupo diario de Resend. Quien ya es probador no lo recibe.
 */
export async function runAndroidBetaCampaign(
  env: Env,
  now = new Date(),
): Promise<{ sent: number; checked: number; skipped?: string }> {
  const t = now.getTime()
  if (t < Date.parse(ANDROID_BETA_EMAIL_FROM) || t > Date.parse(ANDROID_BETA_EMAIL_UNTIL)) {
    return { sent: 0, checked: 0, skipped: 'outside_window' }
  }
  if (!isLifecycleEmailsEnabled(env)) return { sent: 0, checked: 0, skipped: 'lifecycle_emails_disabled' }
  if (!env.RESEND_API_KEY?.trim()) return { sent: 0, checked: 0, skipped: 'resend_not_configured' }
  const sa = parseServiceAccount(env)
  if (!sa) return { sent: 0, checked: 0, skipped: 'no_service_account' }
  const projectId = sa.project_id || env.FIREBASE_PROJECT_ID
  const token = await getAccessToken(sa)
  const base = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents`
  let sent = 0
  let checked = 0
  let pageToken = ''
  for (let page = 0; page < 20 && sent < ANDROID_BETA_DAILY_CAP; page += 1) {
    const qs = new URLSearchParams({ pageSize: '300', 'mask.fieldPaths': 'email' })
    if (pageToken) qs.set('pageToken', pageToken)
    const res = await fetch(`${base}/users?${qs}`, { headers: { Authorization: `Bearer ${token}` } })
    if (!res.ok) {
      await res.text().catch(() => '')
      return { sent, checked, skipped: `list_${res.status}` }
    }
    const body = (await res.json()) as { documents?: Array<{ name?: string }>; nextPageToken?: string }
    for (const doc of body.documents ?? []) {
      if (sent >= ANDROID_BETA_DAILY_CAP) break
      const uid = doc.name?.split('/').pop()
      if (!uid) continue
      checked += 1
      // Ya enviado: el registro de idempotencia existe; no gastamos lectura del perfil ni cupo.
      const done = await adminGetDocument(projectId, token, `lifecycleEmails/${lifecycleDocId(uid, 'android_beta')}`)
      if (done) continue
      const tester = await adminGetDocument(projectId, token, `betaTesters/${encodeURIComponent(uid)}`)
      if (tester) continue
      if ((await sendLifecycleEmail(env, { uid, kind: 'android_beta' }, now)) === 'sent') sent += 1
    }
    if (!body.nextPageToken) break
    pageToken = body.nextPageToken
  }
  return { sent, checked }
}
