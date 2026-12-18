import { alertCopy } from './alertsI18n'
import { normalizeEmailLocale } from './emailLocale'
import type { Env } from './types'
import { json, resolveAppUrl } from './types'
import type { FirebaseIdentity } from './firebaseAuth'
import { sendMail } from './mail'
import { readRouteOwnerBrief, readUserFollowNotifyTarget } from './firestore'
import { sendPushToUser } from './push'

type WindAlertBody = {
  locale?: string
  routeId?: string
  routeTitle?: string
  caption?: string
  score?: number
  startHour?: string
  endHour?: string
  /** false = solo push nativo (A03), sin email. */
  email?: boolean
}

/** Texto y destino del push de viento (A03). */
export function windPushMessage(
  body: Pick<WindAlertBody, 'routeId' | 'routeTitle' | 'caption' | 'score' | 'startHour' | 'locale'>,
): { title: string; body: string; path: string; tag: string } {
  const c = alertCopy(normalizeEmailLocale(body.locale))
  const title = String(body.routeTitle || c.yourRoute).slice(0, 120)
  const score = typeof body.score === 'number' ? Math.round(body.score) : null
  const caption = String(body.caption || '').slice(0, 200)
  const routeId = String(body.routeId || '').slice(0, 128)
  const text = [c.windBody(title, score != null ? ` (${score}/100)` : ''), caption ? c.windWhen(caption) : '']
    .filter(Boolean)
    .join(' ')
  return {
    title: 'PedalMap',
    body: text.slice(0, 240),
    path: '/my-routes',
    tag: `wind-${routeId}-${String(body.startHour || '').slice(0, 20)}`,
  }
}

/**
 * Opt-in wind alert email. Stubbed until RESEND_API_KEY is set.
 * From: aviso@pedalmap.es (or MAIL_FROM / noreply@).
 */
export async function handleWindAlertEmail(
  request: Request,
  env: Env,
  identity: FirebaseIdentity,
): Promise<Response> {
  if (identity.isAnonymous) {
    return json({ error: 'Se requiere una cuenta real' }, 401)
  }
  const body = (await request.json().catch(() => ({}))) as WindAlertBody

  // A03: push nativo a los móviles del usuario si tiene activadas las notificaciones.
  let push = false
  const target = await readUserFollowNotifyTarget(env, identity.uid).catch(() => null)
  if (target?.followAlertsPush) {
    push = (await sendPushToUser(env, identity.uid, windPushMessage(body))) > 0
  }
  if (body.email === false) {
    return json({ ok: true, sent: false, reason: 'email_not_requested', push })
  }

  const to = identity.email?.trim()
  if (!to) {
    return json({ error: 'La cuenta no tiene email' }, 400)
  }
  const c = alertCopy(normalizeEmailLocale(body.locale))
  const title = String(body.routeTitle || c.yourRoute).slice(0, 120)
  const caption = String(body.caption || '').slice(0, 200)
  const score = typeof body.score === 'number' ? Math.round(body.score) : null
  const appUrl = resolveAppUrl(env, request)
  const routePath = body.routeId ? `${appUrl}/ruta?routeId=${encodeURIComponent(body.routeId)}` : appUrl

  const scoreBit = score != null ? ` (${score}/100)` : ''
  const subject = c.windSubject(title)
  const text = [
    c.hello(),
    ``,
    c.windBody(title, scoreBit),
    caption ? c.windWhen(caption) : null,
    ``,
    c.openRoute(routePath),
    ``,
    `— PedalMap`,
    c.windFooter,
  ]
    .filter((line) => line != null)
    .join('\n')

  const result = await sendMail(env, {
    to,
    subject,
    text,
    from: env.MAIL_FROM || 'PedalMap <aviso@pedalmap.es>',
  })

  return json({
    ok: true,
    sent: result.sent,
    reason: result.reason,
    id: result.id,
    push,
  })
}

type FollowAlertBody = {
  followeeId?: string
  followerDisplayName?: string
}

function pwaInstallSteps(appUrl: string, c = alertCopy('es')): string {
  return c.pwaSteps(appUrl).join('\n')
}

/**
 * Notify followee that someone followed them (email + soft PWA guidance).
 * Soft-fails without RESEND / missing email so follow UX never breaks.
 */
export async function handleFollowAlertEmail(
  request: Request,
  env: Env,
  identity: FirebaseIdentity,
): Promise<Response> {
  if (identity.isAnonymous) {
    return json({ error: 'Se requiere una cuenta real' }, 401)
  }

  const body = (await request.json().catch(() => ({}))) as FollowAlertBody
  const followeeId = String(body.followeeId || '').trim()
  if (!followeeId || followeeId === identity.uid) {
    return json({ error: 'followeeId inválido' }, 400)
  }

  const appUrl = resolveAppUrl(env, request)
  const target = await readUserFollowNotifyTarget(env, followeeId)
  const c = alertCopy(normalizeEmailLocale(target?.locale))
  const followerName = String(body.followerDisplayName || c.aCyclist).slice(0, 80)
  if (!target) {
    return json({ ok: true, sent: false, reason: 'service_account_missing', push: false })
  }

  // Push nativo (app Android) para quien activó los avisos push de seguidores.
  let nativePush = 0
  if (target.followAlertsPush) {
    nativePush = await sendPushToUser(env, followeeId, {
      title: 'PedalMap',
      body: c.followBody(followerName),
      path: '/explorar',
      tag: `follow-${identity.uid}`,
    })
  }

  if (!target.followAlertsEmail) {
    return json({ ok: true, sent: false, reason: 'opted_out', push: nativePush > 0 })
  }

  const to = target.email?.trim()
  if (!to) {
    return json({ ok: true, sent: false, reason: 'no_followee_email', push: false })
  }

  const hasPwaPush = target.followAlertsPush && target.hasPushSubscription
  const subject = c.followSubject(followerName)
  const text = [
    c.hello(target.displayName),
    ``,
    c.followBody(followerName),
    c.followCommunity(`${appUrl}/explorar`),
    ``,
    hasPwaPush ? c.followPwa : pwaInstallSteps(appUrl, c),
    ``,
    `— PedalMap`,
    c.communityFooter,
  ].join('\n')

  const result = await sendMail(env, {
    to,
    subject,
    text,
    from: env.MAIL_FROM || 'PedalMap <aviso@pedalmap.es>',
  })

  return json({
    ok: true,
    sent: result.sent,
    reason: result.reason,
    id: result.id,
    push: hasPwaPush,
    pwaHint: !hasPwaPush,
  })
}

