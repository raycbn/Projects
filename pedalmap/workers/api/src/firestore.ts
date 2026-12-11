import type { Env } from './types'

type ServiceAccount = {
  client_email: string
  private_key: string
  project_id?: string
  token_uri?: string
}

type FirestoreValue =
  | { stringValue: string }
  | { integerValue: string }
  | { doubleValue: number }
  | { booleanValue: boolean }
  | { timestampValue: string }
  | { mapValue: { fields: Record<string, unknown> } }
  | { arrayValue: { values: unknown[] } }
  | { nullValue: 'NULL_VALUE' }
  | { geoPointValue: { latitude: number; longitude: number } }
  | { referenceValue: string }

function pemToArrayBuffer(pem: string): ArrayBuffer {
  const b64 = pem
    .replace(/-----BEGIN PRIVATE KEY-----/, '')
    .replace(/-----END PRIVATE KEY-----/, '')
    .replace(/\s+/g, '')
  const raw = atob(b64)
  const buf = new Uint8Array(raw.length)
  for (let i = 0; i < raw.length; i += 1) buf[i] = raw.charCodeAt(i)
  return buf.buffer
}

function base64url(data: ArrayBuffer | string): string {
  const bytes =
    typeof data === 'string' ? new TextEncoder().encode(data) : new Uint8Array(data)
  let str = ''
  for (const b of bytes) str += String.fromCharCode(b)
  return btoa(str).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

export async function getAccessToken(
  sa: ServiceAccount,
  scope = 'https://www.googleapis.com/auth/datastore',
): Promise<string> {
  const now = Math.floor(Date.now() / 1000)
  const header = { alg: 'RS256', typ: 'JWT' }
  const claim = {
    iss: sa.client_email,
    scope,
    aud: sa.token_uri || 'https://oauth2.googleapis.com/token',
    iat: now,
    exp: now + 3600,
  }
  const unsigned = `${base64url(JSON.stringify(header))}.${base64url(JSON.stringify(claim))}`
  const key = await crypto.subtle.importKey(
    'pkcs8',
    pemToArrayBuffer(sa.private_key),
    { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
    false,
    ['sign'],
  )
  const signature = await crypto.subtle.sign(
    'RSASSA-PKCS1-v1_5',
    key,
    new TextEncoder().encode(unsigned),
  )
  const jwt = `${unsigned}.${base64url(signature)}`
  const body = new URLSearchParams({
    grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
    assertion: jwt,
  })
  const res = await fetch(sa.token_uri || 'https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body,
  })
  const json = (await res.json()) as { access_token?: string; error?: string }
  if (!res.ok || !json.access_token) {
    throw new Error(`Service account token failed: ${json.error || res.status}`)
  }
  return json.access_token
}

export function parseServiceAccount(env: Env): ServiceAccount | null {
  if (!env.FIREBASE_SERVICE_ACCOUNT) return null
  try {
    return JSON.parse(env.FIREBASE_SERVICE_ACCOUNT) as ServiceAccount
  } catch {
    throw new Error('FIREBASE_SERVICE_ACCOUNT is not valid JSON')
  }
}

/** Patch Firestore docs via REST (no Cloud Functions / no Blaze). */
export async function upsertSubscriptionAndPlan(
  env: Env,
  input: {
    // When supplied by the webhook, bind the write to the subscription record
    // version used to calculate the product-side merge.
    expectedExistingUpdateTime?: string | null
    uid: string
    plan: 'free' | 'premium'
    status: string
    clearStripeCustomerId?: boolean
    stripeCustomerId?: string
    stripeSubscriptionId?: string
    product?: 'solo' | 'grupeta'
    soloSubscriptionId?: string
    soloStatus?: string
    grupetaSubscriptionId?: string
    grupetaStatus?: string
    annualTrialUsed?: boolean
  },
): Promise<void> {
  const sa = parseServiceAccount(env)
  if (!sa) {
    console.warn('[firestore] FIREBASE_SERVICE_ACCOUNT missing — webhook verified but not persisted')
    return
  }
  const projectId = sa.project_id || env.FIREBASE_PROJECT_ID
  const token = await getAccessToken(sa)
  const now = new Date().toISOString()

  // Preserve existing customer id / product sides when not provided (avoid wipe on revoke).
  const existing = await adminGetDocument(projectId, token, `subscriptions/${input.uid}`)
  if (input.expectedExistingUpdateTime !== undefined) {
    const actualUpdateTime =
      typeof existing?.updateTime === 'string' ? existing.updateTime : null
    if (actualUpdateTime !== input.expectedExistingUpdateTime) {
      throw new Error('Subscription changed concurrently; retry webhook')
    }
  }
  const prevCustomer =
    fieldString(existing, 'stripeCustomerId') || undefined
  const customerId = input.clearStripeCustomerId ? undefined : (input.stripeCustomerId || prevCustomer)

  const masks = [
    'userId',
    'status',
    'plan',
    'updatedAt',
    'stripeCustomerId',
    'stripeSubscriptionId',
    'product',
    'soloSubscriptionId',
    'soloStatus',
    'grupetaSubscriptionId',
    'grupetaStatus',
    'annualTrialUsed',
  ]
  const subPrecondition =
    typeof existing?.updateTime === 'string'
      ? `&currentDocument.updateTime=${encodeURIComponent(existing.updateTime)}`
      : '&currentDocument.exists=false'
  const subUrl = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/subscriptions/${input.uid}?${masks
    .map((p) => `updateMask.fieldPaths=${encodeURIComponent(p)}`)
    .join('&')}${subPrecondition}`

  const prevSoloId = fieldString(existing, 'soloSubscriptionId') || undefined
  const prevSoloStatus = fieldString(existing, 'soloStatus') || undefined
  const prevGrupetaId = fieldString(existing, 'grupetaSubscriptionId') || undefined
  const prevGrupetaStatus = fieldString(existing, 'grupetaStatus') || undefined
  const prevTrial = (existing?.fields as Record<string, { booleanValue?: boolean }> | undefined)
    ?.annualTrialUsed?.booleanValue

  const subBody = {
    fields: {
      userId: { stringValue: input.uid },
      status: { stringValue: input.status },
      plan: { stringValue: input.plan },
      ...(customerId ? { stripeCustomerId: { stringValue: customerId } } : {}),
      ...(input.stripeSubscriptionId
        ? { stripeSubscriptionId: { stringValue: input.stripeSubscriptionId } }
        : {}),
      ...(input.product ? { product: { stringValue: input.product } } : {}),
      ...((input.soloSubscriptionId ?? prevSoloId)
        ? { soloSubscriptionId: { stringValue: (input.soloSubscriptionId ?? prevSoloId)! } }
        : {}),
      ...((input.soloStatus ?? prevSoloStatus)
        ? { soloStatus: { stringValue: (input.soloStatus ?? prevSoloStatus)! } }
        : {}),
      ...((input.grupetaSubscriptionId ?? prevGrupetaId)
        ? {
            grupetaSubscriptionId: {
              stringValue: (input.grupetaSubscriptionId ?? prevGrupetaId)!,
            },
          }
        : {}),
      ...((input.grupetaStatus ?? prevGrupetaStatus)
        ? { grupetaStatus: { stringValue: (input.grupetaStatus ?? prevGrupetaStatus)! } }
        : {}),
      annualTrialUsed: {
        booleanValue: Boolean(input.annualTrialUsed ?? prevTrial ?? false),
      },
      updatedAt: { timestampValue: now },
    },
  }

  const userBody = {
    fields: {
      plan: { stringValue: input.plan },
      updatedAt: { timestampValue: now },
    },
  }

  const subRes = await fetch(subUrl, {
    method: 'PATCH',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(subBody),
  })
  if (!subRes.ok) {
    const t = await subRes.text()
    throw new Error(`subscriptions write failed: ${subRes.status} ${t.slice(0, 300)}`)
  }

  // Update the profile plan only after the authoritative subscription document
  // write succeeds, using a fresh CAS precondition to prevent lost updates.
  const userDoc = await adminGetDocument(projectId, token, `users/${input.uid}`)
  const userPrecondition =
    typeof userDoc?.updateTime === 'string'
      ? `&currentDocument.updateTime=${encodeURIComponent(userDoc.updateTime)}`
      : '&currentDocument.exists=false'
  const userUrl = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/users/${input.uid}?updateMask.fieldPaths=plan&updateMask.fieldPaths=updatedAt${userPrecondition}`
  const userRes = await fetch(userUrl, {
    method: 'PATCH',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(userBody),
  })
  if (!userRes.ok) {
    const t = await userRes.text()
    throw new Error(`users.plan write failed: ${userRes.status} ${t.slice(0, 300)}`)
  }
}

export async function readSubscriptionCustomerId(
  env: Env,
  uid: string,
): Promise<string | undefined> {
  const sa = parseServiceAccount(env)
  if (!sa) return undefined
  const projectId = sa.project_id || env.FIREBASE_PROJECT_ID
  const token = await getAccessToken(sa)
  const url = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/subscriptions/${uid}`
  const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } })
  if (!res.ok) return undefined
  const json = (await res.json()) as {
    fields?: { stripeCustomerId?: { stringValue?: string } }
  }
  return json.fields?.stripeCustomerId?.stringValue
}

export type UserEntitlements = {
  plan: 'free' | 'premium'
  routesSaved: number
  routesCreatedThisMonth: number
  monthKey: string
  freeGpxWeekKey?: string
  freeGpxUsedThisWeek?: number
  anonymousRoutesCreated?: number
  freeCircularUsedThisMonth?: number
}

/** Error thrown when quota check cannot be performed reliably (server-side failure). */
export class QuotaUnavailableError extends Error {
  constructor(message = 'Quota check unavailable') {
    super(message)
    this.name = 'QuotaUnavailableError'
  }
}

export class QuotaLimitReachedError extends Error {
  constructor(
    readonly code:
      | 'create_limit'
      | 'anonymous_limit_reached'
      | 'guest_identity_limit_reached'
      | 'free_circular_limit',
    message: string,
  ) {
    super(message)
    this.name = 'QuotaLimitReachedError'
  }
}

export const FREE_MAX_ROUTES_CREATED_PER_MONTH = 15
export const FREE_GPX_PER_WEEK = 1
export const FREE_MAX_CIRCULAR_PER_MONTH = 1
export const FREE_MAX_ACTIVE_PREFERENCES = 2
export const FREE_MAX_WIND_ALERT_ROUTES = 1

/**
 * Bind one anonymous Firebase identity to a pseudonymous public-IP marker for
 * the current UTC month. This deters incognito resets; it is not proof of a
 * person's identity, and registered accounts are not subject to this gate.
 */
export async function ensureAnonymousIdentityForIp(
  env: Env,
  uid: string,
  clientIp: string | null,
): Promise<void> {
  const ip = clientIp?.trim()
  if (!ip || ip === 'unknown') {
    throw new QuotaUnavailableError('Anonymous identity cannot be checked without a trusted client IP')
  }

  let sa: ServiceAccount | null
  try {
    sa = parseServiceAccount(env)
  } catch {
    throw new QuotaUnavailableError('Guest quota service-account configuration is invalid')
  }
  if (!sa) throw new QuotaUnavailableError('Guest quota service account is not configured')

  const secret = env.GUEST_QUOTA_HMAC_SECRET?.trim() || sa.private_key
  if (!secret || secret.length < 32) {
    throw new QuotaUnavailableError('Guest quota HMAC secret is missing or too short')
  }

  const projectId = sa.project_id || env.FIREBASE_PROJECT_ID
  let token: string
  try {
    token = await getAccessToken(sa)
  } catch {
    throw new QuotaUnavailableError('Guest quota service authentication failed')
  }

  const hmacHex = async (value: string): Promise<string> => {
    const key = await crypto.subtle.importKey(
      'raw',
      new TextEncoder().encode(secret),
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['sign'],
    )
    const signature = await crypto.subtle.sign(
      'HMAC',
      key,
      new TextEncoder().encode(value),
    )
    return Array.from(new Uint8Array(signature), (byte) => byte.toString(16).padStart(2, '0')).join('')
  }

  let ipHash: string
  let uidHash: string
  try {
    ;[ipHash, uidHash] = await Promise.all([
      hmacHex(`guest-ip:${ip}`),
      hmacHex(`guest-uid:${uid}`),
    ])
  } catch {
    throw new QuotaUnavailableError('Guest quota pseudonym could not be created')
  }

  const monthKey = utcMonthKey()
  const markerPath = `guestIdentityLimits/${monthKey}_${ipHash}`
  const readMarker = async () => {
    try {
      return await adminGetDocument(projectId, token, markerPath)
    } catch {
      throw new QuotaUnavailableError('Guest identity marker read failed')
    }
  }
  const checkExisting = (doc: Record<string, unknown> | null): boolean => {
    if (!doc) return false
    const fields = doc.fields as Record<string, { stringValue?: string }> | undefined
    const storedUidHash = fields?.identityHash?.stringValue
    if (!storedUidHash) {
      throw new QuotaUnavailableError('Guest identity marker is missing its identity hash')
    }
    if (storedUidHash !== uidHash) {
      throw new QuotaLimitReachedError(
        'guest_identity_limit_reached',
        'Este navegador o red ya ha usado la prueba de invitado este mes. Crea una cuenta gratis para continuar.',
      )
    }
    return true
  }

  if (checkExisting(await readMarker())) return

  const now = new Date()
  const expiresAt = new Date(now.getTime() + 45 * 24 * 60 * 60 * 1000).toISOString()
  const markerUrl =
    `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/${markerPath}?currentDocument.exists=false`
  let writeResponse: Response
  try {
    writeResponse = await fetch(markerUrl, {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        fields: {
          monthKey: { stringValue: monthKey },
          identityHash: { stringValue: uidHash },
          createdAt: { timestampValue: now.toISOString() },
          expiresAt: { timestampValue: expiresAt },
        },
      }),
    })
  } catch {
    throw new QuotaUnavailableError('Guest identity marker write failed')
  }
  if (writeResponse.ok) return

  // Another anonymous UID may have claimed this IP concurrently. Re-read to
  // distinguish that conflict from a transient Firestore outage.
  const racedDoc = await readMarker()
  if (checkExisting(racedDoc)) return
  throw new QuotaUnavailableError('Guest identity marker could not be reserved')
}

/**
 * Spark-compatible retention fallback for projects where Firestore TTL cannot be enabled.
 * It removes a bounded batch of expired pseudonymous guest markers on the existing daily
 * Worker cron. No raw client IP is stored or queried.
 */
export async function cleanupExpiredGuestIdentityMarkers(
  env: Env,
  limit = 100,
): Promise<number> {
  const sa = parseServiceAccount(env)
  if (!sa) throw new Error('Guest marker cleanup service account is not configured')
  const projectId = sa.project_id || env.FIREBASE_PROJECT_ID
  if (!projectId) throw new Error('Guest marker cleanup project ID is not configured')
  const token = await getAccessToken(sa)
  const now = new Date()
  const cutoff = now.toISOString()
  const boundedLimit = Math.max(1, Math.min(500, Math.trunc(limit) || 100))
  const queryUrl =
    `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents:runQuery`
  const queryResponse = await fetch(queryUrl, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      structuredQuery: {
        from: [{ collectionId: 'guestIdentityLimits' }],
        where: {
          fieldFilter: {
            field: { fieldPath: 'expiresAt' },
            op: 'LESS_THAN',
            value: { timestampValue: cutoff },
          },
        },
        orderBy: [{ field: { fieldPath: 'expiresAt' }, direction: 'ASCENDING' }],
        limit: boundedLimit,
      },
    }),
  })
  if (!queryResponse.ok) {
    throw new Error(`Guest marker cleanup query failed with HTTP ${queryResponse.status}`)
  }

  const rows = (await queryResponse.json()) as Array<{
    document?: {
      name?: string
      fields?: Record<string, { timestampValue?: string }>
    }
  }>
  const documentPrefix =
    `projects/${projectId}/databases/(default)/documents/guestIdentityLimits/`
  let deleted = 0
  for (const row of rows) {
    const document = row.document
    const name = document?.name
    if (!name || !name.startsWith(documentPrefix)) continue
    const expiresAt = document?.fields?.expiresAt?.timestampValue
    const expiresMs = expiresAt ? Date.parse(expiresAt) : Number.NaN
    // Do not delete malformed markers or any document whose expiry is still in the future.
    if (!Number.isFinite(expiresMs) || expiresMs >= now.getTime()) continue

    const deleteResponse = await fetch(`https://firestore.googleapis.com/v1/${name}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    })
    if (deleteResponse.ok || deleteResponse.status === 404) deleted += 1
    else {
      throw new Error(`Guest marker cleanup delete failed with HTTP ${deleteResponse.status}`)
    }
  }
  return deleted
}

