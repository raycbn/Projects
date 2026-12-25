/**
 * Google Play Billing (app de Android).
 *
 * La app compra con la Play Billing Library y envía aquí el purchaseToken. El
 * Worker lo comprueba contra la Android Publisher API (subscriptionsv2), exige
 * que la compra esté ligada a la cuenta (obfuscatedAccountId = sha256(uid)),
 * la reconoce (acknowledge) y guarda el fin del periodo pagado en
 * `subscriptions/{uid}.playPremiumUntil`, que da Premium igual que el regalo.
 *
 * Las renovaciones llegan por tres vías: la app re-sincroniza al abrirse, el
 * cron diario refresca las que vencen pronto y, si se configura, las
 * notificaciones en tiempo real (RTDN) de Pub/Sub llaman a /play/rtdn.
 *
 * Credenciales: PLAY_SERVICE_ACCOUNT o, si no existe, FIREBASE_SERVICE_ACCOUNT
 * (esa cuenta de servicio debe estar invitada en Play Console).
 */
import { adminGetDocument, fieldString, getAccessToken, writeUserPlan } from './firestore'
import { activateGrupetaPack, deactivateGrupetaPack } from './grupetaPack'
import { issueGiftCardForSession, giftCodeEmail, isGiftCardsEnabled, GIFT_DURATION_DAYS } from './giftCards'
import { sendMail } from './mail'
import { json, type Env } from './types'

export const PLAY_PACKAGE_NAME = 'com.pedalmap.app'
export const PLAY_PREMIUM_PRODUCT_ID = 'pedalmap_premium'
/** Pack Grupeta: 4 plazas Premium (titular + 3). */
export const PLAY_GRUPETA_PRODUCT_ID = 'pedalmap_grupeta'
/** Tarjeta regalo: compra única (consumible) que emite un código de 1 año. */
export const PLAY_GIFT_PRODUCT_ID = 'pedalmap_regalo_anual'
const SUBSCRIPTION_PRODUCTS = new Set([PLAY_PREMIUM_PRODUCT_ID, PLAY_GRUPETA_PRODUCT_ID])
const ANDROID_PUBLISHER_SCOPE = 'https://www.googleapis.com/auth/androidpublisher'
const PUBLISHER_BASE = `https://androidpublisher.googleapis.com/androidpublisher/v3/applications/${PLAY_PACKAGE_NAME}`

/** Estados de subscriptionsv2 que todavía dan acceso hasta expiryTime. */
const ENTITLED_STATES = new Set([
  'SUBSCRIPTION_STATE_ACTIVE',
  'SUBSCRIPTION_STATE_IN_GRACE_PERIOD',
  'SUBSCRIPTION_STATE_CANCELED',
])

type ServiceAccount = { client_email: string; private_key: string; project_id?: string; token_uri?: string }

export type PlaySubscriptionV2 = {
  subscriptionState?: string
  acknowledgementState?: string
  linkedPurchaseToken?: string
  externalAccountIdentifiers?: { obfuscatedExternalAccountId?: string }
  lineItems?: Array<{ productId?: string; expiryTime?: string; offerDetails?: { basePlanId?: string } }>
}

export type PlayVerification = {
  entitled: boolean
  state: string
  productId: string
  basePlanId?: string
  premiumUntil: string | null
}

export class PlayBillingError extends Error {
  constructor(
    message: string,
    readonly code: 'not_configured' | 'invalid_token' | 'account_mismatch' | 'play_api_error' | 'token_in_use',
    readonly status = 400,
  ) {
    super(message)
    this.name = 'PlayBillingError'
  }
}

/** Identificador opaco que la app pasa a Play al comprar (máx. 64 caracteres). */
export async function obfuscatedAccountIdFor(uid: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`pedalmap:${uid}`))
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('')
}

async function tokenKey(purchaseToken: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(purchaseToken))
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('').slice(0, 40)
}

function playServiceAccount(env: Env): ServiceAccount | null {
  const raw = env.PLAY_SERVICE_ACCOUNT || env.FIREBASE_SERVICE_ACCOUNT
  if (!raw) return null
  try {
    return JSON.parse(raw) as ServiceAccount
  } catch {
    return null
  }
}

