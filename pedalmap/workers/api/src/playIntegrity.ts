/**
 * A06 · Play Integrity (cupo gratis de la API estándar).
 *
 * La app Android pide un token de integridad antes de llamar a `/beta/claim`,
 * `/play/verify` y `/play/gift` y lo manda en la cabecera `X-Play-Integrity`.
 * El `requestHash` liga el token a la acción y a la cuenta:
 * sha256(`pedalmap-integrity:<acción>:<uid>`) en hexadecimal.
 *
 * `PLAY_INTEGRITY_MODE`:
 * - `off` (por defecto): no se mira nada.
 * - `monitor`: se decodifica y se registra el veredicto, pero nunca se bloquea.
 * - `enforce`: sin token o con veredicto malo → 403. Si Google no responde o la
 *   API no está configurada se deja pasar (las compras ya se verifican con la
 *   Android Publisher API; esto es una capa extra, no la única).
 *
 * Credenciales: PLAY_SERVICE_ACCOUNT o FIREBASE_SERVICE_ACCOUNT, de un proyecto de
 * Google Cloud vinculado a la app en Play Console (Integridad de la app).
 */
import { getAccessToken } from './firestore'
import { PLAY_PACKAGE_NAME } from './playBilling'
import { json, type Env } from './types'

export const PLAY_INTEGRITY_HEADER = 'X-Play-Integrity'
const PLAY_INTEGRITY_SCOPE = 'https://www.googleapis.com/auth/playintegrity'
const DECODE_URL = `https://playintegrity.googleapis.com/v1/${PLAY_PACKAGE_NAME}:decodeIntegrityToken`
/** Un token estándar se pide justo antes de la llamada; más de 10 min es sospechoso. */
const MAX_TOKEN_AGE_MS = 10 * 60 * 1000
const MAX_TOKEN_LENGTH = 16_384

export type IntegrityAction = 'beta_claim' | 'play_verify' | 'play_gift'
export type IntegrityMode = 'off' | 'monitor' | 'enforce'

export type IntegrityPayload = {
  requestDetails?: { requestPackageName?: string; requestHash?: string; timestampMillis?: string }
  appIntegrity?: { appRecognitionVerdict?: string; packageName?: string }
  deviceIntegrity?: { deviceRecognitionVerdict?: string[] }
  accountDetails?: { appLicensingVerdict?: string }
}

export type IntegrityVerdict = { ok: true } | { ok: false; reason: string }

export function integrityMode(env: Env): IntegrityMode {
  const raw = String(env.PLAY_INTEGRITY_MODE ?? '').trim().toLowerCase()
  return raw === 'monitor' || raw === 'enforce' ? raw : 'off'
}

export async function integrityRequestHash(action: IntegrityAction, uid: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`pedalmap-integrity:${action}:${uid}`))
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('')
}

/** Veredicto mínimo: nuestra app, sin modificar, de Play, en un dispositivo íntegro y token reciente. */
export function evaluateIntegrity(
  payload: IntegrityPayload,
  expectedHash: string,
  nowMs = Date.now(),
): IntegrityVerdict {
  const req = payload.requestDetails ?? {}
  if (req.requestPackageName !== PLAY_PACKAGE_NAME) return { ok: false, reason: 'package' }
  if (req.requestHash !== expectedHash) return { ok: false, reason: 'request_hash' }
  const ts = Number(req.timestampMillis)
  if (!Number.isFinite(ts) || Math.abs(nowMs - ts) > MAX_TOKEN_AGE_MS) return { ok: false, reason: 'stale' }
  if (payload.appIntegrity?.appRecognitionVerdict !== 'PLAY_RECOGNIZED') return { ok: false, reason: 'app' }
  const device = payload.deviceIntegrity?.deviceRecognitionVerdict ?? []
  if (!device.includes('MEETS_DEVICE_INTEGRITY')) return { ok: false, reason: 'device' }
  return { ok: true }
}

function serviceAccount(env: Env): { client_email: string; private_key: string } | null {
  const raw = env.PLAY_SERVICE_ACCOUNT || env.FIREBASE_SERVICE_ACCOUNT
  if (!raw) return null
  try {
    return JSON.parse(raw) as { client_email: string; private_key: string }
  } catch {
    return null
  }
}

/** Decodifica el token con la API de Google. `null` = no se pudo (sin credenciales, API caída o no activada). */
export async function decodeIntegrityToken(
  env: Env,
  token: string,
  fetchImpl: typeof fetch = fetch,
  accessToken?: (sa: { client_email: string; private_key: string }) => Promise<string>,
): Promise<IntegrityPayload | 'invalid' | null> {
  const sa = serviceAccount(env)
  if (!sa) return null
  try {
    const bearer = accessToken ? await accessToken(sa) : await getAccessToken(sa, PLAY_INTEGRITY_SCOPE)
    const res = await fetchImpl(DECODE_URL, {
      method: 'POST',
      headers: { Authorization: `Bearer ${bearer}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ integrity_token: token }),
    })
    // 400 = token mal formado, caducado o de otra app: es un fallo del cliente, no de Google.
    if (res.status === 400) return 'invalid'
    if (!res.ok) {
      console.warn('[integrity] decode failed', { status: res.status })
      return null
    }
    const data = (await res.json()) as { tokenPayloadExternal?: IntegrityPayload }
    return data.tokenPayloadExternal ?? 'invalid'
  } catch (err) {
    console.warn('[integrity] decode error', { message: err instanceof Error ? err.message : String(err) })
    return null
  }
}

const BLOCKED_MESSAGE =
  'No hemos podido comprobar que la app viene de Google Play. Actualízala desde Play Store e inténtalo de nuevo.'

/**
 * Devuelve una respuesta 403 si hay que bloquear la petición, o `null` si puede seguir.
 * Nunca registra el token ni el uid.
 */
export async function checkPlayIntegrity(
  request: Request,
  env: Env,
  action: IntegrityAction,
  uid: string,
  deps: { fetchImpl?: typeof fetch; accessToken?: (sa: { client_email: string; private_key: string }) => Promise<string>; nowMs?: number } = {},
): Promise<Response | null> {
  const mode = integrityMode(env)
  if (mode === 'off') return null
  const token = (request.headers.get(PLAY_INTEGRITY_HEADER) ?? '').trim()
  let outcome: IntegrityVerdict
  if (!token || token.length > MAX_TOKEN_LENGTH) {
    outcome = { ok: false, reason: 'missing' }
  } else {
    const payload = await decodeIntegrityToken(env, token, deps.fetchImpl, deps.accessToken)
    if (payload === null) {
      console.log('[integrity]', { action, mode, result: 'unavailable' })
      return null
    }
    outcome =
      payload === 'invalid'
        ? { ok: false, reason: 'invalid' }
        : evaluateIntegrity(payload, await integrityRequestHash(action, uid), deps.nowMs)
  }
  console.log('[integrity]', { action, mode, result: outcome.ok ? 'ok' : outcome.reason })
  if (outcome.ok || mode === 'monitor') return null
  return json(
    { error: BLOCKED_MESSAGE, code: outcome.reason === 'missing' ? 'integrity_required' : 'integrity_failed' },
    403,
  )
}
