import type { Env } from './types'
import { json } from './types'
import { selectWeatherProvider, WeatherUpstreamError } from './weatherProviders'

/** Respuestas buenas: 30 min en caché (MET pide respetar `Expires`, ~30 min). */
const CACHE_OK = 'public, max-age=1800'
/** Respuestas degradadas: 5 min, para no martillear al proveedor si falla. */
const CACHE_DEGRADED = 'public, max-age=300'

export async function handleWeatherForecast(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url)
  const lat = url.searchParams.get('lat')
  const lng = url.searchParams.get('lng')

  if (!lat || !lng) {
    return json({ error: 'lat and lng required' }, 400)
  }

  const latNum = Number(lat)
  const lngNum = Number(lng)
  if (!Number.isFinite(latNum) || !Number.isFinite(lngNum)) {
    return json({ error: 'invalid coordinates' }, 400)
  }

  const provider = selectWeatherProvider(env)
  // Siempre 7 días aguas arriba: una sola entrada de caché por punto.
  const upstreamDays = 7
  const latKey = Number(latNum.toFixed(2))
  const lngKey = Number(lngNum.toFixed(2))
  const cacheKey = `https://cache.pedalmap.internal/weather/${provider.id}/${latKey.toFixed(2)},${lngKey.toFixed(2)},${upstreamDays}`

  let cached: Response | undefined
  try {
    cached = await caches.default.match(cacheKey)
  } catch {
    // Cache API failures must not break the endpoint.
  }
  if (cached) {
    return cached
  }

  const store = async (body: Response): Promise<Response> => {
    try { await caches.default.put(cacheKey, body.clone()) } catch { /* cache non-fatal */ }
    return body
  }

  let result
  try {
    result = await provider.fetchForecast(latKey, lngKey, upstreamDays)
  } catch (err) {
    const reason =
      err instanceof WeatherUpstreamError
        ? err.reason
        : err instanceof Error
          ? err.message
          : 'upstream_network_error'
    return store(
      json({ forecast: null, degraded: true, reason, provider: provider.id }, 200, {
        'Cache-Control': CACHE_DEGRADED,
      }),
    )
  }

  const forecast = {
    latitude: result.latitude,
    longitude: result.longitude,
    timezone: result.timezone,
    routeBearingDeg: null,
    routeBearingLabel: null,
    hours: result.hours,
    windows: [],
    attribution: provider.attribution,
    attributionUrl: provider.attributionUrl,
    provider: provider.id,
  }

  return store(json({ forecast }, 200, { 'Cache-Control': CACHE_OK }))
}