function firestoreServiceAccount(env: Env): ServiceAccount | null {
  if (!env.FIREBASE_SERVICE_ACCOUNT) return null
  try {
    return JSON.parse(env.FIREBASE_SERVICE_ACCOUNT) as ServiceAccount
  } catch {
    return null
  }
}

/** Interpreta la respuesta de subscriptionsv2 → acceso y fecha de fin. */
export function interpretSubscription(sub: PlaySubscriptionV2, nowMs = Date.now()): PlayVerification {
  const state = sub.subscriptionState || 'SUBSCRIPTION_STATE_UNSPECIFIED'
  const item = (sub.lineItems ?? [])
    .filter((li) => SUBSCRIPTION_PRODUCTS.has(li.productId || ''))
    .sort((a, b) => Date.parse(b.expiryTime || '') - Date.parse(a.expiryTime || ''))[0]
  const expiryMs = item?.expiryTime ? Date.parse(item.expiryTime) : NaN
  const entitled = ENTITLED_STATES.has(state) && Number.isFinite(expiryMs) && expiryMs > nowMs
  return {
    entitled,
    state,
    productId: item?.productId || PLAY_PREMIUM_PRODUCT_ID,
    basePlanId: item?.offerDetails?.basePlanId,
    premiumUntil: entitled ? new Date(expiryMs).toISOString() : null,
  }
}

async function publisherToken(env: Env): Promise<string> {
  const sa = playServiceAccount(env)
  if (!sa) throw new PlayBillingError('Pagos de Google Play no configurados.', 'not_configured', 503)
  return getAccessToken(sa, ANDROID_PUBLISHER_SCOPE)
}

export async function fetchPlaySubscription(env: Env, purchaseToken: string): Promise<PlaySubscriptionV2> {
  const token = await publisherToken(env)
  const res = await fetch(`${PUBLISHER_BASE}/purchases/subscriptionsv2/tokens/${encodeURIComponent(purchaseToken)}`, {
    headers: { Authorization: `Bearer ${token}` },
  })
  if (res.status === 400 || res.status === 404 || res.status === 410) {
    throw new PlayBillingError('La compra de Google Play no es válida.', 'invalid_token')
  }
  if (!res.ok) throw new PlayBillingError(`Google Play no responde (${res.status}).`, 'play_api_error', 502)
  return (await res.json()) as PlaySubscriptionV2
}

async function acknowledge(env: Env, productId: string, purchaseToken: string): Promise<void> {
  const token = await publisherToken(env)
  const res = await fetch(
    `${PUBLISHER_BASE}/purchases/subscriptions/${encodeURIComponent(productId)}/tokens/${encodeURIComponent(purchaseToken)}:acknowledge`,
    { method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: '{}' },
  )
  // 400 = ya reconocida; cualquier otro fallo se reintenta en la siguiente sincronización.
  if (!res.ok && res.status !== 400) console.warn('[play] acknowledge failed', { status: res.status })
}

/** Deja de renovar la suscripción (al borrar la cuenta). Best effort. */
export async function cancelPlaySubscription(
  env: Env,
  purchaseToken: string,
  productId = PLAY_PREMIUM_PRODUCT_ID,
): Promise<boolean> {
  try {
    const token = await publisherToken(env)
    const res = await fetch(
      `${PUBLISHER_BASE}/purchases/subscriptions/${encodeURIComponent(productId)}/tokens/${encodeURIComponent(purchaseToken)}:cancel`,
      { method: 'POST', headers: { Authorization: `Bearer ${token}` } },
    )
    return res.ok
  } catch {
    return false
  }
}

type FsCtx = { base: string; token: string; projectId: string }

async function fsCtx(env: Env): Promise<FsCtx> {
  const sa = firestoreServiceAccount(env)
  if (!sa) throw new PlayBillingError('Servicio no configurado.', 'not_configured', 503)
  const projectId = sa.project_id || env.FIREBASE_PROJECT_ID
  return {
    projectId,
    token: await getAccessToken(sa),
    base: `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents`,
  }
}