export function utcMonthKey(d = new Date()): string {
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`
}

/** ISO week key like 2026-W33 (UTC) — mirrors client freemium.isoWeekKey. */
export function isoWeekKey(d = new Date()): string {
  const date = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()))
  date.setUTCDate(date.getUTCDate() + 4 - (date.getUTCDay() || 7))
  const yearStart = new Date(Date.UTC(date.getUTCFullYear(), 0, 1))
  const week = Math.ceil(((date.getTime() - yearStart.getTime()) / 86400000 + 1) / 7)
  return `${date.getUTCFullYear()}-W${String(week).padStart(2, '0')}`
}

/** Read users/{uid}.plan + usage via Admin REST. Throws QuotaUnavailableError if cannot read reliably. */
export async function readUserEntitlements(
  env: Env,
  uid: string,
): Promise<UserEntitlements> {
  let sa: ServiceAccount | null
  try {
    sa = parseServiceAccount(env)
  } catch {
    throw new QuotaUnavailableError('Service account configuration is invalid')
  }
  if (!sa) {
    throw new QuotaUnavailableError('Service account not configured')
  }
  const projectId = sa.project_id || env.FIREBASE_PROJECT_ID
  let token: string
  try {
    token = await getAccessToken(sa)
  } catch {
    throw new QuotaUnavailableError('Service account authentication failed')
  }
  const url = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/users/${uid}`
  let res: Response
  try {
    res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } })
  } catch {
    throw new QuotaUnavailableError('Firestore entitlement read failed')
  }
  const nowKey = utcMonthKey()
  if (res.status === 404) {
    return {
      plan: 'free',
      routesSaved: 0,
      routesCreatedThisMonth: 0,
      monthKey: nowKey,
      freeGpxWeekKey: isoWeekKey(),
      freeGpxUsedThisWeek: 0,
      anonymousRoutesCreated: 0,
    }
  }
  if (!res.ok) {
    throw new QuotaUnavailableError(`Firestore read failed: ${res.status}`)
  }
  let json: {
    fields?: {
      plan?: { stringValue?: string }
      usage?: {
        mapValue?: {
          fields?: {
            routesSaved?: { integerValue?: string; doubleValue?: number }
            routesCreatedThisMonth?: { integerValue?: string; doubleValue?: number }
            monthKey?: { stringValue?: string }
            freeGpxWeekKey?: { stringValue?: string }
            freeGpxUsedThisWeek?: { integerValue?: string; doubleValue?: number }
            freeCircularUsedThisMonth?: { integerValue?: string; doubleValue?: number }
            anonymousRoutesCreated?: { integerValue?: string; doubleValue?: number }
          }
        }
      }
    }
  }
  try {
    json = (await res.json()) as typeof json
  } catch {
    throw new QuotaUnavailableError('Firestore entitlement response was invalid')
  }
  const planRaw = json.fields?.plan?.stringValue
  const plan: 'free' | 'premium' = planRaw === 'premium' ? 'premium' : 'free'
  const usageFields = json.fields?.usage?.mapValue?.fields
  const savedField = usageFields?.routesSaved
  const routesSaved = Number(savedField?.integerValue ?? savedField?.doubleValue ?? 0) || 0
  const storedMonth = usageFields?.monthKey?.stringValue || nowKey
  const rawCreated =
    Number(
      usageFields?.routesCreatedThisMonth?.integerValue ??
        usageFields?.routesCreatedThisMonth?.doubleValue ??
        0,
    ) || 0
  // Stale monthKey → effective creates for the current UTC month are 0.
  const routesCreatedThisMonth = storedMonth === nowKey ? rawCreated : 0
  const freeGpxWeekKey = usageFields?.freeGpxWeekKey?.stringValue
  const freeGpxUsedThisWeek =
    Number(
      usageFields?.freeGpxUsedThisWeek?.integerValue ??
        usageFields?.freeGpxUsedThisWeek?.doubleValue ??
        0,
    ) || 0
  const freeCircularUsedThisMonth =
    Number(
      usageFields?.freeCircularUsedThisMonth?.integerValue ??
        usageFields?.freeCircularUsedThisMonth?.doubleValue ??
        0,
    ) || 0
  return {
    plan,
    routesSaved,
    routesCreatedThisMonth,
    monthKey: storedMonth,
    freeGpxWeekKey,
    freeGpxUsedThisWeek,
    freeCircularUsedThisMonth,
    anonymousRoutesCreated: Number(
      usageFields?.anonymousRoutesCreated?.integerValue ??
        usageFields?.anonymousRoutesCreated?.doubleValue ??
        0,
    ) || 0,
  }
}
export async function readRouteOwnerBrief(
  env: Env,
  routeId: string,
): Promise<{ userId: string; title: string; shareSlug: string | null; isPublic: boolean } | null> {
  const sa = parseServiceAccount(env)
  if (!sa) return null
  const projectId = sa.project_id || env.FIREBASE_PROJECT_ID
  const token = await getAccessToken(sa)
  const doc = await adminGetDocument(projectId, token, `routes/${routeId}`)
  if (!doc) return null
  const userId = fieldString(doc, 'userId')
  if (!userId) return null
  const fields = doc.fields as Record<string, unknown> | undefined
  const isPublic = Boolean((fields?.isPublic as { booleanValue?: boolean } | undefined)?.booleanValue)
  return {
    userId,
    title: fieldString(doc, 'title') || 'Tu ruta',
    shareSlug: fieldString(doc, 'shareSlug'),
    isPublic,
  }
}

/** Follow-alert target: email + prefs from users/{uid}. */
export async function readUserFollowNotifyTarget(
  env: Env,
  uid: string,
): Promise<{
  email: string | null
  displayName: string | null
  followAlertsEmail: boolean
  followAlertsPush: boolean
  hasPushSubscription: boolean
  locale?: string | null
} | null> {
  const sa = parseServiceAccount(env)
  if (!sa) return null
  const projectId = sa.project_id || env.FIREBASE_PROJECT_ID
  const token = await getAccessToken(sa)
  const doc = await adminGetDocument(projectId, token, `users/${uid}`)
  if (!doc) {
    return {
      email: null,
      displayName: null,
      followAlertsEmail: true,
      followAlertsPush: false,
      hasPushSubscription: false,
    }
  }
  const fields = doc.fields as Record<string, unknown> | undefined
  const email = fieldString(doc, 'email')
  const displayName = fieldString(doc, 'displayName')
  const notifications = (
    fields?.notifications as { mapValue?: { fields?: Record<string, unknown> } } | undefined
  )?.mapValue?.fields
  const followEmailField = notifications?.followAlertsEmail as { booleanValue?: boolean } | undefined
  const followPushField = notifications?.followAlertsPush as { booleanValue?: boolean } | undefined
  // Default email ON when unset; push only when explicitly enabled.
  const followAlertsEmail =
    followEmailField?.booleanValue === undefined ? true : Boolean(followEmailField.booleanValue)
  const followAlertsPush = Boolean(followPushField?.booleanValue)
  const pushSub = fields?.pushSubscription as
    | { mapValue?: { fields?: Record<string, unknown> } }
    | undefined
  const hasPushSubscription = Boolean(pushSub?.mapValue?.fields?.endpoint)
  return {
    email,
    displayName,
    followAlertsEmail,
    followAlertsPush,
    hasPushSubscription,
    locale: fieldString(doc, 'locale'),
  }
}

/** 403 when Free monthly create cap is exhausted. Throws QuotaUnavailableError if cannot check. */
export async function assertRoutingCreateAllowed(
  env: Env,
  uid: string,
  isAnonymous: boolean,
): Promise<{ error: string; code: string } | null> {
  let ent: UserEntitlements
  try {
    ent = await readUserEntitlements(env, uid)
  } catch (e) {
    if (e instanceof QuotaUnavailableError) throw e
    throw new QuotaUnavailableError('Entitlements check failed')
  }
  if (ent.plan === 'premium') return null
  if (isAnonymous) {
    const anonCreated = ent.anonymousRoutesCreated ?? 0
    if (anonCreated >= 3) {
      return {
        error: 'Límite de 3 creaciones alcanzado para usuarios anónimos. Regístrate para continuar.',
        code: 'anonymous_limit_reached',
      }
    }
  } else if (ent.routesCreatedThisMonth >= FREE_MAX_ROUTES_CREATED_PER_MONTH) {
    return {
      error: 'Has alcanzado el límite de creaciones del plan Free este mes.',
      code: 'create_limit',
    }
  }
  return null
}

