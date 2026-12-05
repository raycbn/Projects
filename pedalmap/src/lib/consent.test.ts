import { beforeEach, describe, expect, it, vi } from 'vitest'
import { getConsent, hasAnalyticsConsent, setConsent } from '@/lib/consent'

describe('analytics consent persistence', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('starts undecided', () => {
    expect(getConsent()).toBeNull()
    expect(hasAnalyticsConsent()).toBe(false)
  })

  it('stores an explicit acceptance and dispatches the change event', () => {
    const listener = vi.fn()
    window.addEventListener('pedalmap:consent', listener)

    setConsent('accepted')

    expect(getConsent()).toBe('accepted')
    expect(hasAnalyticsConsent()).toBe(true)
    expect(listener).toHaveBeenCalledOnce()
    const event = listener.mock.calls[0]?.[0]
    expect(event).toBeDefined()
    expect((event as CustomEvent).detail).toBe('accepted')
    window.removeEventListener('pedalmap:consent', listener)
  })

  it('stores rejection and keeps optional analytics disabled', () => {
    setConsent('rejected')

    expect(getConsent()).toBe('rejected')
    expect(hasAnalyticsConsent()).toBe(false)
  })
})