async function readPlayIndex(ctx: FsCtx, key: string): Promise<{ uid?: string } | null> {
  const res = await fetch(`${ctx.base}/playPurchases/${key}`, { headers: { Authorization: `Bearer ${ctx.token}` } })
  if (res.status === 404) return null
  if (!res.ok) throw new PlayBillingError('No se pudo leer la compra.', 'play_api_error', 502)
  const doc = (await res.json()) as { fields?: Record<string, { stringValue?: string }> }
  return { uid: doc.fields?.uid?.stringValue }
}

async function persist(
  env: Env,
  ctx: FsCtx,
  uid: string,
  purchaseToken: string,
  v: PlayVerification,
): Promise<void> {
  const key = await tokenKey(purchaseToken)
  const now = new Date().toISOString()
  const until = v.premiumUntil ?? now
  const commit = await fetch(`${ctx.base}:commit`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${ctx.token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      writes: [
        {
          update: {
            name: `projects/${ctx.projectId}/databases/(default)/documents/playPurchases/${key}`,
            fields: {
              uid: { stringValue: uid },
              purchaseToken: { stringValue: purchaseToken },
              productId: { stringValue: v.productId },
              state: { stringValue: v.state },
              premiumUntil: { timestampValue: until },
              updatedAt: { timestampValue: now },
            },
          },
        },
        {
          update: {
            name: `projects/${ctx.projectId}/databases/(default)/documents/subscriptions/${uid}`,
            fields: {
              userId: { stringValue: uid },
              playPurchaseToken: { stringValue: purchaseToken },
              playProductId: { stringValue: v.productId },
              playState: { stringValue: v.state },
              playBasePlanId: { stringValue: v.basePlanId || '' },
              playPremiumUntil: { timestampValue: until },
              updatedAt: { timestampValue: now },
            },
          },
          updateMask: {
            fieldPaths: ['userId', 'playPurchaseToken', 'playProductId', 'playState', 'playBasePlanId', 'playPremiumUntil', 'updatedAt'],
          },
        },
      ],
    }),
  })
  if (!commit.ok) throw new PlayBillingError('No se pudo guardar la compra.', 'play_api_error', 502)
  if (v.productId === PLAY_GRUPETA_PRODUCT_ID) {
    // Mismo pack que con Stripe: plazas por email que da Premium a 3 compañeros.
    if (v.entitled) {
      const userDoc = await adminGetDocument(ctx.projectId, ctx.token, `users/${uid}`)
      await activateGrupetaPack(env, {
        ownerUid: uid,
        ownerEmail: fieldString(userDoc, 'email'),
        status: 'active',
        interval: v.basePlanId === 'mensual' ? 'month' : 'year',
      })
    } else {
      await deactivateGrupetaPack(env, uid, 'canceled')
    }
  }
  if (v.entitled) {
    await writeUserPlan(env, uid, 'premium')
  } else {
    // Sin periodo pagado: la lógica común baja a free salvo Stripe/regalo/allowlist.
    const { revokePremiumUnlessProtected } = await import('./firestore')
    await revokePremiumUnlessProtected(env, uid)
  }
}

/** Verifica un purchaseToken de la app y lo liga a la cuenta `uid`. */
export async function verifyAndStorePlayPurchase(
  env: Env,
  uid: string,
  purchaseToken: string,
): Promise<PlayVerification> {
  if (!purchaseToken || purchaseToken.length > 4096) {
    throw new PlayBillingError('Compra no válida.', 'invalid_token')
  }
  const sub = await fetchPlaySubscription(env, purchaseToken)
  const expected = await obfuscatedAccountIdFor(uid)
  const actual = sub.externalAccountIdentifiers?.obfuscatedExternalAccountId
  if (actual && actual !== expected) {
    throw new PlayBillingError('Esta compra pertenece a otra cuenta de PedalMap.', 'account_mismatch', 403)
  }
  const ctx = await fsCtx(env)
  const owner = await readPlayIndex(ctx, await tokenKey(purchaseToken))
  if (owner?.uid && owner.uid !== uid) {
    throw new PlayBillingError('Esta compra ya está ligada a otra cuenta.', 'token_in_use', 409)
  }
  const verification = interpretSubscription(sub)
  if (verification.entitled && sub.acknowledgementState !== 'ACKNOWLEDGEMENT_STATE_ACKNOWLEDGED') {
    await acknowledge(env, verification.productId, purchaseToken)
  }
  await persist(env, ctx, uid, purchaseToken, verification)
  return verification
}