/** Admin bump of monthly create counter (source of truth for Free caps). Throws QuotaUnavailableError if cannot write. */
export async function bumpRoutesCreatedThisMonth(
  env: Env,
  uid: string,
  isAnonymous: boolean,
): Promise<void> {
  const sa = parseServiceAccount(env)
  if (!sa) {
    throw new QuotaUnavailableError('Service account not configured')
  }
  const projectId = sa.project_id || env.FIREBASE_PROJECT_ID
  const token = await getAccessToken(sa)
  const now = new Date().toISOString()
  const nowKey = utcMonthKey()
  const userDoc = await adminGetDocument(projectId, token, `users/${uid}`)
  if (!userDoc?.updateTime) {
    throw new QuotaUnavailableError('Create quota user document is unavailable')
  }
  const documentFields = userDoc.fields as Record<string, unknown> | undefined
  const currentPlan = (documentFields?.plan as { stringValue?: string } | undefined)?.stringValue
  const usageFields =
    (
      documentFields?.usage as
        | { mapValue?: { fields?: Record<string, unknown> } }
        | undefined
    )?.mapValue?.fields ?? {}
  const storedMonth =
    (usageFields.monthKey as { stringValue?: string } | undefined)?.stringValue || nowKey
  const rawCreated =
    Number(
      (usageFields.routesCreatedThisMonth as { integerValue?: string; doubleValue?: number } | undefined)
        ?.integerValue ??
        (usageFields.routesCreatedThisMonth as { doubleValue?: number } | undefined)?.doubleValue ??
        0,
    ) || 0

  // For anonymous users, also track total anonymous creations (no monthly reset)
  const anonCreated =
    Number(
      (usageFields.anonymousRoutesCreated as { integerValue?: string; doubleValue?: number } | undefined)
        ?.integerValue ??
        (usageFields.anonymousRoutesCreated as { doubleValue?: number } | undefined)?.doubleValue ??
        0,
    ) || 0
  const nextAnonCreated = isAnonymous ? anonCreated + 1 : anonCreated
  const convertedAtField = usageFields.convertedAt as { timestampValue?: string; stringValue?: string } | undefined
  const hasConvertedAt = convertedAtField?.timestampValue ?? convertedAtField?.stringValue
  const currentMonthCreated = storedMonth === nowKey ? rawCreated : 0
  const conversionPending = !isAnonymous && anonCreated > 0 && !hasConvertedAt
  const monthlyCreatedField = usageFields.routesCreatedThisMonth as
    | { integerValue?: string; doubleValue?: number }
    | undefined
  const hasMonthlyRouteCounter =
    monthlyCreatedField?.integerValue !== undefined || monthlyCreatedField?.doubleValue !== undefined
  // The monthly counter is authoritative when present. Lifetime anonymous
  // usage is only a migration fallback for legacy profiles with no monthly
  // counter at all; it must never cross a month boundary.
  const countForLimit =
    conversionPending && storedMonth === nowKey && !hasMonthlyRouteCounter
      ? anonCreated
      : currentMonthCreated
  const circularMonthReset = storedMonth === nowKey
    ? {}
    : { freeCircularUsedThisMonth: { integerValue: '0' } }

  if (isAnonymous && anonCreated >= 3) {
    throw new QuotaLimitReachedError(
      'anonymous_limit_reached',
      'Límite de 3 creaciones alcanzado para usuarios anónimos.',
    )
  }
  if (
    !isAnonymous &&
    currentPlan !== 'premium' &&
    countForLimit >= FREE_MAX_ROUTES_CREATED_PER_MONTH
  ) {
    throw new QuotaLimitReachedError(
      'create_limit',
      'Has alcanzado el límite de creaciones del plan Free este mes.',
    )
  }

  let nextCreated = currentMonthCreated + 1

  // CONVERSION: anonymous -> authenticated
  // The anonymous identity may already be represented in this month's counter.
  // Use the greater of the current-month and lifetime anonymous counts, then
  // add this successfully calculated route exactly once.
  if (conversionPending) {
    const convertedAt = now
    const preConversionAnonymousCreates = anonCreated
    nextCreated = countForLimit + 1
    // Mark conversion as done
    const merged = {
      ...usageFields,
      ...circularMonthReset,
      routesCreatedThisMonth: { integerValue: String(nextCreated) },
      monthKey: { stringValue: nowKey },
      anonymousRoutesCreated: { integerValue: String(nextAnonCreated) },
      convertedAt: { timestampValue: convertedAt },
      preConversionAnonymousCreates: { integerValue: String(preConversionAnonymousCreates) },
    }
    const url = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/users/${uid}?updateMask.fieldPaths=usage&updateMask.fieldPaths=updatedAt&currentDocument.updateTime=${encodeURIComponent(String(userDoc.updateTime))}`
  const res = await fetch(url, {
    method: 'PATCH',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      fields: {
        usage: { mapValue: { fields: merged } },
        updatedAt: { timestampValue: now },
      },
    }),
  })
  if (!res.ok) {
    const t = await res.text()
    throw new QuotaUnavailableError(`create usage bump failed: ${res.status} ${t.slice(0, 300)}`)
  }
  return
  }

  // Normal bump (no conversion)
  const merged = {
    ...usageFields,
    ...circularMonthReset,
    routesCreatedThisMonth: { integerValue: String(nextCreated) },
    monthKey: { stringValue: nowKey },
    anonymousRoutesCreated: { integerValue: String(nextAnonCreated) },
  }
  const url = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/users/${uid}?updateMask.fieldPaths=usage&updateMask.fieldPaths=updatedAt&currentDocument.updateTime=${encodeURIComponent(String(userDoc.updateTime))}`
  const res = await fetch(url, {
    method: 'PATCH',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      fields: {
        usage: { mapValue: { fields: merged } },
        updatedAt: { timestampValue: now },
      },
    }),
  })
  if (!res.ok) {
    const t = await res.text()
    throw new QuotaUnavailableError(`create usage bump failed: ${res.status} ${t.slice(0, 300)}`)
  }
}

/**
 * Server-side Free weekly GPX claim. Premium always allowed.
 * Returns allowed=false when Free weekly taste is spent.
 */
export async function claimFreeGpxExport(
  env: Env,
  uid: string,
): Promise<{ allowed: boolean; plan: 'free' | 'premium'; remaining: number; reason?: string }> {
  const ent = await readUserEntitlements(env, uid)
  if (!ent) {
    return { allowed: false, plan: 'free', remaining: 0, reason: 'entitlements_unavailable' }
  }
  if (ent.plan === 'premium') {
    return { allowed: true, plan: 'premium', remaining: Number.POSITIVE_INFINITY }
  }
  const week = isoWeekKey()
  const used = ent.freeGpxWeekKey === week ? (ent.freeGpxUsedThisWeek ?? 0) : 0
  if (used >= FREE_GPX_PER_WEEK) {
    return { allowed: false, plan: 'free', remaining: 0, reason: 'gpx_week_limit' }
  }

  const sa = parseServiceAccount(env)
  if (!sa) {
    throw new QuotaUnavailableError('Service account not configured for GPX quota')
  }
  const projectId = sa.project_id || env.FIREBASE_PROJECT_ID
  const token = await getAccessToken(sa)
  const now = new Date().toISOString()
  const userDoc = await adminGetDocument(projectId, token, `users/${uid}`)
  if (!userDoc?.updateTime) {
    throw new QuotaUnavailableError('GPX quota user document is unavailable')
  }
  const usageFields =
    (
      (userDoc.fields as Record<string, unknown> | undefined)?.usage as
        | { mapValue?: { fields?: Record<string, unknown> } }
        | undefined
    )?.mapValue?.fields ?? {}
  const storedWeek = (usageFields.freeGpxWeekKey as { stringValue?: string } | undefined)?.stringValue
  const storedUsed = Number(
    (usageFields.freeGpxUsedThisWeek as { integerValue?: string; doubleValue?: number } | undefined)
      ?.integerValue ??
      (usageFields.freeGpxUsedThisWeek as { doubleValue?: number } | undefined)?.doubleValue ??
      0,
  ) || 0
  const currentUsed = storedWeek === week ? storedUsed : 0
  if (currentUsed >= FREE_GPX_PER_WEEK) {
    return { allowed: false, plan: 'free', remaining: 0, reason: 'gpx_week_limit' }
  }
  const nextUsed = currentUsed + 1
  const merged = {
    ...usageFields,
    freeGpxWeekKey: { stringValue: week },
    freeGpxUsedThisWeek: { integerValue: String(nextUsed) },
  }
  const url = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/users/${uid}?updateMask.fieldPaths=usage&updateMask.fieldPaths=updatedAt&currentDocument.updateTime=${encodeURIComponent(String(userDoc.updateTime))}`
  const res = await fetch(url, {
    method: 'PATCH',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      fields: {
        usage: { mapValue: { fields: merged } },
        updatedAt: { timestampValue: now },
      },
    }),
  })
  if (!res.ok) {
    const t = await res.text()
    throw new QuotaUnavailableError(`GPX claim failed: ${res.status} ${t.slice(0, 300)}`)
  }
  return { allowed: true, plan: 'free', remaining: Math.max(0, FREE_GPX_PER_WEEK - nextUsed) }
}

/**
 * Checks if user can create a circular route (Free: 1/month, Premium: unlimited).
 * Does NOT consume the quota. Returns null if allowed, error object if rejected.
 * Throws QuotaUnavailableError if entitlements cannot be read.
 */
export async function checkFreeCircularLimit(
  env: Env,
  uid: string,
): Promise<{ error: string; code: string } | null> {
  const ent = await readUserEntitlements(env, uid)
  if (!ent) throw new QuotaUnavailableError('Entitlements check failed')
  if (ent.plan === 'premium') return null
  const nowKey = utcMonthKey()
  const used = ent.monthKey === nowKey ? (ent.freeCircularUsedThisMonth ?? 0) : 0
  if (used >= FREE_MAX_CIRCULAR_PER_MONTH) {
    return {
      error: 'Límite de Objetivo circular alcanzado',
      code: 'free_circular_limit',
    }
  }
  return null
}

/**
 * Atomically consumes one circular route credit for a Free user.
 * Uses Firestore conditional write (currentDocument.updateTime) for concurrency safety.
 * Returns { allowed: true, remaining } on success.
 * Throws QuotaUnavailableError on quota failure or concurrency conflict.
 */
export async function consumeFreeCircular(
  env: Env,
  uid: string,
): Promise<{ allowed: boolean; remaining: number }> {
  const sa = parseServiceAccount(env)
  if (!sa) {
    throw new QuotaUnavailableError('Service account not configured')
  }
  const projectId = sa.project_id || env.FIREBASE_PROJECT_ID
  let token: string
  try {
    token = await getAccessToken(sa)
  } catch {
    throw new QuotaUnavailableError('Service account authentication failed')
  }
  const now = new Date().toISOString()
  const nowKey = utcMonthKey()

  // Read current document to get updateTime for conditional write
  let userDoc: Record<string, unknown> | null
  try {
    userDoc = await adminGetDocument(projectId, token, `users/${uid}`)
  } catch {
    throw new QuotaUnavailableError('Circular quota read failed')
  }
  if (!userDoc) {
    throw new QuotaUnavailableError('User document not found')
  }
  const documentFields = userDoc.fields as Record<string, unknown> | undefined
  const currentPlan = (documentFields?.plan as { stringValue?: string } | undefined)?.stringValue
  if (currentPlan === 'premium') {
    return { allowed: true, remaining: Number.POSITIVE_INFINITY }
  }
  const updateTime = userDoc.updateTime
  if (!updateTime) {
    throw new QuotaUnavailableError('Document missing updateTime')
  }
  const updateTimeStr = String(updateTime)

  const usageFields = (
      (userDoc?.fields as Record<string, unknown> | undefined)?.usage as
        | { mapValue?: { fields?: Record<string, { stringValue?: string; integerValue?: string; doubleValue?: number }> } }
        | undefined
    )?.mapValue?.fields ?? {}
  const storedMonth: string = ((usageFields.monthKey as { stringValue?: string } | undefined)?.stringValue) ?? utcMonthKey()
  // Type assertion to satisfy TypeScript
  const storedMonthStr: string = storedMonth
  const rawCreated =
    Number(
      (usageFields.freeCircularUsedThisMonth as { integerValue?: string; doubleValue?: number } | undefined)?.integerValue ??
        (usageFields.freeCircularUsedThisMonth as { doubleValue?: number } | undefined)?.doubleValue ??
        0
    ) || 0
  const rawRoutesCreated =
    Number(
      (usageFields.routesCreatedThisMonth as { integerValue?: string; doubleValue?: number } | undefined)?.integerValue ??
        (usageFields.routesCreatedThisMonth as { doubleValue?: number } | undefined)?.doubleValue ??
        0
    ) || 0

  const sameMonth = storedMonthStr === nowKey
  const currentMonthCreated = sameMonth ? rawRoutesCreated : 0
  const currentUsed = sameMonth ? rawCreated : 0
  if (currentUsed >= FREE_MAX_CIRCULAR_PER_MONTH) {
    throw new QuotaLimitReachedError(
      'free_circular_limit',
      'Límite de Objetivo circular alcanzado',
    )
  }
  const nextUsed = currentUsed + 1

  const merged: Record<string, FirestoreValue> = {
    ...(usageFields as Record<string, FirestoreValue>),
    // routesCreatedThisMonth and freeCircularUsedThisMonth share monthKey.
    // When Objetivo is the first operation in a new month, reset the route
    // counter too or the previous month's 15-route quota would leak forward.
    routesCreatedThisMonth: { integerValue: String(currentMonthCreated) },
    freeCircularUsedThisMonth: { integerValue: String(nextUsed) },
    monthKey: { stringValue: nowKey },
  } satisfies Record<string, FirestoreValue>

  const url = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/users/${uid}?updateMask.fieldPaths=usage&updateMask.fieldPaths=updatedAt&currentDocument.updateTime=${encodeURIComponent(updateTimeStr)}`

  const res = await fetch(url, {
    method: 'PATCH',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      fields: {
        usage: { mapValue: { fields: merged } },
        updatedAt: { timestampValue: now },
      },
    }),
  })

  if (!res.ok) {
    const t = await res.text()
    if (res.status === 409 || res.status === 412) {
      throw new QuotaUnavailableError('Circular quota concurrent modification - retry')
    }
    throw new QuotaUnavailableError(`circular consume failed: ${res.status} ${t.slice(0, 300)}`)
  }

  return { allowed: true, remaining: Math.max(0, FREE_MAX_CIRCULAR_PER_MONTH - nextUsed) }
}

