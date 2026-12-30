export interface Env {
  /** S07: 'true' vuelve a Open-Meteo (solo con permiso comercial por escrito). Por defecto, MET Norway. */
  WEATHER_OPEN_METEO_ENABLED?: string
  /** S08: tarjeta regalo (Checkout de pago único + canje). Apagado salvo "true". */
  GIFT_CARDS_ENABLED?: string
  /** S12: prueba inversa de 14 días de Premium al registrarse. Apagada salvo "true". */
  REVERSE_TRIAL_ENABLED?: string
  ORS_API_KEY: string
  STRIPE_SECRET_KEY: string
  STRIPE_WEBHOOK_SECRET?: string
  FIREBASE_SERVICE_ACCOUNT?: string
  /** Optional server-only HMAC key for pseudonymizing anonymous guest quota markers. */
  GUEST_QUOTA_HMAC_SECRET?: string
  FIREBASE_PROJECT_ID: string
  /** Optional: bucket de Storage (por defecto <project>.firebasestorage.app). */
  FIREBASE_STORAGE_BUCKET?: string
  /** Opcional: cuenta de servicio con acceso a Play Console (si no, se usa FIREBASE_SERVICE_ACCOUNT). */
  PLAY_SERVICE_ACCOUNT?: string
  /** Secreto en la URL de push de Pub/Sub para /play/rtdn. */
  PLAY_RTDN_TOKEN?: string
  /** A06 · Play Integrity en /beta/claim, /play/verify y /play/gift: off (por defecto), monitor o enforce. */
  PLAY_INTEGRITY_MODE?: string
  /** A05 · destino del aviso de compras de Play sin verificar (por defecto soporte@pedalmap.es). */
  PLAY_ALERT_EMAIL?: string
  STRIPE_PRICE_MONTHLY: string
  STRIPE_PRICE_YEARLY: string
  /** Pack Grupeta 4 seats — 14,99 €/mes */
  STRIPE_PRICE_GRUPETA_MONTHLY?: string
  /** Pack Grupeta 4 seats — 119,99 €/año */
  STRIPE_PRICE_GRUPETA_YEARLY?: string
  APP_URL: string
  ALLOWED_ORIGINS?: string
  /** Optional: Stadia Maps API key → commercial Valhalla hosting. */
  STADIA_API_KEY?: string
  /** Local routing E2E only; bypasses auth/Firestore quotas solely on the loopback QA route. */
  E2E_LOCAL_TEST_MODE?: string
  /** Optional: self-hosted or public Valhalla base (default FOSSGIS). */
  VALHALLA_URL?: string
  /** Optional comma-separated emails granted Premium without Stripe. */
  PREMIUM_ALLOWLIST?: string
  /** Strava API application (optional legacy bridge — not shown in primary UI). */
  STRAVA_CLIENT_ID?: string
  STRAVA_CLIENT_SECRET?: string
  /** Polar AccessLink (admin.polaraccesslink.com). */
  POLAR_CLIENT_ID?: string
  POLAR_CLIENT_SECRET?: string
  /** Origen público del Worker (webhooks). Por defecto el de workers.dev. */
  API_ORIGIN?: string
  /** Official GPS cloud APIs (wrangler secret put). */
  WAHOO_CLIENT_ID?: string
  WAHOO_CLIENT_SECRET?: string
  WAHOO_WEBHOOK_TOKEN?: string
  IGPSPORT_CLIENT_ID?: string
  IGPSPORT_CLIENT_SECRET?: string
  IGPSPORT_WEBHOOK_TOKEN?: string
  IGPSPORT_AUTH_URL?: string
  IGPSPORT_TOKEN_URL?: string
  IGPSPORT_SCOPE?: string
  GARMIN_CLIENT_ID?: string
  GARMIN_CLIENT_SECRET?: string
  GARMIN_WEBHOOK_TOKEN?: string
  /** Optional Resend API key for transactional mail (alerts stub). */
  RESEND_API_KEY?: string
  /** Retention emails require explicit opt-in after a consent and copy review. */
  RETENTION_EMAILS_ENABLED?: string
  /** S10 · emails de ciclo de vida (bienvenida, primera ruta, fin de prueba, win-back, pago fallido). */
  LIFECYCLE_EMAILS_ENABLED?: string
  /** Optional From header, e.g. `PedalMap <aviso@pedalmap.es>`. */
  MAIL_FROM?: string
  /** Instagram Graph API (own PedalMap professional account). */
  INSTAGRAM_ACCESS_TOKEN?: string
  INSTAGRAM_IG_USER_ID?: string
  /** Default graph.instagram.com (no Facebook Page). Use graph.facebook.com if Page-linked. */
  INSTAGRAM_GRAPH_HOST?: string
  /** Shared secret for ops publish endpoint (header X-PedalMap-Ops-Token). */
  INSTAGRAM_OPS_TOKEN?: string
  /** Shared secret for reconcile endpoint (header X-PedalMap-Ops-Token). */
  RECONCILE_OPS_TOKEN?: string
  /** Set exactly to true only when Instagram credentials and an active campaign are configured. */
  SOCIAL_SCHEDULE_ENABLED?: string
  /** UTC start date YYYY-MM-DD for the 90-day SEO social campaign. */
  SOCIAL_CAMPAIGN_START?: string
}

export const ORS_BASE = 'https://api.heigit.org/openrouteservice'

export function allowedOrigins(env: Env): string[] {
  return (env.ALLOWED_ORIGINS || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
}

export function isOriginAllowed(env: Env, origin: string): boolean {
  if (!origin) return false
  const allowed = allowedOrigins(env)
  return allowed.includes('*') || allowed.includes(origin)
}

/** Prefer an explicitly allowlisted browser Origin (Hosting); else fall back to APP_URL.
 * Unlike CORS, redirects must never treat the wildcard origin as a trusted return URL.
 */
export function resolveAppUrl(env: Env, request: Request): string {
  const origin = request.headers.get('Origin') || ''
  if (origin && allowedOrigins(env).includes(origin)) return origin.replace(/\/+$/, '')
  return (env.APP_URL || '').replace(/\/+$/, '')
}

export function corsHeaders(env: Env, request: Request): HeadersInit {
  const origin = request.headers.get('Origin') || ''
  const allowed = allowedOrigins(env)
  const allowOrigin =
    origin && (allowed.includes(origin) || allowed.includes('*')) ? origin : allowed[0] || '*'
  return {
    'Access-Control-Allow-Origin': allowOrigin,
    'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
    'Access-Control-Allow-Headers':
      'Content-Type, Authorization, Stripe-Signature, X-PedalMap-Ops-Token, X-PedalMap-Platform, X-Play-Integrity',
    'Access-Control-Max-Age': '86400',
  }
}

export function json(data: unknown, status = 200, extra?: HeadersInit): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json',
      ...(extra || {}),
    },
  })
}
