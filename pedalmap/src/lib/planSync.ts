import { routingAuthHeaders } from '@/lib/routingAuth'

function safeErrorName(error: unknown): string {
  return error instanceof Error ? error.name : 'UnknownError'
}

function apiBase(): string | undefined {
  const proxy =
    import.meta.env.VITE_PEDALMAP_API_URL || import.meta.env.VITE_ROUTING_PROXY_URL
  if (typeof proxy !== 'string' || !proxy.trim()) return undefined
  return proxy.trim().replace(/\/+$/, '')
}

export type ServerEntitlements = {
  ok: boolean
  plan: 'free' | 'premium'
  allowlisted: boolean
  gpxExport: boolean
  freeGpxRemaining?: number | null
  maxRoutesSaved: number | null
  routesSaved: number
  canSaveRoute?: boolean
  /** S12: fin de la prueba inversa (ISO) si es lo que da Premium. */
  trialUntil?: string | null
}

/**
 * Persist ops allowlist Premium into Firestore via Worker Admin write.
 * Call after login so client entitlements match server plan.
 */
export async function syncServerPlan(): Promise<ServerEntitlements | null> {
  const base = apiBase()
  if (!base) return null
  try {
    const res = await fetch(`${base}/me/sync-plan`, {
      method: 'POST',
      headers: await routingAuthHeaders(),
    })
    if (!res.ok) {
      console.warn('[planSync] sync-plan', res.status)
      return null
    }
    return (await res.json()) as ServerEntitlements
  } catch (error) {
    console.warn('[planSync] sync-plan failed', { errorName: safeErrorName(error) })
    return null
  }
}

/** Fresh server entitlements (plan + GPX + save cap). */
export async function fetchServerEntitlements(): Promise<ServerEntitlements | null> {
  const base = apiBase()
  if (!base) return null
  try {
    const res = await fetch(`${base}/me/entitlements`, {
      method: 'GET',
      headers: await routingAuthHeaders({ Accept: 'application/json' }),
    })
    if (!res.ok) {
      console.warn('[planSync] entitlements', res.status)
      return null
    }
    return (await res.json()) as ServerEntitlements
  } catch (error) {
    console.warn('[planSync] entitlements failed', { errorName: safeErrorName(error) })
    return null
  }
}

/**
 * Server-enforced Free weekly GPX claim. Premium always ok.
 * Once this is called, any API or quota-check failure is denied rather than falling
 * back to the client counter; the local counter is not an authorization source.
 */
export async function claimServerGpxExport(): Promise<{
  allowed: boolean
  remaining: number | null
  error?: string
} | null> {
  const base = apiBase()
  if (!base) return { allowed: false, remaining: 0, error: 'quota_unavailable' }
  try {
    const headers = await routingAuthHeaders({ Accept: 'application/json' })
    const res = await fetch(`${base}/me/claim-gpx`, {
      method: 'POST',
      headers: headers,
      body: '{}',
    })
    const data = (await res.json().catch(() => ({}))) as {
      allowed?: boolean
      remaining?: number | null
      error?: string
      code?: string
    }
    if (res.status === 401) {
      console.warn('[planSync] claim-gpx unauthorized', { status: res.status })
    }
    if (res.status === 403) {
      console.warn('[planSync] claim-gpx 403: quota exceeded or forbidden')
      return { allowed: false, remaining: 0, error: data.code || data.error }
    }
    if (!res.ok) {
      console.warn('[planSync] claim-gpx', res.status)
      return {
        allowed: false,
        remaining: 0,
        error: data.error || data.code || 'quota_unavailable',
      }
    }
    return {
      allowed: data.allowed !== false,
      remaining: data.remaining ?? null,
      error: data.error || data.code,
    }
  } catch (error) {
    console.warn('[planSync] claim-gpx failed', { errorName: safeErrorName(error) })
    return { allowed: false, remaining: 0, error: 'quota_unavailable' }
  }
}