/**
 * Legacy response-shape wrapper. All actual consumption must go through the
 * same CAS helper as the current routing endpoints; this path must never fail open.
 */
export async function claimFreeCircular(
  env: Env,
  uid: string,
): Promise<{ allowed: boolean; plan: 'free' | 'premium'; remaining: number; reason?: string }> {
  const ent = await readUserEntitlements(env, uid)
  if (!ent) {
    return { allowed: false, plan: 'free', remaining: 0, reason: 'entitlements_unavailable' }
  }
  if (ent.plan === 'premium') {
    return { allowed: true, plan: 'premium', remaining: Number.POSITIVE_INFINITY }
  }

  try {
    const result = await consumeFreeCircular(env, uid)
    if (!Number.isFinite(result.remaining)) {
      return { allowed: true, plan: 'premium', remaining: Number.POSITIVE_INFINITY }
    }
    return { allowed: true, plan: 'free', remaining: result.remaining }
  } catch (error) {
    if (error instanceof QuotaLimitReachedError) {
      return { allowed: false, plan: 'free', remaining: 0, reason: 'circular_month_limit' }
    }
    if (error instanceof QuotaUnavailableError) {
      return { allowed: false, plan: 'free', remaining: 0, reason: 'entitlements_unavailable' }
    }
    throw error
  }
}

/**
 * Validates that the number of active preferences does not exceed the plan limit.
 * Throws QuotaUnavailableError if entitlements cannot be read.
 * Returns null if allowed, error object if rejected.
 */
export async function assertFilterLimitAllowed(
  env: Env,
  uid: string,
  isAnonymous: boolean,
  preferences: unknown[],
): Promise<{ error: string; code: string } | null> {
  if (!Array.isArray(preferences)) return null
  const ent = await readUserEntitlements(env, uid)
  if (!ent) throw new QuotaUnavailableError('Entitlements check failed')
  if (ent.plan === 'premium') return null
  const count = preferences.length
  if (count > FREE_MAX_ACTIVE_PREFERENCES) {
    return {
      error: `Has alcanzado el límite de ${FREE_MAX_ACTIVE_PREFERENCES} filtros simultáneos del plan Free.`,
      code: 'filter_limit',
    }
  }
  return null
}

/** Admin-only: set users.plan (allowlist / Stripe). Client rules freeze plan. */
export async function writeUserPlan(
  env: Env,
  uid: string,
  plan: 'free' | 'premium',
): Promise<void> {
  const sa = parseServiceAccount(env)
  if (!sa) {
    console.warn('[firestore] FIREBASE_SERVICE_ACCOUNT missing — plan not persisted')
    return
  }
  const projectId = sa.project_id || env.FIREBASE_PROJECT_ID
  const token = await getAccessToken(sa)
  const now = new Date().toISOString()
  const userUrl = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/users/${uid}?updateMask.fieldPaths=plan&updateMask.fieldPaths=updatedAt`
const res = await fetch(userUrl, {
    method: 'PATCH',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      fields: {
        plan: { stringValue: plan },
        updatedAt: { timestampValue: now },
      },
    } as { fields: Record<string, unknown> }),
  })
  if (!res.ok) {
    const t = await res.text()
    throw new Error(`users.plan write failed: ${res.status} ${t.slice(0, 300)}`)
  }
}

// --- Pack Grupeta (Admin-only docs) -------------------------------------------------

export type GrupetaSeat = {
  email: string
  role: 'owner' | 'member'
  uid?: string
  assignedAt: string
}

export type GrupetaPack = {
  ownerUid: string
  ownerEmail: string | null
  status: string
  interval: 'month' | 'year'
  seatLimit: number
  stripeCustomerId?: string
  stripeSubscriptionId?: string
  seats: GrupetaSeat[]
  createdAt: string
  updatedAt: string
  product: 'grupeta'
}

export type GrupetaSeatIndex = {
  packId: string
  email: string
  role: 'owner' | 'member'
  status: string
  updatedAt: string
}

function seatToFields(seat: GrupetaSeat): Record<string, unknown> {
  return {
    mapValue: {
      fields: {
        email: { stringValue: seat.email },
        role: { stringValue: seat.role },
        assignedAt: { stringValue: seat.assignedAt },
        ...(seat.uid ? { uid: { stringValue: seat.uid } } : {}),
      },
    },
  }
}

function parseSeat(raw: unknown): GrupetaSeat | null {
  const fields = (raw as { mapValue?: { fields?: Record<string, unknown> } })?.mapValue?.fields
  if (!fields) return null
  const email = (fields.email as { stringValue?: string } | undefined)?.stringValue
  const role = (fields.role as { stringValue?: string } | undefined)?.stringValue
  if (!email || (role !== 'owner' && role !== 'member')) return null
  return {
    email,
    role,
    assignedAt: (fields.assignedAt as { stringValue?: string } | undefined)?.stringValue || '',
    uid: (fields.uid as { stringValue?: string } | undefined)?.stringValue,
  }
}

export async function readGrupetaPack(env: Env, ownerUid: string): Promise<GrupetaPack | null> {
  const sa = parseServiceAccount(env)
  if (!sa) return null
  const projectId = sa.project_id || env.FIREBASE_PROJECT_ID
  const token = await getAccessToken(sa)
  const doc = await adminGetDocument(projectId, token, `grupetaPacks/${ownerUid}`)
  if (!doc) return null
  const fields = doc.fields as Record<string, unknown> | undefined
  if (!fields) return null
  const seatsRaw =
    (fields.seats as { arrayValue?: { values?: unknown[] } } | undefined)?.arrayValue?.values || []
  const seats = seatsRaw.map(parseSeat).filter((s): s is GrupetaSeat => Boolean(s))
  return {
    ownerUid,
    ownerEmail: fieldString(doc, 'ownerEmail'),
    status: fieldString(doc, 'status') || 'inactive',
    interval: fieldString(doc, 'interval') === 'month' ? 'month' : 'year',
    seatLimit: Number(
      (fields.seatLimit as { integerValue?: string; doubleValue?: number } | undefined)
        ?.integerValue ??
        (fields.seatLimit as { doubleValue?: number } | undefined)?.doubleValue ??
        4,
    ),
    stripeCustomerId: fieldString(doc, 'stripeCustomerId') || undefined,
    stripeSubscriptionId: fieldString(doc, 'stripeSubscriptionId') || undefined,
    seats,
    createdAt: fieldString(doc, 'createdAt') || '',
    updatedAt: fieldString(doc, 'updatedAt') || '',
    product: 'grupeta',
  }
}

export async function writeGrupetaPack(env: Env, pack: GrupetaPack): Promise<void> {
  const sa = parseServiceAccount(env)
  if (!sa) {
    console.warn('[firestore] FIREBASE_SERVICE_ACCOUNT missing — grupeta pack not persisted')
    return
  }
  const projectId = sa.project_id || env.FIREBASE_PROJECT_ID
  const token = await getAccessToken(sa)
  const url = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/grupetaPacks/${pack.ownerUid}`
  const res = await fetch(url, {
    method: 'PATCH',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      fields: {
        ownerUid: { stringValue: pack.ownerUid },
        ...(pack.ownerEmail ? { ownerEmail: { stringValue: pack.ownerEmail } } : {}),
        status: { stringValue: pack.status },
        interval: { stringValue: pack.interval },
        seatLimit: { integerValue: String(pack.seatLimit) },
        product: { stringValue: 'grupeta' },
        ...(pack.stripeCustomerId
          ? { stripeCustomerId: { stringValue: pack.stripeCustomerId } }
          : {}),
        ...(pack.stripeSubscriptionId
          ? { stripeSubscriptionId: { stringValue: pack.stripeSubscriptionId } }
          : {}),
        seats: { arrayValue: { values: pack.seats.map(seatToFields) } },
        createdAt: { stringValue: pack.createdAt },
        updatedAt: { stringValue: pack.updatedAt },
      },
    }),
  })
  if (!res.ok) {
    const t = await res.text()
    throw new Error(`grupetaPacks write failed: ${res.status} ${t.slice(0, 300)}`)
  }
}

export async function readSeatIndex(env: Env, emailKey: string): Promise<GrupetaSeatIndex | null> {
  const sa = parseServiceAccount(env)
  if (!sa) return null
  const projectId = sa.project_id || env.FIREBASE_PROJECT_ID
  const token = await getAccessToken(sa)
  const doc = await adminGetDocument(projectId, token, `grupetaSeatIndex/${emailKey}`)
  if (!doc) return null
  const packId = fieldString(doc, 'packId')
  const email = fieldString(doc, 'email')
  const role = fieldString(doc, 'role')
  const status = fieldString(doc, 'status')
  if (!packId || !email || (role !== 'owner' && role !== 'member') || !status) return null
  return {
    packId,
    email,
    role,
    status,
    updatedAt: fieldString(doc, 'updatedAt') || '',
  }
}

export async function writeSeatIndex(
  env: Env,
  emailKey: string,
  index: GrupetaSeatIndex,
): Promise<void> {
  const sa = parseServiceAccount(env)
  if (!sa) return
  const projectId = sa.project_id || env.FIREBASE_PROJECT_ID
  const token = await getAccessToken(sa)
  const url = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/grupetaSeatIndex/${emailKey}`
  const res = await fetch(url, {
    method: 'PATCH',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      fields: {
        packId: { stringValue: index.packId },
        email: { stringValue: index.email },
        role: { stringValue: index.role },
        status: { stringValue: index.status },
        updatedAt: { stringValue: index.updatedAt },
      },
    }),
  })
  if (!res.ok) {
    const t = await res.text()
    throw new Error(`grupetaSeatIndex write failed: ${res.status} ${t.slice(0, 300)}`)
  }
}

export async function deleteSeatIndex(env: Env, emailKey: string): Promise<void> {
  const sa = parseServiceAccount(env)
  if (!sa) return
  const projectId = sa.project_id || env.FIREBASE_PROJECT_ID
  const token = await getAccessToken(sa)
  const url = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/grupetaSeatIndex/${emailKey}`
  await fetch(url, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } })
}