/** Refresca un token ya ligado (RTDN o cron); no hace nada si no lo conocemos. */
export async function refreshKnownPlayPurchase(env: Env, purchaseToken: string): Promise<PlayVerification | null> {
  const ctx = await fsCtx(env)
  const owner = await readPlayIndex(ctx, await tokenKey(purchaseToken))
  if (!owner?.uid) return null
  const verification = interpretSubscription(await fetchPlaySubscription(env, purchaseToken))
  await persist(env, ctx, owner.uid, purchaseToken, verification)
  return verification
}

/** Cron diario: refresca las compras que vencen en las próximas 48 h o vencieron hace poco. */
export async function refreshExpiringPlayPurchases(env: Env, nowMs = Date.now()): Promise<{ refreshed: number }> {
  if (!playServiceAccount(env) || !firestoreServiceAccount(env)) return { refreshed: 0 }
  const ctx = await fsCtx(env)
  const from = new Date(nowMs - 3 * 86400000).toISOString()
  const to = new Date(nowMs + 2 * 86400000).toISOString()
  const res = await fetch(`${ctx.base}:runQuery`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${ctx.token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      structuredQuery: {
        from: [{ collectionId: 'playPurchases' }],
        where: {
          compositeFilter: {
            op: 'AND',
            filters: [
              { fieldFilter: { field: { fieldPath: 'premiumUntil' }, op: 'GREATER_THAN_OR_EQUAL', value: { timestampValue: from } } },
              { fieldFilter: { field: { fieldPath: 'premiumUntil' }, op: 'LESS_THAN_OR_EQUAL', value: { timestampValue: to } } },
            ],
          },
        },
        limit: 200,
      },
    }),
  })
  if (!res.ok) return { refreshed: 0 }
  const rows = (await res.json()) as Array<{ document?: { fields?: Record<string, { stringValue?: string }> } }>
  let refreshed = 0
  for (const row of rows) {
    const token = row.document?.fields?.purchaseToken?.stringValue
    if (!token) continue
    try {
      await refreshKnownPlayPurchase(env, token)
      refreshed += 1
    } catch (err) {
      console.warn('[play cron] refresh failed', { errorName: err instanceof Error ? err.name : 'UnknownError' })
    }
  }
  return { refreshed }
}

function errorResponse(err: unknown): Response {
  if (err instanceof PlayBillingError) return json({ error: err.message, code: err.code }, err.status)
  console.error('[play] failed', { errorName: err instanceof Error ? err.name : 'UnknownError' })
  return json({ error: 'No se pudo comprobar la compra.', code: 'play_failed' }, 500)
}

/** POST /play/verify — body { purchaseToken }. */
export async function handlePlayVerify(request: Request, env: Env, uid: string): Promise<Response> {
  let body: { purchaseToken?: unknown; locale?: unknown } = {}
  try {
    body = (await request.json()) as { purchaseToken?: unknown; locale?: unknown }
  } catch {
    /* vacío */
  }
  try {
    const v = await verifyAndStorePlayPurchase(env, uid, String(body.purchaseToken ?? ''))
    return json({ ok: true, plan: v.entitled ? 'premium' : 'free', premiumUntil: v.premiumUntil, state: v.state })
  } catch (err) {
    return errorResponse(err)
  }
}

// --- Notificaciones en tiempo real (RTDN) y alertas (A05) -------------------------

