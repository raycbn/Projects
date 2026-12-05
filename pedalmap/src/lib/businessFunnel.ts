import { getFirebaseAuth, isFirebaseConfigured } from '@/lib/firebase'

/**
 * Embudo de negocio (S06): el registro se apunta también en el servidor
 * (`businessEvents`, vía Worker) para medirlo sin depender del consentimiento
 * de analítica. Solo se envían método, acción de origen y campaña: nada personal.
 */

const CAMPAIGN_KEY = 'pedalmap_utm_campaign'
const CAMPAIGN_RE = /^[a-z0-9_.-]{1,40}$/i

function apiBase(): string {
  const url = import.meta.env.VITE_PEDALMAP_API_URL || import.meta.env.VITE_ROUTING_PROXY_URL || ''
  return typeof url === 'string' ? url.replace(/\/+$/, '') : ''
}

/** Keep the first `utm_campaign` of the session so a later signup can be attributed. */
export function rememberCampaignFromUrl(search: string, storage: Pick<Storage, 'getItem' | 'setItem'> | null = safeSession()): void {
  if (!storage) return
  try {
    const campaign = new URLSearchParams(search).get('utm_campaign')?.trim()
    if (!campaign || !CAMPAIGN_RE.test(campaign)) return
    if (storage.getItem(CAMPAIGN_KEY)) return
    storage.setItem(CAMPAIGN_KEY, campaign.toLowerCase())
  } catch {
    // Storage can be blocked (private mode); attribution is optional.
  }
}

export function rememberedCampaign(storage: Pick<Storage, 'getItem'> | null = safeSession()): string | undefined {
  try {
    const value = storage?.getItem(CAMPAIGN_KEY) ?? undefined
    return value && CAMPAIGN_RE.test(value) ? value : undefined
  } catch {
    return undefined
  }
}

function safeSession(): Storage | null {
  try {
    return typeof window !== 'undefined' ? window.sessionStorage : null
  } catch {
    return null
  }
}

export function signupEventBody(method: string, from?: string, campaign?: string): Record<string, string> {
  const body: Record<string, string> = { method }
  if (from) body.from = from
  if (campaign) body.campaign = campaign
  return body
}

/** Fire-and-forget; never blocks or breaks the signup flow. */
export function reportSignupEvent(method: string, from?: string): void {
  const base = apiBase()
  if (!base || !isFirebaseConfigured()) return
  void (async () => {
    try {
      const user = getFirebaseAuth().currentUser
      if (!user || user.isAnonymous) return
      const token = await user.getIdToken()
      await fetch(`${base}/me/signup-event`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify(signupEventBody(method, from, rememberedCampaign())),
        keepalive: true,
      })
    } catch {
      // Measurement must never interrupt the account flow.
    }
  })()
}