/** Find users/{uid} by email (exact match on stored profile email). */
export async function findUserUidByEmail(env: Env, email: string): Promise<string | null> {
  const sa = parseServiceAccount(env)
  if (!sa) return null
  const projectId = sa.project_id || env.FIREBASE_PROJECT_ID
  const token = await getAccessToken(sa)
  const needle = email.trim().toLowerCase()
  // Try exact + as-is (profiles may store original casing).
  for (const candidate of Array.from(new Set([needle, email.trim()]))) {
    const url = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents:runQuery`
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        structuredQuery: {
          from: [{ collectionId: 'users' }],
          where: {
            fieldFilter: {
              field: { fieldPath: 'email' },
              op: 'EQUAL',
              value: { stringValue: candidate },
            },
          },
          limit: 1,
        },
      }),
    })
    if (!res.ok) continue
    const rows = (await res.json()) as Array<{ document?: { name?: string } }>
    const name = rows?.[0]?.document?.name
    if (name) {
      const uid = name.split('/').pop()
      if (uid) return uid
    }
  }
  return null
}

export async function readSubscriptionRecord(
  env: Env,
  uid: string,
): Promise<{
  status?: string
  plan?: string
  updateTime?: string
  stripeSubscriptionId?: string
  stripeCustomerId?: string
  product?: string
  soloSubscriptionId?: string
  soloStatus?: string
  grupetaSubscriptionId?: string
  grupetaStatus?: string
  annualTrialUsed?: boolean
  /** S08: fin de Premium por tarjeta regalo (ISO). */
  giftPremiumUntil?: string
  /** Fin del periodo pagado en Google Play (ISO). */
  playPremiumUntil?: string
  /** S12: fin de la prueba inversa (ISO). */
  trialPremiumUntil?: string
} | null> {
  const sa = parseServiceAccount(env)
  if (!sa) return null
  const projectId = sa.project_id || env.FIREBASE_PROJECT_ID
  const token = await getAccessToken(sa)
  const doc = await adminGetDocument(projectId, token, `subscriptions/${uid}`)
  if (!doc) return null
  const fields = doc.fields as Record<string, { booleanValue?: boolean; timestampValue?: string }> | undefined
  return {
    status: fieldString(doc, 'status') || undefined,
    plan: fieldString(doc, 'plan') || undefined,
    updateTime: typeof doc.updateTime === 'string' ? doc.updateTime : undefined,
    stripeSubscriptionId: fieldString(doc, 'stripeSubscriptionId') || undefined,
    stripeCustomerId: fieldString(doc, 'stripeCustomerId') || undefined,
    product: fieldString(doc, 'product') || undefined,
    soloSubscriptionId: fieldString(doc, 'soloSubscriptionId') || undefined,
    soloStatus: fieldString(doc, 'soloStatus') || undefined,
    grupetaSubscriptionId: fieldString(doc, 'grupetaSubscriptionId') || undefined,
    grupetaStatus: fieldString(doc, 'grupetaStatus') || undefined,
    annualTrialUsed: Boolean(fields?.annualTrialUsed?.booleanValue),
    giftPremiumUntil: fields?.giftPremiumUntil?.timestampValue || undefined,
    playPremiumUntil: fields?.playPremiumUntil?.timestampValue || undefined,
    trialPremiumUntil: fields?.trialPremiumUntil?.timestampValue || undefined,
  }
}

/**
 * Downgrade to free unless protected by allowlist, another paying product side,
 * or an ignored-subscription mismatch.
 * Never wipes stripeCustomerId.
 */
export async function revokePremiumUnlessProtected(
  env: Env,
  uid: string,
  opts?: {
    ignoreSubscriptionId?: string
    keepIfSubscriptionId?: string
    email?: string | null
  },
): Promise<void> {
  const { isAllowlistedPremiumEmail } = await import('./premiumAllowlist')
  if (isAllowlistedPremiumEmail(env, opts?.email)) return

  // Resolve email from profile if not provided (ops allowlist).
  if (!opts?.email) {
    const sa = parseServiceAccount(env)
    if (sa) {
      const projectId = sa.project_id || env.FIREBASE_PROJECT_ID
      const token = await getAccessToken(sa)
      const userDoc = await adminGetDocument(projectId, token, `users/${uid}`)
      const email = fieldString(userDoc, 'email')
      if (isAllowlistedPremiumEmail(env, email)) return
    }
  }

  const sub = await readSubscriptionRecord(env, uid)
  const subId = sub?.stripeSubscriptionId
  if (opts?.keepIfSubscriptionId && subId === opts.keepIfSubscriptionId) {
    return
  }

  const paying = (s?: string) =>
    s === 'active' || s === 'trialing' || s === 'past_due'
  const soloPay =
    paying(sub?.soloStatus) &&
    sub?.soloSubscriptionId &&
    sub.soloSubscriptionId !== opts?.ignoreSubscriptionId
  const grupetaPay =
    paying(sub?.grupetaStatus) &&
    sub?.grupetaSubscriptionId &&
    sub.grupetaSubscriptionId !== opts?.ignoreSubscriptionId
  const legacyPay =
    paying(sub?.status) &&
    subId &&
    subId !== opts?.ignoreSubscriptionId &&
    !sub?.soloStatus &&
    !sub?.grupetaStatus

  if (soloPay || grupetaPay || legacyPay) {
    return
  }

  // S08: a redeemed gift card keeps Premium until its end date.
  const giftUntil = sub?.giftPremiumUntil ? Date.parse(sub.giftPremiumUntil) : NaN
  if (Number.isFinite(giftUntil) && giftUntil > Date.now()) return
  // Google Play: el periodo pagado (o de gracia) sigue dando Premium.
  const playUntil = sub?.playPremiumUntil ? Date.parse(sub.playPremiumUntil) : NaN
  if (Number.isFinite(playUntil) && playUntil > Date.now()) return
  // S12: la prueba inversa mantiene Premium hasta su fin.
  const trialUntil = sub?.trialPremiumUntil ? Date.parse(sub.trialPremiumUntil) : NaN
  if (Number.isFinite(trialUntil) && trialUntil > Date.now()) return

  await writeUserPlan(env, uid, 'free')
}

export async function writeSubscriptionCustomerId(
  env: Env,
  uid: string,
  customerId: string,
): Promise<void> {
  const sa = parseServiceAccount(env)
  if (!sa) {
    console.warn('[firestore] FIREBASE_SERVICE_ACCOUNT missing — customer id not persisted')
    return
  }
  const projectId = sa.project_id || env.FIREBASE_PROJECT_ID
  const token = await getAccessToken(sa)
  const now = new Date().toISOString()
  // Only touch subscriptions — never force users.plan to free (ops/allowlist premium).
  const subUrl = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/subscriptions/${uid}?updateMask.fieldPaths=userId&updateMask.fieldPaths=stripeCustomerId&updateMask.fieldPaths=updatedAt`
  const res = await fetch(subUrl, {
    method: 'PATCH',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      fields: {
        userId: { stringValue: uid },
        stripeCustomerId: { stringValue: customerId },
        updatedAt: { timestampValue: now },
      },
    }),
  })
  if (!res.ok) {
    const t = await res.text()
    throw new Error(`subscriptions customer write failed: ${res.status} ${t.slice(0, 300)}`)
  }
}

export type StravaConnection = {
  athleteId: number
  accessToken: string
  refreshToken: string
  expiresAt: number
  scope?: string
}

export async function readStravaConnection(
  env: Env,
  uid: string,
): Promise<StravaConnection | null> {
  const sa = parseServiceAccount(env)
  if (!sa) return null
  const projectId = sa.project_id || env.FIREBASE_PROJECT_ID
  const token = await getAccessToken(sa)
  const url = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/stravaConnections/${uid}`
  const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } })
  if (!res.ok) return null
  const json = (await res.json()) as {
    fields?: {
      athleteId?: { integerValue?: string; doubleValue?: number }
      accessToken?: { stringValue?: string }
      refreshToken?: { stringValue?: string }
      expiresAt?: { integerValue?: string; doubleValue?: number }
      scope?: { stringValue?: string }
    }
  }
  const accessToken = json.fields?.accessToken?.stringValue
  const refreshToken = json.fields?.refreshToken?.stringValue
  const expiresAt = Number(
    json.fields?.expiresAt?.integerValue ?? json.fields?.expiresAt?.doubleValue ?? 0,
  )
  const athleteId = Number(
    json.fields?.athleteId?.integerValue ?? json.fields?.athleteId?.doubleValue ?? 0,
  )
  if (!accessToken || !refreshToken || !expiresAt) return null
  return {
    athleteId,
    accessToken,
    refreshToken,
    expiresAt,
    scope: json.fields?.scope?.stringValue,
  }
}

export async function writeStravaConnection(
  env: Env,
  uid: string,
  conn: StravaConnection,
): Promise<void> {
  const sa = parseServiceAccount(env)
  if (!sa) {
    console.warn('[firestore] FIREBASE_SERVICE_ACCOUNT missing — Strava tokens not persisted')
    return
  }
  const projectId = sa.project_id || env.FIREBASE_PROJECT_ID
  const token = await getAccessToken(sa)
  const now = new Date().toISOString()
  const url = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/stravaConnections/${uid}?updateMask.fieldPaths=athleteId&updateMask.fieldPaths=accessToken&updateMask.fieldPaths=refreshToken&updateMask.fieldPaths=expiresAt&updateMask.fieldPaths=scope&updateMask.fieldPaths=updatedAt`
  const res = await fetch(url, {
    method: 'PATCH',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      fields: {
        athleteId: { integerValue: String(conn.athleteId) },
        accessToken: { stringValue: conn.accessToken },
        refreshToken: { stringValue: conn.refreshToken },
        expiresAt: { integerValue: String(Math.floor(conn.expiresAt)) },
        ...(conn.scope ? { scope: { stringValue: conn.scope } } : {}),
        updatedAt: { timestampValue: now },
      },
    }),
  })
  if (!res.ok) {
    const t = await res.text()
    throw new Error(`stravaConnections write failed: ${res.status} ${t.slice(0, 300)}`)
  }
}

export async function deleteStravaConnection(env: Env, uid: string): Promise<void> {
  const sa = parseServiceAccount(env)
  if (!sa) return
  const projectId = sa.project_id || env.FIREBASE_PROJECT_ID
  const token = await getAccessToken(sa)
  const url = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/stravaConnections/${uid}`
  await fetch(url, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } })
}

export type GpsProvider = 'wahoo' | 'igpsport' | 'garmin' | 'polar' | 'strava'

export type GpsConnection = {
  provider: GpsProvider
  externalUserId: string
  accessToken: string
  refreshToken: string
  expiresAt: number
  scope?: string
}

function gpsDocId(uid: string, provider: GpsProvider): string {
  return `${uid}__${provider}`
}

function providerIndexId(provider: GpsProvider, externalUserId: string): string {
  return `${provider}__${externalUserId}`.replace(/[/\\]/g, '_')
}

function importIndexId(externalId: string): string {
  return externalId.replace(/[/\\]/g, '_')
}

/** Polar no emite refresh token (el acceso dura años): basta con el access token. */
export function isUsableGpsConnection(
  provider: GpsProvider,
  accessToken: string | undefined,
  refreshToken: string | undefined,
  expiresAt: number,
): boolean {
  if (!accessToken || !expiresAt) return false
  return provider === 'polar' || Boolean(refreshToken)
}

export async function readGpsConnection(
  env: Env,
  uid: string,
  provider: GpsProvider,
): Promise<GpsConnection | null> {
  const sa = parseServiceAccount(env)
  if (!sa) return null
  const projectId = sa.project_id || env.FIREBASE_PROJECT_ID
  const token = await getAccessToken(sa)
  const url = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/gpsConnections/${gpsDocId(uid, provider)}`
  const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } })
  if (!res.ok) return null
  const json = (await res.json()) as {
    fields?: {
      provider?: { stringValue?: string }
      externalUserId?: { stringValue?: string }
      accessToken?: { stringValue?: string }
      refreshToken?: { stringValue?: string }
      expiresAt?: { integerValue?: string; doubleValue?: number }
      scope?: { stringValue?: string }
    }
  }
  const accessToken = json.fields?.accessToken?.stringValue
  const refreshToken = json.fields?.refreshToken?.stringValue
  const expiresAt = Number(
    json.fields?.expiresAt?.integerValue ?? json.fields?.expiresAt?.doubleValue ?? 0,
  )
  const externalUserId = json.fields?.externalUserId?.stringValue || ''
  if (!isUsableGpsConnection(provider, accessToken, refreshToken, expiresAt)) return null
  return {
    provider,
    externalUserId,
    accessToken: accessToken as string,
    refreshToken: refreshToken ?? '',
    expiresAt,
    scope: json.fields?.scope?.stringValue,
  }
}

