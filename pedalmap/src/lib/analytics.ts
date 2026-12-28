import { hasAnalyticsConsent } from '@/lib/consent'

export type AnalyticsEvent =
  | 'route_created'
  | 'route_saved'
  | 'route_shared'
  | 'gpx_exported'
  | 'gpx_imported'
  | 'telegram_opened'
  | 'telegram_invite_shown'
  | 'telegram_invite_dismissed'
  | 'weather_forecast_loaded'
  | 'paywall_shown'
  | 'premium_clicked'
  | 'account_deleted'
  | 'premium_activated'
  | 'signup_started'
  | 'signup_completed'
  | 'signup_email_clicked'
  | 'login_existing_clicked'
  | 'auth_prompt_shown'
  | 'demo_planner_viewed'
  | 'demo_calculate_clicked'
  | 'activity_started'
  | 'activity_finished'
  | 'activity_shared'
  | 'activity_deleted'
  | 'gps_connect_started'
  | 'gps_disconnected'
  | 'gps_synced'
  | 'strava_connect_started'
  | 'strava_disconnected'
  | 'strava_activity_imported'
  | 'strava_sync_completed'
  | 'free_trial_used'
  | 'wind_alert_opt_in'
  | 'wind_alert_shown'
  | 'community_follow'
  | 'consent_updated'
  | 'page_view'
  | 'planner_recommendations_generated'
  | 'planner_alternative_selected'
  | 'planner_recommendation_selected'
  | 'route_context_water_loaded'
  | 'route_context_water_opened'
  | 'route_context_water_selected'
  | 'route_context_water_navigation_started'
  | 'route_context_weather_loaded'
  | 'route_context_weather_opened'
  | 'route_context_weather_point_selected'
  | 'route_context_departure_loaded'
  | 'route_context_departure_opened'
  | 'route_context_departure_selected'
  | 'route_context_departure_constraint_changed'
  | 'gift_page_viewed'
  | 'gift_checkout_clicked'
  | 'gift_code_shown'
  | 'gift_redeem_submitted'
  | 'gift_redeemed'
  | 'android_beta_step'
  | 'android_beta_banner'
  | 'nearby_opened'
  | 'language_changed'
  | 'ready_loop_clicked'
  | 'osm_route_clicked'

type Payload = Record<string, string | number | boolean | undefined>

const PLAUSIBLE_DOMAIN = (import.meta.env.VITE_PLAUSIBLE_DOMAIN as string | undefined)?.trim()
const GA_ID = (import.meta.env.VITE_GA_MEASUREMENT_ID as string | undefined)?.trim()

declare global {
  interface Window {
    plausible?: (event: string, options?: { props?: Record<string, string | number | boolean> }) => void
    gtag?: (...args: unknown[]) => void
    dataLayer?: unknown[]
  }
}

let loaded = false

function ensureGtagQueue(): void {
  window.dataLayer = window.dataLayer || []
  if (!window.gtag) {
    window.gtag = function gtag(...args: unknown[]) {
      window.dataLayer?.push(args)
    }
  }
}

/** Load optional analytics only after explicit consent. Pageviews are manual so revocation stops future sends. */
export function ensureAnalyticsLoaded(): void {
  if (typeof document === 'undefined' || !hasAnalyticsConsent()) return
  if (loaded) return
  loaded = true

  if (PLAUSIBLE_DOMAIN) {
    // The previous consent session may have replaced the callable with a no-op.
    window.plausible = undefined
    const script = document.createElement('script')
    script.defer = true
    script.dataset.domain = PLAUSIBLE_DOMAIN
    script.dataset.manual = 'true'
    script.dataset.pedalmapAnalytics = 'plausible'
    script.src = 'https://plausible.io/js/script.js'
    document.head.appendChild(script)
  }

  if (GA_ID) {
    const windowFlags = window as unknown as Record<string, unknown>
    windowFlags[`ga-disable-${GA_ID}`] = false
    ensureGtagQueue()
    window.gtag?.('consent', 'default', { analytics_storage: 'denied' })
    window.gtag?.('consent', 'update', { analytics_storage: 'granted' })
    window.gtag?.('js', new Date())
    window.gtag?.('config', GA_ID, { anonymize_ip: true, send_page_view: false })

    const script = document.createElement('script')
    script.async = true
    script.dataset.pedalmapAnalytics = 'ga4'
    script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(GA_ID)}`
    document.head.appendChild(script)
  }
}

/** Stop optional analytics immediately when consent is rejected or withdrawn. */
export function disableAnalytics(): void {
  loaded = false
  if (typeof document !== 'undefined') {
    document.querySelectorAll('script[data-pedalmap-analytics]').forEach((script) => script.remove())
  }

  if (GA_ID && typeof window !== 'undefined') {
    const windowFlags = window as unknown as Record<string, unknown>
    windowFlags[`ga-disable-${GA_ID}`] = true
    if (window.gtag) {
      window.gtag('consent', 'update', { analytics_storage: 'denied' })
    }
  }

  // Plausible runs in manual pageview mode; replacing the callable prevents further event sends.
  if (typeof window !== 'undefined') {
    window.plausible = () => undefined
  }
}

export function trackPageview(path: string): void {
  if (!hasAnalyticsConsent()) return
  ensureAnalyticsLoaded()
  try {
    window.plausible?.('pageview', { props: { path } })
    if (GA_ID && window.gtag) {
      window.gtag('event', 'page_view', { page_path: path })
    }
  } catch {
    // Analytics must never interrupt app navigation.
  }
}

/** Privacy-first analytics: no events are sent without optional analytics consent. */
export function track(event: AnalyticsEvent, payload: Payload = {}): void {
  if (import.meta.env.DEV) {
    console.info('[analytics]', event, payload)
  }
  if (!hasAnalyticsConsent()) return

  ensureAnalyticsLoaded()

  try {
    const props: Record<string, string | number | boolean> = {}
    for (const [key, value] of Object.entries(payload)) {
      if (value !== undefined) props[key] = value
    }
    window.plausible?.(event, Object.keys(props).length ? { props } : undefined)
    if (GA_ID && window.gtag) {
      window.gtag('event', event, props)
    }
  } catch {
    // Analytics must never interrupt app behavior.
  }
}