type RouteSavedBody = {
  locale?: string
  routeTitle?: string
  shareSlug?: string
  distanceMeters?: number
  elevationGainMeters?: number
}

type CheersAlertBody = {
  routeId?: string
  cheerDisplayName?: string
}

/**
 * Notify route owner that someone gave Cheers (email).
 * Soft-fails without RESEND / missing email so cheers UX never breaks.
 */
export async function handleCheersAlertEmail(
  request: Request,
  env: Env,
  identity: FirebaseIdentity,
): Promise<Response> {
  if (identity.isAnonymous) {
    return json({ error: 'Se requiere una cuenta real' }, 401)
  }

  const body = (await request.json().catch(() => ({}))) as CheersAlertBody
  const routeId = String(body.routeId || '').trim()
  if (!routeId) {
    return json({ error: 'routeId inválido' }, 400)
  }

  const appUrl = resolveAppUrl(env, request)
  const route = await readRouteOwnerBrief(env, routeId)
  if (!route) {
    return json({ ok: true, sent: false, reason: 'route_missing' })
  }
  if (!route.isPublic) {
    return json({ ok: true, sent: false, reason: 'route_private' })
  }
  if (route.userId === identity.uid) {
    return json({ ok: true, sent: false, reason: 'self_cheers' })
  }

  const target = await readUserFollowNotifyTarget(env, route.userId)
  const c = alertCopy(normalizeEmailLocale(target?.locale))
  const cheerName = String(body.cheerDisplayName || c.aCyclist).slice(0, 80)
  if (!target) {
    return json({ ok: true, sent: false, reason: 'service_account_missing' })
  }
  if (target.followAlertsPush) {
    await sendPushToUser(env, route.userId, {
      title: 'PedalMap',
      body: c.cheersBody(cheerName, route.title),
      path: route.shareSlug ? `/route/${encodeURIComponent(route.shareSlug)}` : '/explorar',
      tag: `cheers-${routeId}`,
    })
  }
  if (!target.followAlertsEmail) {
    return json({ ok: true, sent: false, reason: 'opted_out' })
  }
  const to = target.email?.trim()
  if (!to) {
    return json({ ok: true, sent: false, reason: 'no_owner_email' })
  }

  const link = route.shareSlug
    ? `${appUrl}/route/${encodeURIComponent(route.shareSlug)}`
    : `${appUrl}/explorar`
  const subject = c.cheersSubject(cheerName)
  const text = [
    c.hello(target.displayName),
    ``,
    c.cheersBody(cheerName, route.title),
    c.viewRoute(link),
    ``,
    `— PedalMap`,
    c.communityFooter,
  ].join('\n')

  const result = await sendMail(env, {
    to,
    subject,
    text,
    from: env.MAIL_FROM || 'PedalMap <aviso@pedalmap.es>',
  })

  return json({
    ok: true,
    sent: result.sent,
    reason: result.reason,
    id: result.id,
  })
}

/** Soft email after saving/publishing a route — never blocks the product path. */
export async function handleRouteSavedEmail(
  request: Request,
  env: Env,
  identity: FirebaseIdentity,
): Promise<Response> {
  if (identity.isAnonymous) {
    return json({ error: 'Se requiere una cuenta real' }, 401)
  }
  const to = identity.email?.trim()
  if (!to) {
    return json({ ok: true, sent: false, reason: 'no_email' })
  }

  const body = (await request.json().catch(() => ({}))) as RouteSavedBody
  const c = alertCopy(normalizeEmailLocale(body.locale))
  const title = String(body.routeTitle || c.yourRoute).slice(0, 120)
  const appUrl = resolveAppUrl(env, request)
  const link = body.shareSlug
    ? `${appUrl}/route/${encodeURIComponent(body.shareSlug)}`
    : `${appUrl}/my-routes`
  const dist =
    typeof body.distanceMeters === 'number'
      ? `${(body.distanceMeters / 1000).toFixed(1)} km`
      : null
  const elev =
    typeof body.elevationGainMeters === 'number'
      ? `+${Math.round(body.elevationGainMeters)} m`
      : null
  const stats = [dist, elev].filter(Boolean).join(' · ')

  const subject = c.savedSubject(title)
  const text = [
    c.hello(),
    ``,
    c.savedBody(title, stats),
    c.openIt(link),
    ``,
    c.savedNext,
    c.createAnother(`${appUrl}/route-planner`),
    ``,
    c.savedSign,
  ].join('\n')

  const result = await sendMail(env, {
    to,
    subject,
    text,
    from: env.MAIL_FROM || 'PedalMap <aviso@pedalmap.es>',
  })

  return json({ ok: true, sent: result.sent, reason: result.reason, id: result.id })
}