/** Proveedores con token en gpsConnections (Strava guarda el suyo aparte). */
export const STORED_GPS_PROVIDERS: GpsProvider[] = ['wahoo', 'polar', 'igpsport', 'garmin']

export async function listGpsConnections(env: Env, uid: string): Promise<GpsConnection[]> {
  const out: GpsConnection[] = []
  for (const p of STORED_GPS_PROVIDERS) {
    const c = await readGpsConnection(env, uid, p)
    if (c) out.push(c)
  }
  return out
}

export async function writeGpsConnection(
  env: Env,
  uid: string,
  conn: GpsConnection,
): Promise<void> {
  const sa = parseServiceAccount(env)
  if (!sa) {
    console.warn('[firestore] FIREBASE_SERVICE_ACCOUNT missing — GPS tokens not persisted')
    return
  }
  const projectId = sa.project_id || env.FIREBASE_PROJECT_ID
  const token = await getAccessToken(sa)
  const now = new Date().toISOString()
  const url = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/gpsConnections/${gpsDocId(uid, conn.provider)}?updateMask.fieldPaths=provider&updateMask.fieldPaths=uid&updateMask.fieldPaths=externalUserId&updateMask.fieldPaths=accessToken&updateMask.fieldPaths=refreshToken&updateMask.fieldPaths=expiresAt&updateMask.fieldPaths=scope&updateMask.fieldPaths=updatedAt`
  const res = await fetch(url, {
    method: 'PATCH',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      fields: {
        provider: { stringValue: conn.provider },
        uid: { stringValue: uid },
        externalUserId: { stringValue: conn.externalUserId },
        accessToken: { stringValue: conn.accessToken },
        refreshToken: { stringValue: conn.refreshToken },
        expiresAt: { integerValue: String(Math.floor(conn.expiresAt)) },
        ...(conn.scope ? { scope: { stringValue: conn.scope } } : {}),
        updatedAt: { timestampValue: now },
      },
    }),
  })
  if (!res.ok) {
    const t = await res.text()
    throw new Error(`gpsConnections write failed: ${res.status} ${t.slice(0, 300)}`)
  }
}

export async function deleteGpsConnection(
  env: Env,
  uid: string,
  provider: GpsProvider,
): Promise<void> {
  const sa = parseServiceAccount(env)
  if (!sa) return
  const projectId = sa.project_id || env.FIREBASE_PROJECT_ID
  const token = await getAccessToken(sa)
  const url = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/gpsConnections/${gpsDocId(uid, provider)}`
  await fetch(url, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } })
}

/** Map provider athlete id → PedalMap uid (for webhooks). Pass uid=null to delete. */
export async function writeGpsProviderIndex(
  env: Env,
  provider: GpsProvider,
  externalUserId: string,
  uid: string | null,
): Promise<void> {
  const sa = parseServiceAccount(env)
  if (!sa || !externalUserId) return
  const projectId = sa.project_id || env.FIREBASE_PROJECT_ID
  const token = await getAccessToken(sa)
  const docPath = `gpsProviderIndex/${providerIndexId(provider, externalUserId)}`
  const url = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/${docPath}`
  if (!uid) {
    await fetch(url, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } })
    return
  }
  const patchUrl = `${url}?updateMask.fieldPaths=uid&updateMask.fieldPaths=provider&updateMask.fieldPaths=externalUserId&updateMask.fieldPaths=updatedAt`
  const res = await fetch(patchUrl, {
    method: 'PATCH',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      fields: {
        uid: { stringValue: uid },
        provider: { stringValue: provider },
        externalUserId: { stringValue: externalUserId },
        updatedAt: { timestampValue: new Date().toISOString() },
      },
    }),
  })
  if (!res.ok) {
    const t = await res.text()
    throw new Error(`gpsProviderIndex write failed: ${res.status} ${t.slice(0, 300)}`)
  }
}

export async function readGpsUidByProviderUser(
  env: Env,
  provider: GpsProvider,
  externalUserId: string,
): Promise<string | null> {
  const sa = parseServiceAccount(env)
  if (!sa || !externalUserId) return null
  const projectId = sa.project_id || env.FIREBASE_PROJECT_ID
  const token = await getAccessToken(sa)
  const url = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/gpsProviderIndex/${providerIndexId(provider, externalUserId)}`
  const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } })
  if (!res.ok) return null
  const json = (await res.json()) as { fields?: { uid?: { stringValue?: string } } }
  return json.fields?.uid?.stringValue || null
}

export async function findActivityByExternalId(
  env: Env,
  uid: string,
  externalId: string,
): Promise<string | null> {
  const sa = parseServiceAccount(env)
  if (!sa) return null
  const projectId = sa.project_id || env.FIREBASE_PROJECT_ID
  const token = await getAccessToken(sa)
  const url = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/gpsImportIndex/${importIndexId(externalId)}`
  const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } })
  if (!res.ok) return null
  const json = (await res.json()) as {
    fields?: { activityId?: { stringValue?: string }; userId?: { stringValue?: string } }
  }
  if (json.fields?.userId?.stringValue && json.fields.userId.stringValue !== uid) return null
  return json.fields?.activityId?.stringValue || null
}

/** Encode JSON-ish values for Firestore REST (skips undefined / non-finite numbers). */
export function toFirestoreValue(v: unknown): Record<string, unknown> {
  if (v === null || v === undefined) return { nullValue: null }
  if (typeof v === 'string') return { stringValue: v }
  if (typeof v === 'boolean') return { booleanValue: v }
  if (typeof v === 'number') {
    if (!Number.isFinite(v)) return { nullValue: null }
    return Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v }
  }
  if (Array.isArray(v)) {
    return { arrayValue: { values: v.map((x) => toFirestoreValue(x)) } }
  }
  if (typeof v === 'object') {
    const fields: Record<string, unknown> = {}
    for (const [k, val] of Object.entries(v as Record<string, unknown>)) {
      if (val === undefined) continue
      if (typeof val === 'number' && !Number.isFinite(val)) continue
      fields[k] = toFirestoreValue(val)
    }
    return { mapValue: { fields } }
  }
  return { stringValue: String(v) }
}

function createShareSlug(title: string): string {
  const base =
    title
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 48) || 'ruta'
  const suffix = Math.random().toString(36).slice(2, 8)
  return `${base}-${suffix}`
}

export type PublishShareInput = {
  title: string
  description?: string
  type: string
  bikeType: string
  preferences?: unknown[]
  waypoints: unknown[]
  geometry: unknown
  elevationProfile?: unknown[]
  stats: Record<string, unknown>
  circularDistanceMeters?: number
  shareSlug?: string
  /** When set, mark this existing route public instead of creating a new one. */
  routeId?: string
  /** Optional capped turn-by-turn for shared viewers / reopen. */
  instructions?: string[]
  /** Provider-indexed turn positions, capped and validated by publishRoute. */
  maneuvers?: unknown[]
  /** Capped automatic/manual route legs; geometry points are Firestore-safe objects. */
  routeSegments?: unknown[]
  /** Whether to enable wind alert for this route. */
  windAlertEnabled?: boolean
}

const FREE_MAX_ROUTES_SAVED = 5

/** Firestore rejects nested arrays — normalize LineString coords to {lng,lat}[]. */
function firestoreSafeGeometry(geometry: unknown): {
  type: string
  coordinates: Array<{ lng: number; lat: number }>
} {
  const raw = (geometry && typeof geometry === 'object' ? geometry : {}) as {
    type?: string
    coordinates?: unknown
  }
  const coordsIn = Array.isArray(raw.coordinates) ? raw.coordinates : []
  const coordinates: Array<{ lng: number; lat: number }> = []
  for (const item of coordsIn) {
    if (Array.isArray(item) && item.length >= 2) {
      const lng = Number(item[0])
      const lat = Number(item[1])
      if (Number.isFinite(lng) && Number.isFinite(lat)) coordinates.push({ lng, lat })
      continue
    }
    if (item && typeof item === 'object') {
      const rec = item as Record<string, unknown>
      const lng = Number(rec.lng)
      const lat = Number(rec.lat)
      if (Number.isFinite(lng) && Number.isFinite(lat)) coordinates.push({ lng, lat })
    }
  }
  return { type: 'LineString', coordinates }
}

export async function adminGetDocument(
  projectId: string,
  token: string,
  path: string,
): Promise<Record<string, unknown> | null> {
  const url = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/${path}`
  const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } })
  if (res.status === 404) return null
  if (!res.ok) {
    const t = await res.text()
    throw new Error(`firestore get failed: ${res.status} ${t.slice(0, 300)}`)
  }
  return (await res.json()) as Record<string, unknown>
}

export function fieldString(doc: Record<string, unknown> | null, key: string): string | null {
  const fields = doc?.fields as Record<string, { stringValue?: string }> | undefined
  return fields?.[key]?.stringValue ?? null
}