/** Tipos de subscriptionNotification que significan «hay un periodo pagado». */
export const RTDN_PAID_TYPES = new Set([
  1, // SUBSCRIPTION_RECOVERED
  2, // SUBSCRIPTION_RENEWED
  4, // SUBSCRIPTION_PURCHASED
  7, // SUBSCRIPTION_RESTARTED
])

export type RtdnEvent =
  | { kind: 'test' }
  | { kind: 'subscription'; purchaseToken: string; notificationType: number; productId: string }
  | { kind: 'oneTime'; purchaseToken: string; notificationType: number; productId: string }
  | { kind: 'voided'; purchaseToken: string; productType: number; orderId: string }
  | { kind: 'ignored'; reason: string }

/** Decodifica el push de Pub/Sub (DeveloperNotification en base64). Puro, sin red. */
export function parseRtdn(push: unknown): RtdnEvent {
  const data = (push as { message?: { data?: unknown } } | null)?.message?.data
  if (typeof data !== 'string' || !data) return { kind: 'ignored', reason: 'no_data' }
  let n: Record<string, any>
  try {
    n = JSON.parse(atob(data))
  } catch {
    return { kind: 'ignored', reason: 'bad_json' }
  }
  if (!n || n.packageName !== PLAY_PACKAGE_NAME) return { kind: 'ignored', reason: 'other_package' }
  if (n.testNotification) return { kind: 'test' }
  const token = (v: unknown) => (typeof v === 'string' && v.length > 0 && v.length <= 4096 ? v : '')
  if (n.subscriptionNotification) {
    const s = n.subscriptionNotification
    const purchaseToken = token(s.purchaseToken)
    if (!purchaseToken) return { kind: 'ignored', reason: 'no_token' }
    return {
      kind: 'subscription',
      purchaseToken,
      notificationType: Number(s.notificationType) || 0,
      productId: String(s.subscriptionId || ''),
    }
  }
  if (n.oneTimeProductNotification) {
    const o = n.oneTimeProductNotification
    const purchaseToken = token(o.purchaseToken)
    if (!purchaseToken) return { kind: 'ignored', reason: 'no_token' }
    return { kind: 'oneTime', purchaseToken, notificationType: Number(o.notificationType) || 0, productId: String(o.sku || '') }
  }
  if (n.voidedPurchaseNotification) {
    const v = n.voidedPurchaseNotification
    const purchaseToken = token(v.purchaseToken)
    if (!purchaseToken) return { kind: 'ignored', reason: 'no_token' }
    return { kind: 'voided', purchaseToken, productType: Number(v.productType) || 0, orderId: String(v.orderId || '').slice(0, 64) }
  }
  return { kind: 'ignored', reason: 'unknown_type' }
}

export type UnverifiedReason = 'not_linked' | 'refresh_failed' | 'gift_voided'

/**
 * Apunta una compra que Play ha cobrado y el Worker no ha podido ligar a una cuenta
 * (la app no llamó a /play/verify, falló la API…). El cron avisa si sigue así.
 * Solo crea el documento si no existe (precondición), para conservar firstSeenAt.
 */
async function recordUnverified(
  ctx: FsCtx,
  purchaseToken: string,
  info: { productId: string; notificationType: number; reason: UnverifiedReason },
  now = new Date(),
): Promise<void> {
  const key = await tokenKey(purchaseToken)
  const res = await fetch(`${ctx.base}:commit`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${ctx.token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      writes: [
        {
          update: {
            name: `projects/${ctx.projectId}/databases/(default)/documents/playUnverified/${key}`,
            fields: {
              tokenKey: { stringValue: key },
              productId: { stringValue: info.productId.slice(0, 64) },
              notificationType: { integerValue: String(info.notificationType) },
              reason: { stringValue: info.reason },
              status: { stringValue: 'pending' },
              firstSeenAt: { timestampValue: now.toISOString() },
            },
          },
          currentDocument: { exists: false },
        },
      ],
    }),
  })
  // 409/400 FAILED_PRECONDITION = ya estaba apuntada: correcto.
  if (!res.ok && res.status !== 409 && res.status !== 400) {
    console.warn('[play rtdn] unverified not recorded', { status: res.status })
  }
}

