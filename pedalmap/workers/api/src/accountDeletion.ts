/**
 * Borrado de cuenta (requisito de Google Play: la app debe permitir eliminar la
 * cuenta y sus datos desde dentro de la app y desde una URL web).
 *
 * Orden deliberado:
 *  1. Stripe: cancela cualquier suscripción viva. Si falla, se aborta ANTES de
 *     borrar nada, para no dejar a alguien pagando sin cuenta.
 *  2. Firestore: documentos propios y los que llevan su uid.
 *  3. Storage: ficheros GPX bajo users/{uid}/ (best effort).
 *  4. Firebase Auth: la cuenta en sí, lo último.
 *
 * Se conservan a propósito: businessEvents (métricas agregadas sin datos de
 * contacto) y grupetaPacks/{uid}, que el webhook de cancelación de Stripe
 * necesita para retirar Premium a las plazas del pack.
 */
import { getAccessToken, parseServiceAccount } from './firestore'
import { findCustomerByFirebaseUid, listCustomerSubscriptions } from './stripe'
import { cancelPlaySubscription } from './playBilling'
import { json, type Env } from './types'

const CLOUD_PLATFORM_SCOPE = 'https://www.googleapis.com/auth/cloud-platform'
const LIVE_SUBSCRIPTION_STATUSES = new Set(['active', 'trialing', 'past_due', 'unpaid', 'incomplete'])
export const ACCOUNT_DELETE_CONFIRMATION = 'ELIMINAR'

/** Documentos con id = uid. */
const OWN_DOCUMENTS = ['users', 'publicProfiles', 'profileMedia', 'subscriptions', 'stravaConnections', 'betaTesters']

/** Subcolecciones colgando de un documento con id = uid. */
const OWN_SUBCOLLECTIONS = [
  'favorites/{uid}/items',
  'follows/{uid}/following',
  'follows/{uid}/followers',
  'notifications/{uid}/items',
  'blocks/{uid}/users',
]

/** Colecciones donde el uid va en un campo. */
const OWNED_BY_FIELD: Array<{ collection: string; field: string }> = [
  { collection: 'routes', field: 'userId' },
  { collection: 'routeShares', field: 'userId' },
  { collection: 'activities', field: 'userId' },
  { collection: 'segments', field: 'createdBy' },
  { collection: 'challenges', field: 'createdBy' },
  { collection: 'gpsConnections', field: 'uid' },
  { collection: 'playPurchases', field: 'uid' },
  { collection: 'contentReports', field: 'reporterId' },
]

export type AccountDeletionResult = {
  canceledSubscriptions: number
  deletedDocuments: number
  deletedFiles: number
  authDeleted: boolean
}

export class AccountDeletionError extends Error {
  constructor(
    message: string,
    readonly code: 'billing_cancel_failed' | 'not_configured' | 'data_delete_failed',
  ) {
    super(message)
    this.name = 'AccountDeletionError'
  }
}

type Ctx = { projectId: string; datastoreToken: string; platformToken: string; bucket: string }

function firestoreBase(projectId: string): string {
  return `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents`
}

async function deleteByName(ctx: Ctx, name: string): Promise<boolean> {
  const res = await fetch(`https://firestore.googleapis.com/v1/${name}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${ctx.datastoreToken}` },
  })
  if (res.status === 404) return false
  if (!res.ok) throw new AccountDeletionError(`firestore delete ${res.status}`, 'data_delete_failed')
  return true
}

async function deleteOwnDocuments(ctx: Ctx, uid: string): Promise<number> {
  let count = 0
  for (const collection of OWN_DOCUMENTS) {
    const name = `projects/${ctx.projectId}/databases/(default)/documents/${collection}/${uid}`
    if (await deleteByName(ctx, name)) count += 1
  }
  return count
}