async function bumpRoutesSaved(
  projectId: string,
  token: string,
  uid: string,
): Promise<void> {
  const url = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/users/${uid}`

  // Re-read and conditionally update so simultaneous save requests cannot all
  // pass a stale count of four and exceed the Free cap of five saved routes.
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const userDoc = await adminGetDocument(projectId, token, `users/${uid}`)
    if (!userDoc?.updateTime) throw new QuotaUnavailableError('Saved-route usage document unavailable')

    const userFields = (userDoc.fields as Record<string, unknown> | undefined) ?? {}
    const usageFields =
      (
        userFields.usage as
          | { mapValue?: { fields?: Record<string, unknown> } }
          | undefined
      )?.mapValue?.fields ?? {}
    const savedField = usageFields.routesSaved as
      | { integerValue?: string; doubleValue?: number }
      | undefined
    const currentSaved = Number(savedField?.integerValue ?? savedField?.doubleValue ?? 0) || 0
    const plan = fieldString(userDoc, 'plan') === 'premium' ? 'premium' : 'free'
    if (plan !== 'premium' && currentSaved >= FREE_MAX_ROUTES_SAVED) {
      throw new Error('save_limit')
    }

    const now = new Date().toISOString()
    const merged = {
      ...usageFields,
      routesSaved: { integerValue: String(currentSaved + 1) },
    }
    const patchUrl = `${url}?updateMask.fieldPaths=usage&updateMask.fieldPaths=updatedAt&currentDocument.updateTime=${encodeURIComponent(String(userDoc.updateTime))}`
    const response = await fetch(patchUrl, {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        fields: {
          usage: { mapValue: { fields: merged } },
          updatedAt: { timestampValue: now },
        },
      }),
    })
    if (response.ok) return
    if (response.status === 409 || response.status === 412) continue
    const text = await response.text()
    throw new QuotaUnavailableError(`Saved-route usage update failed: ${response.status} ${text.slice(0, 300)}`)
  }

  throw new QuotaUnavailableError('Saved-route usage changed concurrently; retry')
}

/**
 * Admin publish for WhatsApp / public link sharing.
 * Enforces ownership on patch, Free save caps on create, and share-slug ownership.
 */
export async function publishPublicRouteShare(
  env: Env,
  uid: string,
  input: PublishShareInput,
): Promise<{ routeId: string; shareSlug: string }> {
  const sa = parseServiceAccount(env)
  if (!sa) throw new Error('FIREBASE_SERVICE_ACCOUNT required to publish shared routes')
  const projectId = sa.project_id || env.FIREBASE_PROJECT_ID
  const token = await getAccessToken(sa)
  const now = new Date().toISOString()
  const title = String(input.title || 'Ruta').slice(0, 120)
  let shareSlug = (input.shareSlug || createShareSlug(title)).slice(0, 80)
  const safeGeometry = firestoreSafeGeometry(input.geometry)
  const instructions = Array.isArray(input.instructions)
    ? input.instructions.filter((s) => typeof s === 'string').slice(0, 80)
    : []
  const maneuvers = Array.isArray(input.maneuvers) ? input.maneuvers.slice(0, 120) : []

  const routeFields: Record<string, unknown> = {
    userId: { stringValue: uid },
    title: { stringValue: title },
    type: { stringValue: String(input.type || 'a_to_b') },
    bikeType: { stringValue: String(input.bikeType || 'road') },
    preferences: toFirestoreValue(input.preferences ?? []),
    waypoints: toFirestoreValue(input.waypoints ?? []),
    geometry: toFirestoreValue(safeGeometry),
    elevationProfile: toFirestoreValue(input.elevationProfile ?? []),
    stats: toFirestoreValue(input.stats ?? {}),
    isPublic: { booleanValue: true },
    shareSlug: { stringValue: shareSlug },
    updatedAt: { timestampValue: now },
    windAlertEnabled: { booleanValue: input.windAlertEnabled ?? false },
  }
  if (instructions.length) routeFields.instructions = toFirestoreValue(instructions)
  if (maneuvers.length) routeFields.maneuvers = toFirestoreValue(maneuvers)
  if (input.routeSegments?.length) {
    routeFields.routeSegments = toFirestoreValue(input.routeSegments.slice(0, 8))
  }
  if (input.description) routeFields.description = { stringValue: String(input.description).slice(0, 500) }
  if (
    typeof input.circularDistanceMeters === 'number' &&
    Number.isFinite(input.circularDistanceMeters)
  ) {
    routeFields.circularDistanceMeters = { doubleValue: input.circularDistanceMeters }
  }

  let routeId = input.routeId?.trim() || ''

  if (routeId) {
    const existing = await adminGetDocument(projectId, token, `routes/${routeId}`)
    if (!existing) throw new Error('route_not_found')
    const owner = fieldString(existing, 'userId')
    if (owner !== uid) throw new Error('route_forbidden')

    const mask = [
      'isPublic',
      'shareSlug',
      'title',
      'type',
      'bikeType',
      'preferences',
      'waypoints',
      'geometry',
      'elevationProfile',
      'stats',
      'updatedAt',
      'description',
      'circularDistanceMeters',
      'instructions',
      'routeSegments',
      'windAlertEnabled',
    ]
      .map((p) => `updateMask.fieldPaths=${encodeURIComponent(p)}`)
      .join('&')
    const patchUrl = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/routes/${routeId}?${mask}`
    const patchRes = await fetch(patchUrl, {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ fields: routeFields }),
    })
    if (!patchRes.ok) {
      const t = await patchRes.text()
      throw new Error(`route patch failed: ${patchRes.status} ${t.slice(0, 400)}`)
    }
  } else {
    const entitlements = await readUserEntitlements(env, uid)
    const plan = entitlements?.plan ?? 'free'
    const saved = entitlements?.routesSaved ?? 0
    if (plan !== 'premium' && saved >= FREE_MAX_ROUTES_SAVED) {
      throw new Error('save_limit')
    }

    const createUrl = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/routes`
    const createRes = await fetch(createUrl, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
body: JSON.stringify({ fields: routeFields }) as string,
    })
    if (!createRes.ok) {
      const t = await createRes.text()
      throw new Error(`route create failed: ${createRes.status} ${t.slice(0, 400)}`)
    }
    const created = (await createRes.json()) as { name?: string }
    routeId = created.name?.split('/').pop() || ''
    if (!routeId) throw new Error('route create missing id')
    try {
      await bumpRoutesSaved(projectId, token, uid)
    } catch (err) {
      // The route document was created first so we could allocate its Firestore
      // ID. If the conditional slot claim loses a race or Firestore is unavailable,
      // delete that just-created document rather than leave an uncounted saved route.
      try {
        const rollback = await fetch(
          `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/routes/${encodeURIComponent(routeId)}`,
          { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } },
        )
        if (!rollback.ok && rollback.status !== 404) {
          console.error('[publish] failed to roll back uncounted route', rollback.status)
        }
      } catch (rollbackError) {
        console.error('[publish] failed to roll back uncounted route', {
          errorName: rollbackError instanceof Error ? rollbackError.name : 'UnknownError',
        })
      }

      if (err instanceof Error && err.message === 'save_limit') throw err
      console.error('[publish] saved-route quota persistence failed', {
        errorName: err instanceof Error ? err.name : 'UnknownError',
      })
      throw new QuotaUnavailableError('quota_unavailable')
    }
  }

  // Refuse to hijack another user's public slug; mint a fresh one instead.
  const existingShare = await adminGetDocument(
    projectId,
    token,
    `routeShares/${encodeURIComponent(shareSlug)}`,
  )
  if (existingShare) {
    const shareOwner = fieldString(existingShare, 'userId')
    if (shareOwner && shareOwner !== uid) {
      shareSlug = createShareSlug(title)
      routeFields.shareSlug = { stringValue: shareSlug }
      if (routeId) {
        const slugPatch = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/routes/${routeId}?updateMask.fieldPaths=shareSlug`
        await fetch(slugPatch, {
          method: 'PATCH',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            fields: { shareSlug: { stringValue: shareSlug } },
          }),
        })
      }
    }
  }

  const shareUrl = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/routeShares/${encodeURIComponent(shareSlug)}?updateMask.fieldPaths=routeId&updateMask.fieldPaths=userId&updateMask.fieldPaths=createdAt&updateMask.fieldPaths=title&updateMask.fieldPaths=type&updateMask.fieldPaths=bikeType&updateMask.fieldPaths=preferences&updateMask.fieldPaths=waypoints&updateMask.fieldPaths=geometry&updateMask.fieldPaths=elevationProfile&updateMask.fieldPaths=stats&updateMask.fieldPaths=isPublic&updateMask.fieldPaths=instructions&updateMask.fieldPaths=maneuvers&updateMask.fieldPaths=routeSegments`
  const shareFields: Record<string, unknown> = {
    routeId: { stringValue: routeId },
    userId: { stringValue: uid },
    createdAt: { timestampValue: now },
    title: { stringValue: title },
    type: { stringValue: String(input.type || 'a_to_b') },
    bikeType: { stringValue: String(input.bikeType || 'road') },
    preferences: toFirestoreValue(input.preferences ?? []),
    waypoints: toFirestoreValue(input.waypoints ?? []),
    geometry: toFirestoreValue(safeGeometry),
    elevationProfile: toFirestoreValue(input.elevationProfile ?? []),
    stats: toFirestoreValue(input.stats ?? {}),
    isPublic: { booleanValue: true },
  }
  if (instructions.length) shareFields.instructions = toFirestoreValue(instructions)
  if (maneuvers.length) shareFields.maneuvers = toFirestoreValue(maneuvers)
  if (input.routeSegments?.length) {
    shareFields.routeSegments = toFirestoreValue(input.routeSegments.slice(0, 8))
  }

  const shareRes = await fetch(shareUrl, {
    method: 'PATCH',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ fields: shareFields }),
  })
  if (!shareRes.ok) {
    const t = await shareRes.text()
    throw new Error(`routeShares write failed: ${shareRes.status} ${t.slice(0, 400)}`)
  }

  return { routeId, shareSlug }
}

export async function writeImportedActivity(
  env: Env,
  uid: string,
  input: {
    title: string
    bikeType: string
    source: string
    externalId: string
    startedAt: string
    finishedAt?: string
    track: unknown[]
    stats: Record<string, unknown>
  },
): Promise<string> {
  const sa = parseServiceAccount(env)
  if (!sa) throw new Error('FIREBASE_SERVICE_ACCOUNT required for GPS auto-import')
  const projectId = sa.project_id || env.FIREBASE_PROJECT_ID
  const token = await getAccessToken(sa)
  const now = new Date().toISOString()
  const monthKey = `${new Date(input.startedAt).getUTCFullYear()}-${String(new Date(input.startedAt).getUTCMonth() + 1).padStart(2, '0')}`

  const createUrl = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/activities`
  const createRes = await fetch(createUrl, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      fields: {
        userId: { stringValue: uid },
        title: { stringValue: input.title },
        bikeType: { stringValue: input.bikeType },
        source: { stringValue: input.source },
        externalId: { stringValue: input.externalId },
        status: { stringValue: 'finished' },
        startedAt: { stringValue: input.startedAt },
        ...(input.finishedAt ? { finishedAt: { stringValue: input.finishedAt } } : {}),
        track: toFirestoreValue(input.track),
        stats: toFirestoreValue(input.stats),
        monthKey: { stringValue: monthKey },
        createdAt: { timestampValue: now },
        updatedAt: { timestampValue: now },
      },
    }),
  })
  if (!createRes.ok) {
    const t = await createRes.text()
    throw new Error(`activity import failed: ${createRes.status} ${t.slice(0, 400)}`)
  }
  const created = (await createRes.json()) as { name?: string }
  const activityId = created.name?.split('/').pop()
  if (!activityId) throw new Error('activity import missing id')

  const indexUrl = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/gpsImportIndex/${importIndexId(input.externalId)}?updateMask.fieldPaths=activityId&updateMask.fieldPaths=userId&updateMask.fieldPaths=externalId&updateMask.fieldPaths=updatedAt`
  await fetch(indexUrl, {
    method: 'PATCH',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      fields: {
        activityId: { stringValue: activityId },
        userId: { stringValue: uid },
        externalId: { stringValue: input.externalId },
        updatedAt: { timestampValue: now },
      },
    }),
  })

  return activityId
}

/**
 * Lease duration for webhook processing.
 * If a worker claims an event but crashes before completing, another worker
 * can reclaim it after this duration has elapsed.
 * Chosen as 5 minutes: long enough for normal processing, short enough to not
 * block retries excessively. Stripe retries webhooks with exponential backoff
 * (typically 1m, 3m, 10m, etc.), so 5 minutes covers the first retry window.
 */
const WEBHOOK_LEASE_MS = 5 * 60 * 1000

/**
 * Atomically claim a Stripe webhook event for processing.
 * Handles three cases:
 * 1. Event doesn't exist → create with status=processing (claimed)
 * 2. Event exists with status=completed → duplicate
 * 3. Event exists with status=processing:
 *    - claimedAt not expired → in_progress (another worker owns it; caller should retry)
 *    - claimedAt expired → atomically reclaim and renew the lease (compare-and-set)
 *
 * @returns 'claimed' if this worker owns it, 'duplicate' only if completed,
 * 'in_progress' when another worker holds a live lease, and 'failed' on storage errors.
 */
export async function claimWebhookEvent(
  env: Env,
  eventId: string,
  eventType: string,
): Promise<'claimed' | 'duplicate' | 'in_progress' | 'failed'> {
  const sa = parseServiceAccount(env)
  if (!sa) return 'failed'
  const projectId = sa.project_id || env.FIREBASE_PROJECT_ID
  const token = await getAccessToken(sa)
  const now = new Date().toISOString()

  // 1. First attempt: create new document (only if doesn't exist)
  const createUrl = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/webhookEvents/${eventId}?currentDocument.exists=false`
  const createRes = await fetch(createUrl, {
    method: 'PATCH',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      fields: {
        eventId: { stringValue: eventId },
        eventType: { stringValue: eventType },
        claimedAt: { timestampValue: now },
        status: { stringValue: 'processing' },
      },
    }),
  })

  if (createRes.status === 200 || createRes.status === 201) {
    return 'claimed'
  }

  if (createRes.status !== 409 && createRes.status !== 412) {
    await createRes.text().catch(() => '')
    console.error('[firestore] claim webhook create failed', { status: createRes.status })
    return 'failed'
  }

  // 2. Document exists - fetch it to check status and lease
  const docUrl = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/webhookEvents/${eventId}`
  const docRes = await fetch(docUrl, { headers: { Authorization: `Bearer ${token}` } })

  if (!docRes.ok) {
    await docRes.text().catch(() => '')
    console.error('[firestore] fetch webhook event failed', { status: docRes.status })
    return 'failed'
  }

  const doc = (await docRes.json()) as {
    fields?: Record<string, { stringValue?: string; timestampValue?: string }>
    updateTime?: string
  }
  const fields = doc.fields || {}
  const status = fields.status?.stringValue
  const claimedAtStr = fields.claimedAt?.timestampValue

  if (status === 'completed') {
    return 'duplicate'
  }

  if (status === 'processing' && claimedAtStr) {
    const claimedAt = new Date(claimedAtStr).getTime()
    const nowMs = Date.now()
    if (Number.isFinite(claimedAt) && nowMs - claimedAt < WEBHOOK_LEASE_MS) {
      // The event is incomplete. The handler returns 503 so Stripe retries if the
      // current owner fails after this request arrives.
      return 'in_progress'
    }
    // Lease expired - try to atomically reclaim using compare-and-set on updateTime
    // We use the document's updateTime as the precondition
    const updateTime = doc.updateTime
    if (updateTime) {
      const reclaimUrl = `${docUrl}?updateMask.fieldPaths=status&updateMask.fieldPaths=claimedAt&updateMask.fieldPaths=updatedAt&currentDocument.updateTime=${encodeURIComponent(updateTime)}`
      const reclaimRes = await fetch(reclaimUrl, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          fields: {
            status: { stringValue: 'processing' },
            claimedAt: { timestampValue: now },
            updatedAt: { timestampValue: now },
          },
        }),
      })
      if (reclaimRes.status === 200) {
        return 'claimed'
      }
      if (reclaimRes.status === 409 || reclaimRes.status === 412) {
        // Another worker reclaimed it concurrently; this event is not complete.
        return 'in_progress'
      }
      await reclaimRes.text().catch(() => '')
      console.error('[firestore] reclaim webhook failed', { status: reclaimRes.status })
      return 'failed'
    }
  }

  // An unknown or malformed state is not proof of successful processing.
  // Fail closed so Stripe retries rather than acknowledging a potentially lost event.
  return 'failed'
}

/**
 * Mark a claimed webhook event as successfully processed.
 * Should only be called after successful processing.
 */
export async function markWebhookEventProcessed(
  env: Env,
  eventId: string,
): Promise<void> {
  const sa = parseServiceAccount(env)
  if (!sa) {
    console.warn('[firestore] FIREBASE_SERVICE_ACCOUNT missing — webhook event not marked')
    return
  }
  const projectId = sa.project_id || env.FIREBASE_PROJECT_ID
  const token = await getAccessToken(sa)
  const now = new Date().toISOString()
  const url = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/webhookEvents/${eventId}?updateMask.fieldPaths=status&updateMask.fieldPaths=processedAt`

  const body = {
    fields: {
      status: { stringValue: 'completed' },
      processedAt: { timestampValue: now },
    },
  } as { fields: Record<string, { stringValue?: string; integerValue?: string; doubleValue?: number; timestampValue?: string }> }
  const res = await fetch(url, {
    method: 'PATCH',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  })

  if (!res.ok) {
    const t = await res.text()
    throw new Error(`webhookEvents completion failed: ${res.status} ${t.slice(0, 300)}`)
  }
}