async function recordRtdnTest(ctx: FsCtx, now = new Date()): Promise<void> {
  await fetch(`${ctx.base}:commit`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${ctx.token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      writes: [
        {
          update: {
            name: `projects/${ctx.projectId}/databases/(default)/documents/playUnverified/_rtdn_test`,
            fields: { status: { stringValue: 'test' }, lastTestAt: { timestampValue: now.toISOString() } },
          },
        },
      ],
    }),
  }).catch(() => undefined)
}

/** Procesa un evento RTDN ya decodificado. Exportado para tests. */
export async function processRtdnEvent(env: Env, event: RtdnEvent): Promise<string> {
  if (event.kind === 'ignored') return `ignored:${event.reason}`
  const ctx = await fsCtx(env)
  if (event.kind === 'test') {
    await recordRtdnTest(ctx)
    return 'test'
  }
  if (event.kind === 'oneTime') {
    // El regalo se canjea por /play/gift desde la app; aquí no hay nada que refrescar.
    return 'one_time'
  }
  if (event.kind === 'voided') {
    if (event.productType === 2) {
      // Regalo reembolsado o anulado: el código ya emitido sigue vivo; que lo revise una persona.
      await recordUnverified(ctx, event.purchaseToken, { productId: PLAY_GIFT_PRODUCT_ID, notificationType: 0, reason: 'gift_voided' })
      return 'gift_voided'
    }
    // Suscripción anulada: Play la devuelve sin acceso y persist() baja el plan.
    const v = await refreshKnownPlayPurchase(env, event.purchaseToken).catch(() => null)
    return v ? 'voided_refreshed' : 'voided_unknown'
  }
  try {
    const v = await refreshKnownPlayPurchase(env, event.purchaseToken)
    if (v) return 'refreshed'
    if (RTDN_PAID_TYPES.has(event.notificationType)) {
      await recordUnverified(ctx, event.purchaseToken, {
        productId: event.productId,
        notificationType: event.notificationType,
        reason: 'not_linked',
      })
      return 'not_linked'
    }
    return 'unknown_token'
  } catch (err) {
    console.warn('[play rtdn] refresh failed', { errorName: err instanceof Error ? err.name : 'UnknownError' })
    await recordUnverified(ctx, event.purchaseToken, {
      productId: event.productId,
      notificationType: event.notificationType,
      reason: 'refresh_failed',
    })
    return 'refresh_failed'
  }
}

/**
 * POST /play/rtdn?token=… — push de Pub/Sub con las notificaciones de Play.
 * Siempre responde 200 salvo token incorrecto, para que Pub/Sub no reintente en bucle.
 */
export async function handlePlayRtdn(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url)
  if (!env.PLAY_RTDN_TOKEN || url.searchParams.get('token') !== env.PLAY_RTDN_TOKEN) {
    return json({ error: 'forbidden' }, 403)
  }
  let result = 'ignored'
  try {
    result = await processRtdnEvent(env, parseRtdn(await request.json()))
  } catch (err) {
    console.warn('[play rtdn] ignored', { errorName: err instanceof Error ? err.name : 'UnknownError' })
  }
  console.log('[play rtdn]', result)
  return json({ ok: true })
}

/** Minutos que se da a la app para llamar a /play/verify antes de avisar. */
export const UNVERIFIED_GRACE_MINUTES = 30
/** Pocas filas por ejecución: el cron comparte el cupo de 50 subpeticiones. */
export const UNVERIFIED_ROWS_PER_RUN = 3
const DEFAULT_ALERT_EMAIL = 'soporte@pedalmap.es'

