import { beforeEach, describe, expect, it, vi } from 'vitest'
import { setConsent } from '@/lib/consent'
import { disableAnalytics, ensureAnalyticsLoaded, track, trackPageview } from '@/lib/analytics'

describe('optional analytics lifecycle', () => {
  beforeEach(() => {
    localStorage.clear()
    document.head.querySelectorAll('script[data-pedalmap-analytics]').forEach((node) => node.remove())
    window.plausible = vi.fn()
    window.gtag = vi.fn()
  })

  it('does not load scripts or send events before consent', () => {
    ensureAnalyticsLoaded()
    track('route_created')
    trackPageview('/test')

    expect(document.head.querySelectorAll('script[data-pedalmap-analytics]')).toHaveLength(0)
    expect(window.plausible).not.toHaveBeenCalled()
    expect(window.gtag).not.toHaveBeenCalled()
  })

  it('does not send events after consent is rejected', () => {
    setConsent('rejected')
    track('route_created')
    trackPageview('/test')

    expect(window.plausible).not.toHaveBeenCalled()
    expect(window.gtag).not.toHaveBeenCalled()
  })

  it('stops future events and removes injected analytics script tags on revocation', () => {
    document.head.innerHTML = '<script data-pedalmap-analytics="ga4"></script>'
    setConsent('accepted')
    disableAnalytics()

    track('route_created')
    trackPageview('/test')

    expect(document.head.querySelectorAll('script[data-pedalmap-analytics]')).toHaveLength(0)
    expect(window.plausible?.('route_created')).toBeUndefined()
  })
})