export type CheckoutLockProduct = 'solo' | 'grupeta'
export type CheckoutLockInterval = 'month' | 'year'

export type CheckoutLockClaim =
  | { kind: 'claimed'; lockToken: string }
  | {
      kind: 'existing_session'
      sessionId: string
      checkoutUrl: string
      product: CheckoutLockProduct
      interval: CheckoutLockInterval
      trial: boolean
      updateTime: string
    }
  | { kind: 'in_progress' }

const CHECKOUT_LOCK_LEASE_MS = 2 * 60 * 1000

function checkoutLockField(
  doc: Record<string, unknown>,
  key: string,
): { stringValue?: string; timestampValue?: string; booleanValue?: boolean } | undefined {
  const fields = doc.fields as Record<string, {
    stringValue?: string
    timestampValue?: string
    booleanValue?: boolean
  }> | undefined
  return fields?.[key]
}

function checkoutLockUrl(projectId: string, uid: string): string {
  return `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/checkoutLocks/${encodeURIComponent(uid)}`
}

async function claimCheckoutLockFromVersion(
  baseUrl: string,
  token: string,
  updateTime: string,
  product: CheckoutLockProduct,
  interval: CheckoutLockInterval,
  lockToken: string,
  now: string,
): Promise<'claimed' | 'conflict'> {
  const masks = [
    'status',
    'product',
    'interval',
    'lockToken',
    'claimedAt',
    'updatedAt',
    'checkoutSessionId',
    'checkoutUrl',
    'expiresAt',
    'trial',
  ]
  const url = `${baseUrl}?${masks.map((field) => `updateMask.fieldPaths=${field}`).join('&')}&currentDocument.updateTime=${encodeURIComponent(updateTime)}`
  const response = await fetch(url, {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      fields: {
        status: { stringValue: 'creating' },
        product: { stringValue: product },
        interval: { stringValue: interval },
        lockToken: { stringValue: lockToken },
        claimedAt: { timestampValue: now },
        updatedAt: { timestampValue: now },
      },
    }),
  })
  if (response.status === 200 || response.status === 201) return 'claimed'
  if (response.status === 409 || response.status === 412) return 'conflict'
  const details = await response.text().catch(() => '')
  throw new Error(`checkout lock claim failed: ${response.status} ${details.slice(0, 250)}`)
}

/**
 * Atomically reserve the right to create/reuse one Checkout session per Firebase UID.
 * A live session is returned to the caller; an in-progress create fails closed.
 */
export async function claimCheckoutLock(
  env: Env,
  uid: string,
  product: CheckoutLockProduct,
  interval: CheckoutLockInterval,
): Promise<CheckoutLockClaim> {
  const sa = parseServiceAccount(env)
  if (!sa) throw new Error('Service account not configured for checkout lock')
  const projectId = sa.project_id || env.FIREBASE_PROJECT_ID
  const accessToken = await getAccessToken(sa)
  const baseUrl = checkoutLockUrl(projectId, uid)

  for (let attempt = 0; attempt < 3; attempt += 1) {
    const doc = await adminGetDocument(projectId, accessToken, `checkoutLocks/${uid}`)
    const lockToken = crypto.randomUUID()
    const now = new Date().toISOString()

    if (!doc) {
      const response = await fetch(`${baseUrl}?currentDocument.exists=false`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fields: {
            uid: { stringValue: uid },
            status: { stringValue: 'creating' },
            product: { stringValue: product },
            interval: { stringValue: interval },
            lockToken: { stringValue: lockToken },
            claimedAt: { timestampValue: now },
            updatedAt: { timestampValue: now },
          },
        }),
      })
      if (response.status === 200 || response.status === 201) {
        return { kind: 'claimed', lockToken }
      }
      if (response.status === 409 || response.status === 412) continue
      const details = await response.text().catch(() => '')
      throw new Error(`checkout lock create failed: ${response.status} ${details.slice(0, 250)}`)
    }

    const status = checkoutLockField(doc, 'status')?.stringValue
    const updateTime = typeof doc.updateTime === 'string' ? doc.updateTime : undefined
    if (!updateTime) throw new Error('Checkout lock document has no updateTime')

    if (status === 'open') {
      const sessionId = checkoutLockField(doc, 'checkoutSessionId')?.stringValue
      const checkoutUrl = checkoutLockField(doc, 'checkoutUrl')?.stringValue
      const storedProduct = checkoutLockField(doc, 'product')?.stringValue
      const storedInterval = checkoutLockField(doc, 'interval')?.stringValue
      const expiresAt = checkoutLockField(doc, 'expiresAt')?.timestampValue
      const expiryMs = expiresAt ? new Date(expiresAt).getTime() : Number.NaN
      if (
        !sessionId ||
        !checkoutUrl ||
        (storedProduct !== 'solo' && storedProduct !== 'grupeta') ||
        (storedInterval !== 'month' && storedInterval !== 'year') ||
        !Number.isFinite(expiryMs)
      ) {
        // An unknown open-lock shape is not proof that the previous session is gone.
        // Fail closed instead of creating a second purchase on corrupted state.
        throw new Error('Checkout lock open state is malformed')
      }
      if (expiryMs > Date.now()) {
        return {
          kind: 'existing_session',
          sessionId,
          checkoutUrl,
          product: storedProduct,
          interval: storedInterval,
          trial: checkoutLockField(doc, 'trial')?.booleanValue === true,
          updateTime,
        }
      }
      // Only a known expired session can be replaced with a compare-and-set claim.
      const reclaimed = await claimCheckoutLockFromVersion(
        baseUrl, accessToken, updateTime, product, interval, lockToken, now,
      )
      if (reclaimed === 'claimed') return { kind: 'claimed', lockToken }
      continue
    }

    if (status !== 'creating') {
      throw new Error('Checkout lock has an unknown state')
    }

    const claimedAt = checkoutLockField(doc, 'claimedAt')?.timestampValue
    const claimedAtMs = claimedAt ? new Date(claimedAt).getTime() : Number.NaN
    if (Number.isFinite(claimedAtMs) && Date.now() - claimedAtMs < CHECKOUT_LOCK_LEASE_MS) {
      return { kind: 'in_progress' }
    }

    const reclaimed = await claimCheckoutLockFromVersion(
      baseUrl, accessToken, updateTime, product, interval, lockToken, now,
    )
    if (reclaimed === 'claimed') return { kind: 'claimed', lockToken }
  }

  return { kind: 'in_progress' }
}

/** Save an open Checkout session only while the caller still owns its lock lease. */
export async function finalizeCheckoutLock(
  env: Env,
  uid: string,
  lockToken: string,
  input: {
    product: CheckoutLockProduct
    interval: CheckoutLockInterval
    sessionId: string
    checkoutUrl: string
    expiresAt: number
    trial: boolean
  },
): Promise<void> {
  const sa = parseServiceAccount(env)
  if (!sa) throw new Error('Service account not configured for checkout lock')
  const projectId = sa.project_id || env.FIREBASE_PROJECT_ID
  const accessToken = await getAccessToken(sa)
  const doc = await adminGetDocument(projectId, accessToken, `checkoutLocks/${uid}`)
  if (!doc || checkoutLockField(doc, 'lockToken')?.stringValue !== lockToken) {
    throw new Error('Checkout lock lease was lost before session finalization')
  }
  if (typeof doc.updateTime !== 'string') throw new Error('Checkout lock document has no updateTime')

  const now = new Date().toISOString()
  const fields = [
    'status',
    'product',
    'interval',
    'lockToken',
    'checkoutSessionId',
    'checkoutUrl',
    'expiresAt',
    'updatedAt',
    'trial',
  ]
  const url = `${checkoutLockUrl(projectId, uid)}?${fields.map((field) => `updateMask.fieldPaths=${field}`).join('&')}&currentDocument.updateTime=${encodeURIComponent(doc.updateTime)}`
  const response = await fetch(url, {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      fields: {
        status: { stringValue: 'open' },
        product: { stringValue: input.product },
        interval: { stringValue: input.interval },
        lockToken: { stringValue: lockToken },
        checkoutSessionId: { stringValue: input.sessionId },
        checkoutUrl: { stringValue: input.checkoutUrl },
        expiresAt: { timestampValue: new Date(input.expiresAt * 1000).toISOString() },
        updatedAt: { timestampValue: now },
        trial: { booleanValue: input.trial },
      },
    }),
  })
  if (!response.ok) {
    const details = await response.text().catch(() => '')
    throw new Error(`checkout lock finalization failed: ${response.status} ${details.slice(0, 250)}`)
  }
}

/** Remove a lock only if its session/token still matches, so stale events cannot unlock a newer checkout. */
export async function releaseCheckoutLock(
  env: Env,
  uid: string,
  expected: { sessionId: string; lockToken?: never } | { lockToken: string; sessionId?: never },
): Promise<void> {
  const sa = parseServiceAccount(env)
  if (!sa) throw new Error('Service account not configured for checkout lock')
  const projectId = sa.project_id || env.FIREBASE_PROJECT_ID
  const accessToken = await getAccessToken(sa)
  const doc = await adminGetDocument(projectId, accessToken, `checkoutLocks/${uid}`)
  if (!doc) return
  if (expected.sessionId && checkoutLockField(doc, 'checkoutSessionId')?.stringValue !== expected.sessionId) return
  if (expected.lockToken && checkoutLockField(doc, 'lockToken')?.stringValue !== expected.lockToken) return
  if (typeof doc.updateTime !== 'string') throw new Error('Checkout lock document has no updateTime')

  const url = `${checkoutLockUrl(projectId, uid)}?currentDocument.updateTime=${encodeURIComponent(doc.updateTime)}`
  const response = await fetch(url, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${accessToken}` },
  })
  if (response.status === 404 || response.ok) return
  if (response.status === 409 || response.status === 412) return
  const details = await response.text().catch(() => '')
  throw new Error(`checkout lock release failed: ${response.status} ${details.slice(0, 250)}`)
}
