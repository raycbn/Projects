/**
 * Polar AccessLink v3 — API oficial y gratuita: OAuth2 + webhook EXERCISE + GPX.
 * https://www.polar.com/accesslink-api/
 * Alta: cualquier cuenta Polar Flow crea el cliente en https://admin.polaraccesslink.com
 * → secrets POLAR_CLIENT_ID / POLAR_CLIENT_SECRET en el Worker. El webhook se crea solo (cron).
 */
import type { Env } from '../types'
import { json } from '../types'
import type { FirebaseIdentity } from '../firebaseAuth'
import { listGpsConnections, writeGpsConnection, writeGpsProviderIndex } from '../firestore'
import { appRedirect, makeOAuthState, parseOAuthState, workerCallbackUrl } from './oauthState'
import { persistProviderActivity } from './persist'
import { resolveUidForProviderUser } from './lookup'

const AUTHORIZE = 'https://flow.polar.com/oauth2/authorization'
const TOKEN = 'https://polarremote.com/v2/oauth2/token'
const API = 'https://www.polaraccesslink.com/v3'

function secrets(env: Env): { id: string; secret: string } | null {
  if (!env.POLAR_CLIENT_ID || !env.POLAR_CLIENT_SECRET) return null
  return { id: env.POLAR_CLIENT_ID, secret: env.POLAR_CLIENT_SECRET }
}

function basic(s: { id: string; secret: string }): string {
  return `Basic ${btoa(`${s.id}:${s.secret}`)}`
}

export async function handlePolarOAuthStart(request: Request, env: Env, identity: FirebaseIdentity): Promise<Response> {
  const s = secrets(env)
  if (!s) return json({ error: 'Polar no configurado', code: 'gps_not_configured' }, 503)
  const params = new URLSearchParams({
    response_type: 'code',
    client_id: s.id,
    redirect_uri: workerCallbackUrl(request, 'polar'),
    scope: 'accesslink.read_all',
    state: await makeOAuthState(s.secret, identity.uid, 'polar'),
  })
  return json({ ok: true, url: `${AUTHORIZE}?${params}` })
}