export function unverifiedAlertEmail(
  to: string,
  rows: Array<{ tokenKey: string; productId: string; reason: string; firstSeenAt: string; notificationType: number }>,
): { to: string; subject: string; text: string } {
  const why: Record<string, string> = {
    not_linked: 'Play la cobró, pero la app no la ha verificado (no está ligada a ninguna cuenta).',
    refresh_failed: 'No se pudo consultar a Google Play al recibir la notificación.',
    gift_voided: 'Tarjeta regalo reembolsada o anulada en Play: el código emitido sigue activo.',
  }
  const lines = rows.map(
    (r) => `- ${r.productId || '(producto desconocido)'} · ${why[r.reason] ?? r.reason} · desde ${r.firstSeenAt} · tipo ${r.notificationType} · clave ${r.tokenKey}`,
  )
  return {
    to,
    subject: `PedalMap · ${rows.length} compra(s) de Google Play sin verificar`,
    text: [
      'Aviso automático del Worker (A05).',
      '',
      ...lines,
      '',
      'Qué hacer: busca el pedido en Play Console → Gestión de pedidos. Si es de un usuario real, pídele que abra la app con su cuenta (la app re-sincroniza la compra al abrirse); si no aparece en 3 días, reembólsalo.',
      'La clave es sha256(purchaseToken) y coincide con el documento playUnverified/<clave> de Firestore.',
    ].join('\n'),
  }
}

/**
 * Cron: compras apuntadas en playUnverified hace más de UNVERIFIED_GRACE_MINUTES. Si ya se
 * ligaron (playPurchases existe) se marcan «resolved»; si no, un único email y «alerted».
 */
export async function alertUnverifiedPlayPurchases(
  env: Env,
  nowMs = Date.now(),
): Promise<{ checked: number; alerted: number; resolved: number; skipped?: string }> {
  if (!env.PLAY_RTDN_TOKEN) return { checked: 0, alerted: 0, resolved: 0, skipped: 'rtdn_not_configured' }
  if (!firestoreServiceAccount(env)) return { checked: 0, alerted: 0, resolved: 0, skipped: 'no_service_account' }
  const ctx = await fsCtx(env)
  const res = await fetch(`${ctx.base}:runQuery`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${ctx.token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      structuredQuery: {
        from: [{ collectionId: 'playUnverified' }],
        where: { fieldFilter: { field: { fieldPath: 'status' }, op: 'EQUAL', value: { stringValue: 'pending' } } },
        limit: UNVERIFIED_ROWS_PER_RUN,
      },
    }),
  })
  if (!res.ok) return { checked: 0, alerted: 0, resolved: 0, skipped: 'query_failed' }
  type F = Record<string, { stringValue?: string; integerValue?: string; timestampValue?: string }>
  const docs = ((await res.json()) as Array<{ document?: { name?: string; fields?: F } }>)
    .map((r) => r.document)
    .filter((d): d is { name: string; fields: F } => Boolean(d?.name && d.fields))
  const due = docs.filter((d) => {
    const seen = Date.parse(d.fields.firstSeenAt?.timestampValue || '')
    return Number.isFinite(seen) && nowMs - seen >= UNVERIFIED_GRACE_MINUTES * 60000
  })
  const toAlert: Array<{ name: string; row: Parameters<typeof unverifiedAlertEmail>[1][number] }> = []
  const resolved: string[] = []
  for (const d of due) {
    const key = d.fields.tokenKey?.stringValue || ''
    const reason = d.fields.reason?.stringValue || ''
    const linked = reason !== 'gift_voided' && key ? await readPlayIndex(ctx, key).catch(() => null) : null
    if (linked?.uid) {
      resolved.push(d.name)
      continue
    }
    toAlert.push({
      name: d.name,
      row: {
        tokenKey: key,
        productId: d.fields.productId?.stringValue || '',
        reason,
        firstSeenAt: d.fields.firstSeenAt?.timestampValue || '',
        notificationType: Number(d.fields.notificationType?.integerValue ?? 0),
      },
    })
  }
  let alerted = 0
  if (toAlert.length) {
    const to = (env.PLAY_ALERT_EMAIL || DEFAULT_ALERT_EMAIL).trim()
    try {
      const r = await sendMail(env, unverifiedAlertEmail(to, toAlert.map((a) => a.row)))
      if (r?.sent) alerted = toAlert.length
    } catch {
      console.warn('[play alert] email failed')
    }
  }
  const marks = [
    ...resolved.map((name) => ({ name, status: 'resolved' })),
    ...(alerted ? toAlert.map((a) => ({ name: a.name, status: 'alerted' })) : []),
  ]
  if (marks.length) {
    const at = new Date(nowMs).toISOString()
    await fetch(`${ctx.base}:commit`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${ctx.token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        writes: marks.map((m) => ({
          update: { name: m.name, fields: { status: { stringValue: m.status }, handledAt: { timestampValue: at } } },
          updateMask: { fieldPaths: ['status', 'handledAt'] },
        })),
      }),
    }).catch(() => undefined)
  }
  return { checked: due.length, alerted, resolved: resolved.length }
}

