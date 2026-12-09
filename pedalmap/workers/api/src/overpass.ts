/**
 * Overpass (OpenStreetMap) queries shared by water sources and route POIs.
 *
 * overpass.openstreetmap.fr only serves whitelisted clients (403) and the main
 * instance is often at capacity, so several public instances are tried in order.
 * An instance that answers 200 with an HTML/XML error page is treated as a failure.
 */
export const OVERPASS_UPSTREAMS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.private.coffee/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
]

const USER_AGENT = 'PedalMap/1.0 (+https://pedalmap.es; route POIs and water)'

export interface OverpassElement {
  type?: string
  id?: number
  lat?: number
  lon?: number
  center?: { lat?: number; lon?: number }
  tags?: Record<string, string>
}

export async function runOverpass(
  query: string,
  options: { timeoutMs?: number; upstreams?: string[]; fetchImpl?: typeof fetch } = {},
): Promise<OverpassElement[] | null> {
  const upstreams = options.upstreams ?? OVERPASS_UPSTREAMS
  const doFetch = options.fetchImpl ?? fetch
  for (const upstream of upstreams) {
    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), options.timeoutMs ?? 20_000)
    try {
      const res = await doFetch(upstream, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          Accept: 'application/json',
          'User-Agent': USER_AGENT,
        },
        body: 'data=' + encodeURIComponent(query),
        signal: controller.signal,
      })
      if (!res.ok) continue
      const text = await res.text()
      let data: { elements?: OverpassElement[] }
      try {
        data = JSON.parse(text)
      } catch {
        continue // HTML error page («rate limited», «runtime error»…)
      }
      if (Array.isArray(data?.elements)) return data.elements
    } catch {
      // timeout / network: next instance
    } finally {
      clearTimeout(timeoutId)
    }
  }
  return null
}

export function elementPosition(el: OverpassElement): { lat: number; lon: number } | null {
  const lat = el.lat ?? el.center?.lat
  const lon = el.lon ?? el.center?.lon
  if (typeof lat !== 'number' || typeof lon !== 'number') return null
  return { lat, lon }
}

export async function sha256Hex(text: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('')
}
