/**
 * Push nativas (FCM, app Android). Los tokens de cada móvil se guardan en users/{uid}.fcmTokens
 * (campo que el cliente no puede escribir) y se envían con la API HTTP v1 de FCM.
 */
import type { Env } from './types'
import { json } from './types'
import type { FirebaseIdentity } from './firebaseAuth'
import { adminGetDocument, getAccessToken, parseServiceAccount } from './firestore'
import { sha256Hex } from './overpass'

const FCM_SCOPE = 'https://www.googleapis.com/auth/firebase.messaging'
const MAX_TOKENS_PER_USER = 5

export interface PushMessage {
  title: string
  body: string
  /** Ruta dentro de la app, p. ej. «/explorar». */
  path?: string
  tag?: string
}

function projectOf(env: Env, sa: { project_id?: string }) {
  return sa.project_id || env.FIREBASE_PROJECT_ID
}

export async function handleRegisterPushToken(
  request: Request,
  env: Env,
  identity: FirebaseIdentity,
): Promise<Response> {
  if (identity.isAnonymous) return json({ error: 'Se requiere una cuenta real' }, 401)
  const body = (await request.json().catch(() => ({}))) as { token?: string; platform?: string; remove?: boolean }
  const token = String(body.token || '').trim()
  if (token.length < 20 || token.length > 4096) return json({ error: 'token inválido' }, 400)
  const sa = parseServiceAccount(env)
  if (!sa) return json({ ok: false, reason: 'service_account_missing' })
  const projectId = projectOf(env, sa)
  const access = await getAccessToken(sa)
  const key = (await sha256Hex(token)).slice(0, 32)
  const field = `fcmTokens.t${key}`
  const url = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/users/${identity.uid}?updateMask.fieldPaths=${encodeURIComponent(field)}&mask.fieldPaths=uid`
  const fields = body.remove
    ? {}
    : {
        fcmTokens: {
          mapValue: {
            fields: {
              [`t${key}`]: {
                mapValue: {
                  fields: {
                    token: { stringValue: token },
                    platform: { stringValue: String(body.platform || 'android').slice(0, 16) },
                    updatedAt: { timestampValue: new Date().toISOString() },
                  },
                },
              },
            },
          },
        },
      }
  const res = await fetch(url, {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${access}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ fields }),
  })
  if (!res.ok) return json({ ok: false, error: `firestore ${res.status}` }, 502)
  return json({ ok: true })
}

/** Lee los tokens de un usuario (los más recientes primero). */
export function fcmTokensFromUserDoc(doc: Record<string, unknown> | null): string[] {
  const fields = (doc?.fields as Record<string, unknown> | undefined)?.fcmTokens as
    | { mapValue?: { fields?: Record<string, { mapValue?: { fields?: Record<string, { stringValue?: string; timestampValue?: string }> } }> } }
    | undefined
  const entries = Object.values(fields?.mapValue?.fields ?? {})
    .map((e) => ({ token: e.mapValue?.fields?.token?.stringValue, at: e.mapValue?.fields?.updatedAt?.timestampValue ?? '' }))
    .filter((e): e is { token: string; at: string } => Boolean(e.token))
    .sort((a, b) => b.at.localeCompare(a.at))
  return entries.slice(0, MAX_TOKENS_PER_USER).map((e) => e.token)
}

/** Envía un push a todos los móviles del usuario. Nunca lanza: devuelve cuántos se enviaron. */
export async function sendPushToUser(
  env: Env,
  uid: string,
  msg: PushMessage,
  preloadedUserDoc?: Record<string, unknown> | null,
): Promise<number> {
  try {
    const sa = parseServiceAccount(env)
    if (!sa) return 0
    const projectId = projectOf(env, sa)
    let doc = preloadedUserDoc
    if (doc === undefined) {
      const dsToken = await getAccessToken(sa)
      doc = await adminGetDocument(projectId, dsToken, `users/${uid}`)
    }
    const tokens = fcmTokensFromUserDoc(doc ?? null)
    if (!tokens.length) return 0
    const access = await getAccessToken(sa, FCM_SCOPE)
    let sent = 0
    for (const token of tokens) {
      const res = await fetch(`https://fcm.googleapis.com/v1/projects/${projectId}/messages:send`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${access}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: {
            token,
            notification: { title: msg.title, body: msg.body },
            data: { path: msg.path ?? '/', tag: msg.tag ?? '' },
            android: { priority: 'high', notification: { channel_id: 'avisos', tag: msg.tag || undefined } },
          },
        }),
      }).catch(() => null)
      if (res?.ok) sent += 1
    }
    return sent
  } catch (err) {
    console.warn('[push] send failed', err)
    return 0
  }
}
