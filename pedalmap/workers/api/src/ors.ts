import type { Env } from './types'
import { ORS_BASE, json } from './types'

const PROFILE_RE = /^cycling-(regular|road|mountain|electric)$/

export async function handleOrsProxy(
  request: Request,
  env: Env,
  path: string,
  maxRouteOptions: 2 | 3 = 3,
): Promise<Response> {
  if (!env.ORS_API_KEY) {
    return json({ error: 'ORS_API_KEY not configured on worker' }, 500)
  }

  const match = path.match(/\/v2\/directions\/(cycling-(?:regular|road|mountain|electric))\/geojson\/?$/)
  const profile = match?.[1]
  if (!profile || !PROFILE_RE.test(profile)) {
    return json(
      {
        error: 'Invalid cycling profile',
        hint: 'POST /v2/directions/{cycling-*}/geojson',
      },
      400,
    )
  }

  let body = await request.text()
  try {
    const parsed = JSON.parse(body) as unknown
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      const payload = parsed as Record<string, unknown>
      let changed = false
      if ('pedalmapPreferences' in payload) {
        delete payload.pedalmapPreferences
        changed = true
      }
      const alternatives = payload.alternative_routes
      if (alternatives && typeof alternatives === 'object' && !Array.isArray(alternatives)) {
        const optionPayload = alternatives as Record<string, unknown>
        const requested = Number(optionPayload.target_count)
        if (Number.isFinite(requested) && requested > maxRouteOptions) {
          optionPayload.target_count = maxRouteOptions
          changed = true
        }
      }
      if (changed) body = JSON.stringify(payload)
    }
  } catch {
    // Leave malformed JSON unchanged so the upstream response remains authoritative.
  }
  let upstream: Response
  try {
    upstream = await fetch(`${ORS_BASE}/v2/directions/${profile}/geojson`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json, application/geo+json',
        Authorization: env.ORS_API_KEY,
      },
      body,
    })
  } catch {
    return json(
      {
        error: 'ORS network error',
        message: 'No se pudo conectar con el proveedor de rutas.',
        code: 'provider_unavailable',
        profile,
        maintenance: false,
      },
      502,
    )
  }

  const text = await upstream.text()
  const contentType = upstream.headers.get('Content-Type') || ''
  const looksHtml = contentType.includes('text/html') || text.trimStart().startsWith('<!')
  const maintenance =
    upstream.status === 503 || text.toLowerCase().includes('down for maintenance')

  // Normalize HeiGIT HTML maintenance pages so the SPA always gets JSON.
  if (maintenance || (looksHtml && upstream.status >= 500)) {
    return json(
      {
        error: 'OpenRouteService temporarily unavailable',
        maintenance: true,
        profile,
        status: upstream.status,
      },
      503,
    )
  }

  if (!upstream.ok) {
    if (upstream.status === 404) {
      return json({ error: 'No route found', code: 'no_route', profile }, 404)
    }
    if (upstream.status === 429) {
      return json({ error: 'Rate limit exceeded', code: 'rate_limited', profile }, 429)
    }
    return json(
      {
        error: 'Routing provider request failed',
        code: 'provider_error',
        profile,
        maintenance: false,
      },
      upstream.status >= 500 ? 502 : upstream.status,
    )
  }

  return new Response(text, {
    status: upstream.status,
    headers: {
      'Content-Type': contentType.includes('json') ? contentType : 'application/json',
    },
  })
}
