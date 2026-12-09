import type { Env } from './types'
import { json } from './types'
import { deleteStravaConnection, writeGpsProviderIndex } from './firestore'
import { buildStravaActivity, requireStrava, stravaConfigured } from './strava'
import { resolveUidForProviderUser } from './gps/lookup'
import { persistProviderActivity } from './gps/persist'

/**
 * Subida automática desde Strava (webhook de Strava, «push subscription»).
 * Solo actividades del propio usuario y solo para él: Strava prohíbe mostrar sus
 * datos a otros usuarios, así que lo importado de Strava nunca se hace público.
 */

const STRAVA_API = 'https://www.strava.com/api/v3'
const BIKE = /ride|cycl|gravel|mountain|ebike|velomobile|handcycle/i

/** Token de verificación derivado del secreto (no hace falta un secreto nuevo). */
export async function stravaVerifyToken(env: Env): Promise<string> {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(env.STRAVA_CLIENT_SECRET || ''),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  )
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode('pedalmap-strava-webhook'))
  return [...new Uint8Array(sig)].slice(0, 12).map((b) => b.toString(16).padStart(2, '0')).join('')
}

/** GET /strava/webhook — validación de la suscripción. */
export async function handleStravaWebhookVerify(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url)
  const mode = url.searchParams.get('hub.mode')
  const token = url.searchParams.get('hub.verify_token')
  const challenge = url.searchParams.get('hub.challenge')
  if (mode !== 'subscribe' || !challenge || !stravaConfigured(env)) return json({ error: 'bad request' }, 400)
  if (token !== (await stravaVerifyToken(env))) return json({ error: 'forbidden' }, 403)
  return json({ 'hub.challenge': challenge })
}

type StravaEvent = {
  object_type?: 'activity' | 'athlete'
  aspect_type?: 'create' | 'update' | 'delete'
  object_id?: number
  owner_id?: number
  updates?: Record<string, string>
}

export async function processStravaEvent(env: Env, event: StravaEvent): Promise<string> {
  const owner = event.owner_id ? String(event.owner_id) : ''
  if (!owner) return 'no_owner'
  const uid = await resolveUidForProviderUser(env, 'strava', owner)
  if (!uid) return 'unmatched'

  if (event.object_type === 'athlete' && event.updates?.authorized === 'false') {
    await writeGpsProviderIndex(env, 'strava', owner, null)
    await deleteStravaConnection(env, uid)
    return 'deauthorized'
  }
  if (event.object_type !== 'activity' || event.aspect_type !== 'create' || !event.object_id) return 'ignored'

  const conn = await requireStrava(env, uid)
  if (conn instanceof Response) return 'no_connection'
  const built = await buildStravaActivity(conn.accessToken, event.object_id, uid)
  if (built instanceof Response) return 'fetch_failed'
  if (!BIKE.test(built.sportType)) return 'not_bike'
  if (built.track.length < 2) return 'no_gps'
  const { created } = await persistProviderActivity(env, uid, {
    provider: 'strava',
    externalId: built.externalId,
    title: built.title,
    bikeType: built.bikeType,
    startedAt: built.startedAt,
    finishedAt: built.finishedAt,
    track: built.track,
    stats: built.stats,
  })
  return created ? 'imported' : 'duplicate'
}

/** POST /strava/webhook — Strava exige respuesta en 2 s: se procesa en segundo plano. */
export async function handleStravaWebhookEvent(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
  let event: StravaEvent
  try {
    event = (await request.json()) as StravaEvent
  } catch {
    return json({ ok: true })
  }
  ctx.waitUntil(
    processStravaEvent(env, event)
      .then((result) => console.log('[strava webhook]', result))
      .catch((err) => console.error('[strava webhook] failed', { errorName: err instanceof Error ? err.name : 'UnknownError' })),
  )
  return json({ ok: true })
}

/** Crea la suscripción del webhook si no existe (se llama desde el cron diario). */
export async function ensureStravaSubscription(env: Env, workerOrigin: string): Promise<string> {
  if (!stravaConfigured(env)) return 'not_configured'
  const id = env.STRAVA_CLIENT_ID || ''
  const secret = env.STRAVA_CLIENT_SECRET || ''
  const list = await fetch(`${STRAVA_API}/push_subscriptions?client_id=${encodeURIComponent(id)}&client_secret=${encodeURIComponent(secret)}`)
  if (!list.ok) return `list_${list.status}`
  const subs = (await list.json()) as Array<{ callback_url?: string }>
  const callback = `${workerOrigin}/strava/webhook`
  if (subs.some((s) => s.callback_url === callback)) return 'exists'
  if (subs.length > 0) return 'other_subscription'
  const body = new URLSearchParams({
    client_id: id,
    client_secret: secret,
    callback_url: callback,
    verify_token: await stravaVerifyToken(env),
  })
  const res = await fetch(`${STRAVA_API}/push_subscriptions`, { method: 'POST', body })
  return res.ok ? 'created' : `create_${res.status}`
}