// --- Tarjeta regalo (compra única) ------------------------------------------------

type PlayProductPurchase = {
  purchaseState?: number
  consumptionState?: number
  orderId?: string
  obfuscatedExternalAccountId?: string
}

/**
 * Verifica la compra única del regalo, emite el código (idempotente por token),
 * la consume para que se pueda volver a comprar y manda el código por email.
 */
export async function issuePlayGiftCard(
  env: Env,
  uid: string,
  email: string | null,
  purchaseToken: string,
  locale?: string,
): Promise<{ code: string; created: boolean }> {
  if (!isGiftCardsEnabled(env)) throw new PlayBillingError('La tarjeta regalo no está disponible.', 'not_configured', 404)
  if (!purchaseToken || purchaseToken.length > 4096) throw new PlayBillingError('Compra no válida.', 'invalid_token')
  const token = await publisherToken(env)
  const url = `${PUBLISHER_BASE}/purchases/products/${PLAY_GIFT_PRODUCT_ID}/tokens/${encodeURIComponent(purchaseToken)}`
  const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } })
  if (res.status === 400 || res.status === 404 || res.status === 410) {
    throw new PlayBillingError('La compra de Google Play no es válida.', 'invalid_token')
  }
  if (!res.ok) throw new PlayBillingError(`Google Play no responde (${res.status}).`, 'play_api_error', 502)
  const purchase = (await res.json()) as PlayProductPurchase
  if (purchase.purchaseState !== 0) {
    throw new PlayBillingError('El pago aún no se ha completado.', 'invalid_token', 409)
  }
  const expected = await obfuscatedAccountIdFor(uid)
  if (purchase.obfuscatedExternalAccountId && purchase.obfuscatedExternalAccountId !== expected) {
    throw new PlayBillingError('Esta compra pertenece a otra cuenta de PedalMap.', 'account_mismatch', 403)
  }
  const issued = await issueGiftCardForSession(env, {
    sessionId: `play_${await tokenKey(purchaseToken)}`,
    buyerUid: uid,
  })
  if (purchase.consumptionState !== 1) {
    const consume = await fetch(`${url}:consume`, { method: 'POST', headers: { Authorization: `Bearer ${token}` } })
    if (!consume.ok) console.warn('[play gift] consume failed', { status: consume.status })
  }
  if (issued.created && email) {
    try {
      await sendMail(env, giftCodeEmail({ to: email, code: issued.code, appUrl: env.APP_URL || 'https://pedalmap.es', locale }))
    } catch {
      console.warn('[play gift] code email failed')
    }
  }
  return issued
}

/** POST /play/gift — body { purchaseToken } → { giftCode }. */
export async function handlePlayGift(request: Request, env: Env, uid: string, email: string | null): Promise<Response> {
  let body: { purchaseToken?: unknown; locale?: unknown } = {}
  try {
    body = (await request.json()) as { purchaseToken?: unknown; locale?: unknown }
  } catch {
    /* vacío */
  }
  try {
    const issued = await issuePlayGiftCard(env, uid, email, String(body.purchaseToken ?? ''), typeof body.locale === 'string' ? body.locale : undefined)
    return json({ ok: true, giftCode: issued.code, durationDays: GIFT_DURATION_DAYS }, 200, { 'Cache-Control': 'no-store' })
  } catch (err) {
    return errorResponse(err)
  }
}