export async function handlePolarOAuthCallback(request: Request, env: Env): Promise<Response> {
  const s = secrets(env)
  if (!s) return appRedirect(env, false, 'polar', 'not_configured')
  const url = new URL(request.url)
  if (url.searchParams.get('error')) {
    return appRedirect(env, false, 'polar', url.searchParams.get('error') === 'access_denied' ? 'access_denied' : 'oauth_error')
  }
  const code = url.searchParams.get('code')
  const state = url.searchParams.get('state')
  if (!code || !state) return appRedirect(env, false, 'polar', 'missing_code')
  const uid = await parseOAuthState(s.secret, state, 'polar')
  if (!uid) return appRedirect(env, false, 'polar', 'bad_state')

  const tokenRes = await fetch(TOKEN, {
    method: 'POST',
    headers: {
      Authorization: basic(s),
      'Content-Type': 'application/x-www-form-urlencoded',
      Accept: 'application/json;charset=UTF-8',
    },
    body: new URLSearchParams({ grant_type: 'authorization_code', code, redirect_uri: workerCallbackUrl(request, 'polar') }),
  })
  const token = (await tokenRes.json().catch(() => ({}))) as { access_token?: string; x_user_id?: number; expires_in?: number }
  if (!tokenRes.ok || !token.access_token || !token.x_user_id) {
    console.error('[polar] token exchange failed', { status: tokenRes.status })
    return appRedirect(env, false, 'polar', 'token')
  }

  // Registro del usuario en AccessLink (409 = ya registrado: correcto).
  const reg = await fetch(`${API}/users`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token.access_token}`, 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ 'member-id': uid }),
  })
  if (!reg.ok && reg.status !== 409) {
    console.error('[polar] register failed', { status: reg.status })
    return appRedirect(env, false, 'polar', 'register')
  }

  const externalUserId = String(token.x_user_id)
  await writeGpsConnection(env, uid, {
    provider: 'polar',
    externalUserId,
    accessToken: token.access_token,
    // Polar no da refresh token: el acceso dura años; si caduca, se vuelve a conectar.
    refreshToken: '',
    expiresAt: Math.floor(Date.now() / 1000) + Number(token.expires_in || 10 * 365 * 24 * 3600),
    scope: 'accesslink.read_all',
  })
  await writeGpsProviderIndex(env, 'polar', externalUserId, uid)
  return appRedirect(env, true, 'polar')
}

type PolarExercise = {
  id?: string
  sport?: string
  detailed_sport_info?: string
  start_time?: string
  start_time_utc_offset?: number
  duration?: string
  distance?: number
  heart_rate?: { average?: number }
  has_route?: boolean
}

/** «PT1H32M10.5S» → segundos. */
export function isoDurationSeconds(value: string | undefined): number {
  const m = String(value ?? '').match(/^P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?(?:([\d.]+)S)?$/)
  if (!m) return 0
  return Number(m[1] || 0) * 86400 + Number(m[2] || 0) * 3600 + Number(m[3] || 0) * 60 + Math.round(Number(m[4] || 0))
}

export function isCyclingSport(ex: PolarExercise): boolean {
  return /CYCL|BIK|MTB|GRAVEL/i.test(`${ex.sport ?? ''} ${ex.detailed_sport_info ?? ''}`)
}

function bikeTypeFor(ex: PolarExercise): 'road' | 'mtb' | 'gravel' | 'urban' | 'ebike' {
  const s = `${ex.sport ?? ''} ${ex.detailed_sport_info ?? ''}`
  if (/MOUNTAIN|MTB/i.test(s)) return 'mtb'
  if (/GRAVEL/i.test(s)) return 'gravel'
  if (/E_?BIKE|ELECTRIC/i.test(s)) return 'ebike'
  return 'road'
}

/** GPX mínimo: puntos con lat/lon y, si existen, altitud y hora. */
export function parseGpxPoints(gpx: string): Array<{ lat: number; lng: number; ele?: number; time?: string }> {
  const out: Array<{ lat: number; lng: number; ele?: number; time?: string }> = []
  const re = /<trkpt\b([^>]*?)(?:\/>|>([\s\S]*?)<\/trkpt>)/g
  let m: RegExpExecArray | null
  while ((m = re.exec(gpx))) {
    const lat = Number(m[1].match(/\blat="([-\d.]+)"/)?.[1])
    const lng = Number(m[1].match(/\blon="([-\d.]+)"/)?.[1])
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) continue
    const inner = m[2] ?? ''
    const ele = inner.match(/<ele>([-\d.]+)<\/ele>/)
    const time = inner.match(/<time>([^<]+)<\/time>/)
    out.push({ lat, lng, ele: ele ? Number(ele[1]) : undefined, time: time?.[1] })
  }
  return out
}

function elevationGain(points: Array<{ ele?: number }>): number {
  let gain = 0
  let anchor: number | undefined
  for (const p of points) {
    if (!Number.isFinite(p.ele)) continue
    if (anchor === undefined) anchor = p.ele!
    const d = p.ele! - anchor
    if (d >= 3) {
      gain += d
      anchor = p.ele!
    } else if (d <= -3) anchor = p.ele!
  }
  return Math.round(gain)
}

async function importExercise(env: Env, uid: string, accessToken: string, exerciseId: string): Promise<string> {
  const headers = { Authorization: `Bearer ${accessToken}`, Accept: 'application/json' }
  const exRes = await fetch(`${API}/exercises/${encodeURIComponent(exerciseId)}`, { headers })
  if (!exRes.ok) return `exercise_${exRes.status}`
  const ex = (await exRes.json()) as PolarExercise
  if (!isCyclingSport(ex)) return 'not_bike'
  const gpxRes = await fetch(`${API}/exercises/${encodeURIComponent(exerciseId)}/gpx`, {
    headers: { Authorization: `Bearer ${accessToken}`, Accept: 'application/gpx+xml' },
  })
  if (!gpxRes.ok) return gpxRes.status === 204 || gpxRes.status === 404 ? 'no_gps' : `gpx_${gpxRes.status}`
  const points = parseGpxPoints(await gpxRes.text())
  if (points.length < 2) return 'no_gps'

  const startedAt = ex.start_time ? new Date(ex.start_time).toISOString() : points[0].time ?? new Date().toISOString()
  const duration = isoDurationSeconds(ex.duration)
  const step = Math.max(1, Math.ceil(points.length / 3500))
  const track = points
    .filter((_, i) => i % step === 0 || i === points.length - 1)
    .map((p) => ({
      position: { lat: p.lat, lng: p.lng },
      elevationMeters: Number.isFinite(p.ele) ? p.ele : undefined,
      recordedAt: p.time ?? startedAt,
    }))
  const { created } = await persistProviderActivity(env, uid, {
    provider: 'polar',
    externalId: `polar:${exerciseId}`,
    title: 'Salida Polar',
    bikeType: bikeTypeFor(ex),
    startedAt,
    finishedAt: duration ? new Date(Date.parse(startedAt) + duration * 1000).toISOString() : undefined,
    track,
    stats: {
      distanceMeters: Math.round(ex.distance || 0),
      durationSeconds: duration,
      elevationGainMeters: elevationGain(points),
      averageHeartRateBpm: ex.heart_rate?.average,
    },
  })
  return created ? 'imported' : 'duplicate'
}

/** Webhook EXERCISE de Polar (y PING al crearlo). */
export async function handlePolarWebhook(request: Request, env: Env, ctx?: ExecutionContext): Promise<Response> {
  let body: { event?: string; user_id?: number; entity_id?: string }
  try {
    body = (await request.json()) as typeof body
  } catch {
    return json({ ok: true })
  }
  if (body.event !== 'EXERCISE' || !body.user_id || !body.entity_id) return json({ ok: true })
  const work = (async () => {
    const uid = await resolveUidForProviderUser(env, 'polar', String(body.user_id))
    if (!uid) return 'unmatched'
    const conn = (await listGpsConnections(env, uid)).find((c) => c.provider === 'polar')
    if (!conn) return 'no_connection'
    return importExercise(env, uid, conn.accessToken, String(body.entity_id))
  })()
    .then((r) => console.log('[polar webhook]', r))
    .catch((err) => console.error('[polar webhook] failed', { errorName: err instanceof Error ? err.name : 'UnknownError' }))
  if (ctx) ctx.waitUntil(work)
  else await work
  return json({ ok: true })
}

/** «Traer salidas»: ejercicios de los últimos 30 días. */
export async function syncPolarRecent(env: Env, identity: FirebaseIdentity): Promise<Response> {
  const conn = (await listGpsConnections(env, identity.uid)).find((c) => c.provider === 'polar')
  if (!conn) return json({ error: 'Polar no conectado', code: 'gps_not_connected' }, 401)
  const res = await fetch(`${API}/exercises`, { headers: { Authorization: `Bearer ${conn.accessToken}`, Accept: 'application/json' } })
  if (res.status === 401) return json({ error: 'Vuelve a conectar Polar', code: 'gps_reauth' }, 401)
  if (!res.ok) return json({ error: 'Polar no responde', code: 'gps_upstream' }, 502)
  const list = (await res.json()) as PolarExercise[]
  let imported = 0
  let skipped = 0
  for (const ex of (Array.isArray(list) ? list : []).slice(-20)) {
    if (!ex.id || !isCyclingSport(ex)) {
      skipped += 1
      continue
    }
    const r = await importExercise(env, identity.uid, conn.accessToken, ex.id)
    if (r === 'imported') imported += 1
    else skipped += 1
  }
  return json({ ok: true, imported, skipped })
}

/** Crea el webhook de Polar si no existe (cron diario). */
export async function ensurePolarWebhook(env: Env, workerOrigin: string): Promise<string> {
  const s = secrets(env)
  if (!s) return 'not_configured'
  const headers = { Authorization: basic(s), Accept: 'application/json', 'Content-Type': 'application/json' }
  const list = await fetch(`${API}/webhooks`, { headers })
  if (!list.ok) return `list_${list.status}`
  const data = (await list.json().catch(() => ({}))) as { data?: Array<{ url?: string }> }
  const url = `${workerOrigin}/gps/polar/webhook`
  if ((data.data ?? []).some((w) => w.url === url)) return 'exists'
  const res = await fetch(`${API}/webhooks`, { method: 'POST', headers, body: JSON.stringify({ events: ['EXERCISE'], url }) })
  return res.ok ? 'created' : `create_${res.status}`
}
