import type { Env } from './types'
import { json } from './types'
import type { FirebaseIdentity } from './firebaseAuth'
import {
  publishPublicRouteShare,
  QuotaUnavailableError,
  type PublishShareInput,
} from './firestore'

function isRecord(v: unknown): v is Record<string, unknown> {
  return Boolean(v) && typeof v === 'object' && !Array.isArray(v)
}

function sanitizeRouteSegments(value: unknown): Record<string, unknown>[] | undefined {
  if (!Array.isArray(value)) return undefined
  const result = value.slice(0, 8).flatMap((raw): Record<string, unknown>[] => {
    if (!isRecord(raw) || !isRecord(raw.geometry)) return []
    const id = typeof raw.id === 'string' ? raw.id.trim().slice(0, 120) : ''
    const fromWaypointId =
      typeof raw.fromWaypointId === 'string' ? raw.fromWaypointId.trim().slice(0, 120) : ''
    const toWaypointId =
      typeof raw.toWaypointId === 'string' ? raw.toWaypointId.trim().slice(0, 120) : ''
    const mode = raw.mode
    if (!id || !fromWaypointId || !toWaypointId || (mode !== 'automatic' && mode !== 'manual')) {
      return []
    }

    const rawCoordinates = Array.isArray(raw.geometry.coordinates)
      ? raw.geometry.coordinates.slice(0, 1_000)
      : []
    const coordinates = rawCoordinates.flatMap((item) => {
      const lng = Array.isArray(item)
        ? Number(item[0])
        : isRecord(item)
          ? Number(item.lng)
          : Number.NaN
      const lat = Array.isArray(item)
        ? Number(item[1])
        : isRecord(item)
          ? Number(item.lat)
          : Number.NaN
      if (
        !Number.isFinite(lng) ||
        !Number.isFinite(lat) ||
        Math.abs(lng) > 180 ||
        Math.abs(lat) > 90
      ) return []
      return [{ lng, lat }]
    })
    if (coordinates.length < 2) return []
    return [{
      id,
      fromWaypointId,
      toWaypointId,
      mode,
      geometry: { type: 'LineString', coordinates },
    }]
  })
  return result.length ? result : undefined
}

function sanitizePayload(body: unknown): PublishShareInput {
  if (!isRecord(body)) throw new Error('invalid_body')
  const title = String(body.title || 'Ruta').slice(0, 120)
  const geometry = body.geometry
  const waypoints = body.waypoints
  const stats = body.stats
  if (!isRecord(geometry) || !Array.isArray(waypoints) || !isRecord(stats)) {
    throw new Error('missing_route_fields')
  }
  const coords = (geometry as { coordinates?: unknown }).coordinates
  if (!Array.isArray(coords) || coords.length < 2) throw new Error('invalid_geometry')

  const instructions = Array.isArray(body.instructions)
    ? body.instructions.filter((s): s is string => typeof s === 'string').slice(0, 80)
    : undefined
  const maneuvers = Array.isArray(body.maneuvers)
    ? body.maneuvers.flatMap((raw) => {
        if (!isRecord(raw) || !isRecord(raw.position)) return []
        const instruction = typeof raw.instruction === 'string' ? raw.instruction.trim() : ''
        const lat = raw.position.lat
        const lng = raw.position.lng
        const distanceMeters = raw.distanceMeters
        if (
          !instruction ||
          typeof lat !== 'number' ||
          typeof lng !== 'number' ||
          !Number.isFinite(lat) ||
          !Number.isFinite(lng) ||
          Math.abs(lat) > 90 ||
          Math.abs(lng) > 180 ||
          typeof distanceMeters !== 'number' ||
          !Number.isFinite(distanceMeters) ||
          distanceMeters < 0
        ) return []
        return [{
          instruction: instruction.slice(0, 180),
          position: { lat, lng },
          distanceMeters: Math.round(distanceMeters),
          ...(Number.isInteger(raw.type) ? { type: Number(raw.type) } : {}),
          ...(Array.isArray(raw.streetNames)
            ? { streetNames: raw.streetNames.filter((name): name is string => typeof name === 'string').slice(0, 4) }
            : {}),
          ...(Number.isInteger(raw.roundaboutExitCount)
            ? { roundaboutExitCount: Number(raw.roundaboutExitCount) }
            : {}),
          ...(Number.isFinite(raw.timeSeconds)
            ? { timeSeconds: Number(raw.timeSeconds) }
            : {}),
        }]
      }).slice(0, 120)
    : undefined

  return {
    title,
    description: body.description ? String(body.description).slice(0, 500) : undefined,
    type: String(body.type || 'a_to_b'),
    bikeType: String(body.bikeType || 'road'),
    preferences: Array.isArray(body.preferences) ? body.preferences : [],
    waypoints,
    geometry,
    elevationProfile: Array.isArray(body.elevationProfile) ? body.elevationProfile : [],
    stats: stats as Record<string, unknown>,
    circularDistanceMeters:
      typeof body.circularDistanceMeters === 'number' ? body.circularDistanceMeters : undefined,
    shareSlug: body.shareSlug ? String(body.shareSlug).slice(0, 80) : undefined,
    routeId: body.routeId ? String(body.routeId).slice(0, 128) : undefined,
    instructions,
    maneuvers,
    routeSegments: sanitizeRouteSegments(body.routeSegments),
  }
}

/** POST /routes/publish — Admin write of a public shareable route. */
export async function handlePublishRoute(
  request: Request,
  env: Env,
  identity: FirebaseIdentity,
): Promise<Response> {
  if (identity.isAnonymous) {
    return json(
      {
        error: 'Inicia sesión con una cuenta real para compartir.',
        code: 'auth_required',
      },
      401,
    )
  }

  let raw: unknown
  try {
    raw = await request.json()
  } catch {
    return json({ error: 'JSON inválido', code: 'invalid_json' }, 400)
  }

  let input: PublishShareInput
  try {
    input = sanitizePayload(raw)
  } catch (error) {
    const code = error instanceof Error ? error.message : 'invalid_body'
    return json({ error: 'Ruta incompleta para publicar', code }, 400)
  }

  try {
    // Wind alerts are managed only by the quota-aware /routes/wind-alert endpoint.
    // Public-share payloads intentionally cannot enable or reserve an alert slot.
    const published = await publishPublicRouteShare(env, identity.uid, input)
    return json({
      ok: true,
      routeId: published.routeId,
      shareSlug: published.shareSlug,
      path: `/route/${published.shareSlug}`,
    })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'publish_failed'
    if (error instanceof QuotaUnavailableError || message === 'quota_unavailable') {
      return json(
        { error: 'No se pudo verificar el límite de rutas guardadas. Inténtalo de nuevo.', code: 'quota_unavailable' },
        503,
      )
    }
    if (message === 'save_limit') {
      return json(
        {
          error: 'Has alcanzado el límite de rutas guardadas del plan Free.',
          code: 'save_limit',
        },
        403,
      )
    }
    if (message === 'route_forbidden') {
      return json(
        {
          error: 'No puedes publicar una ruta que no es tuya.',
          code: 'route_forbidden',
        },
        403,
      )
    }
    if (message === 'route_not_found') {
      return json({ error: 'La ruta no existe.', code: 'route_not_found' }, 404)
    }
    const errorName = error instanceof Error ? error.name : 'UnknownError'
    console.error('[publish-route] failed', { errorName })
    return json(
      { error: 'No se pudo publicar la ruta en este momento.', code: 'publish_failed' },
      500,
    )
  }
}