async function deleteSubcollections(ctx: Ctx, uid: string): Promise<number> {
  let count = 0
  for (const template of OWN_SUBCOLLECTIONS) {
    const path = template.replace('{uid}', encodeURIComponent(uid))
    // Borramos página a página; se vuelve a pedir la primera hasta que esté vacía.
    for (let guard = 0; guard < 50; guard += 1) {
      const res = await fetch(`${firestoreBase(ctx.projectId)}/${path}?pageSize=300&mask.fieldPaths=__name__`, {
        headers: { Authorization: `Bearer ${ctx.datastoreToken}` },
      })
      if (res.status === 404) break
      if (!res.ok) throw new AccountDeletionError(`firestore list ${res.status}`, 'data_delete_failed')
      const body = (await res.json()) as { documents?: Array<{ name: string }> }
      const docs = body.documents ?? []
      if (docs.length === 0) break
      for (const doc of docs) if (await deleteByName(ctx, doc.name)) count += 1
      if (docs.length < 300) break
    }
  }
  return count
}

async function deleteOwnedByField(ctx: Ctx, uid: string): Promise<number> {
  let count = 0
  for (const { collection, field } of OWNED_BY_FIELD) {
    for (let guard = 0; guard < 50; guard += 1) {
      const res = await fetch(`${firestoreBase(ctx.projectId)}:runQuery`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${ctx.datastoreToken}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          structuredQuery: {
            from: [{ collectionId: collection }],
            where: { fieldFilter: { field: { fieldPath: field }, op: 'EQUAL', value: { stringValue: uid } } },
            select: { fields: [{ fieldPath: '__name__' }] },
            limit: 300,
          },
        }),
      })
      if (!res.ok) throw new AccountDeletionError(`firestore query ${res.status}`, 'data_delete_failed')
      const rows = (await res.json()) as Array<{ document?: { name: string } }>
      const names = rows.map((row) => row.document?.name).filter((n): n is string => Boolean(n))
      if (names.length === 0) break
      for (const name of names) if (await deleteByName(ctx, name)) count += 1
      if (names.length < 300) break
    }
  }
  return count
}

async function deleteStorageFiles(ctx: Ctx, uid: string): Promise<number> {
  let count = 0
  try {
    const prefix = encodeURIComponent(`users/${uid}/`)
    const res = await fetch(
      `https://storage.googleapis.com/storage/v1/b/${ctx.bucket}/o?prefix=${prefix}&fields=items(name)&maxResults=1000`,
      { headers: { Authorization: `Bearer ${ctx.platformToken}` } },
    )
    if (!res.ok) return 0
    const body = (await res.json()) as { items?: Array<{ name: string }> }
    for (const item of body.items ?? []) {
      const del = await fetch(
        `https://storage.googleapis.com/storage/v1/b/${ctx.bucket}/o/${encodeURIComponent(item.name)}`,
        { method: 'DELETE', headers: { Authorization: `Bearer ${ctx.platformToken}` } },
      )
      if (del.ok) count += 1
    }
  } catch {
    // Best effort: los GPX subidos son opcionales y no deben bloquear el borrado.
  }
  return count
}

async function deleteAuthUser(ctx: Ctx, uid: string): Promise<boolean> {
  const res = await fetch(
    `https://identitytoolkit.googleapis.com/v1/projects/${ctx.projectId}/accounts:delete`,
    {
      method: 'POST',
      headers: { Authorization: `Bearer ${ctx.platformToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ localId: uid }),
    },
  )
  return res.ok
}

async function cancelStripeSubscriptions(env: Env, uid: string): Promise<number> {
  if (!env.STRIPE_SECRET_KEY) return 0
  let customerId: string | undefined
  try {
    customerId = await findCustomerByFirebaseUid(env, uid)
  } catch {
    throw new AccountDeletionError('No se pudo comprobar la suscripción.', 'billing_cancel_failed')
  }
  if (!customerId) return 0
  let subscriptions
  try {
    subscriptions = await listCustomerSubscriptions(env, customerId)
  } catch {
    throw new AccountDeletionError('No se pudo comprobar la suscripción.', 'billing_cancel_failed')
  }
  let canceled = 0
  for (const sub of subscriptions) {
    if (!LIVE_SUBSCRIPTION_STATUSES.has(sub.status)) continue
    const res = await fetch(`https://api.stripe.com/v1/subscriptions/${encodeURIComponent(sub.id)}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${env.STRIPE_SECRET_KEY}` },
    })
    if (!res.ok && res.status !== 404) {
      throw new AccountDeletionError('No se pudo cancelar la suscripción.', 'billing_cancel_failed')
    }
    canceled += 1
  }
  return canceled
}

