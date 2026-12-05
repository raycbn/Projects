import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { hasAnalyticsConsent } from '@/lib/consent'
import { disableAnalytics, trackPageview, ensureAnalyticsLoaded } from '@/lib/analytics'

/** Loads optional analytics after consent and stops it when consent is revoked. */
export function AnalyticsListener() {
  const { pathname, search } = useLocation()

  useEffect(() => {
    function onConsent() {
      if (hasAnalyticsConsent()) {
        ensureAnalyticsLoaded()
      } else {
        disableAnalytics()
      }
    }
    onConsent()
    window.addEventListener('pedalmap:consent', onConsent)
    return () => window.removeEventListener('pedalmap:consent', onConsent)
  }, [])

  useEffect(() => {
    if (!hasAnalyticsConsent()) return
    ensureAnalyticsLoaded()
    trackPageview(pathname + search)
  }, [pathname, search])

  return null
}