async function readPlayToken(
  env: Env,
  sa: NonNullable<ReturnType<typeof parseServiceAccount>>,
  projectId: string,
  uid: string,
): Promise<{ token: string; productId?: string } | null> {
  try {
    const token = await getAccessToken(sa)
    const res = await fetch(`${firestoreBase(projectId)}/subscriptions/${encodeURIComponent(uid)}`, {
      headers: { Authorization: `Bearer ${token}` },
    })
    if (!res.ok) return null
    const doc = (await res.json()) as {
      fields?: { playPurchaseToken?: { stringValue?: string }; playProductId?: { stringValue?: string } }
    }
    const playToken = doc.fields?.playPurchaseToken?.stringValue
    return playToken ? { token: playToken, productId: doc.fields?.playProductId?.stringValue } : null
  } catch {
    return null
  }
}

export async function deleteUserAccount(env: Env, uid: string): Promise<AccountDeletionResult> {
  const sa = parseServiceAccount(env)
  if (!sa) throw new AccountDeletionError('Servicio no configurado.', 'not_configured')
  const projectId = sa.project_id || env.FIREBASE_PROJECT_ID

  const canceledSubscriptions = await cancelStripeSubscriptions(env, uid)
  // Google Play: deja de renovar (best effort; el usuario también la ve en Play Store).
  const play = await readPlayToken(env, sa, projectId, uid)
  if (play) await cancelPlaySubscription(env, play.token, play.productId)

  const ctx: Ctx = {
    projectId,
    datastoreToken: await getAccessToken(sa),
    platformToken: await getAccessToken(sa, CLOUD_PLATFORM_SCOPE),
    bucket: env.FIREBASE_STORAGE_BUCKET || `${projectId}.firebasestorage.app`,
  }

  let deletedDocuments = 0
  deletedDocuments += await deleteOwnedByField(ctx, uid)
  deletedDocuments += await deleteSubcollections(ctx, uid)
  deletedDocuments += await deleteOwnDocuments(ctx, uid)
  const deletedFiles = await deleteStorageFiles(ctx, uid)
  const authDeleted = await deleteAuthUser(ctx, uid)

  return { canceledSubscriptions, deletedDocuments, deletedFiles, authDeleted }
}

/** POST /account/delete — body { confirm: "ELIMINAR" }. */
export async function handleAccountDelete(request: Request, env: Env, uid: string): Promise<Response> {
  let body: { confirm?: unknown } = {}
  try {
    body = (await request.json()) as { confirm?: unknown }
  } catch {
    // body vacío → falla la confirmación abajo
  }
  if (body.confirm !== ACCOUNT_DELETE_CONFIRMATION) {
    return json({ error: `Escribe ${ACCOUNT_DELETE_CONFIRMATION} para confirmar.`, code: 'confirmation_required' }, 400)
  }
  try {
    const result = await deleteUserAccount(env, uid)
    console.log('[account-delete] done', {
      canceledSubscriptions: result.canceledSubscriptions,
      deletedDocuments: result.deletedDocuments,
      deletedFiles: result.deletedFiles,
      authDeleted: result.authDeleted,
    })
    return json({ ok: true, ...result })
  } catch (err) {
    if (err instanceof AccountDeletionError) {
      const status = err.code === 'not_configured' ? 503 : 502
      return json({ error: err.message, code: err.code }, status)
    }
    console.error('[account-delete] failed', { errorName: err instanceof Error ? err.name : 'UnknownError' })
    return json({ error: 'No se pudo eliminar la cuenta. Inténtalo de nuevo.', code: 'delete_failed' }, 500)
  }
}
