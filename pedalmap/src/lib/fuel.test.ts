import { describe, expect, it, vi, afterEach } from 'vitest'

const platform = vi.hoisted(() => ({ value: 'web' as 'web' | 'android' }))
vi.mock('@capacitor/core', () => ({
  Capacitor: {
    getPlatform: () => platform.value,
    isNativePlatform: () => platform.value !== 'web',
  },
}))

import { buildFuelStandaloneUrl, buildFuelUrl, canShowFuelCta, getFuelAuthProvider, isFuelEmbeddedApp, openFuelStandaloneWindow } from '@/lib/fuel'

/**
 * Popup blocker handling is exercised through openFuelStandaloneWindow in fuel.ts.
 *
 * Expected flow:
 *  1. window.open('about:blank', '_blank')  // synchronous, inside click handler, WITHOUT noopener
 *  2. if null → popup blocked → abort (no second window.open)
 *  3. fuelWindow.opener = null               // manual opener nullification for security
 *  4. await getIdToken()
 *  5. await mintCustomTokenFromIdToken()
 *  6. buildFuelUrl(context, customToken)
 *  7. fuelWindow.location.href = fuelUrl  // navigate existing tab
 *
 * This ensures the browser sees a synchronous window.open within the user gesture,
 * avoiding popup blockers, while maintaining security via manual opener nullification.
 * If handoff fails, fuelWindow.location.href navigates the already-opened tab to
 * the base URL without token.
 */

describe('getFuelAuthProvider', () => {
  it('marks a registered Firebase user as the shared PedalMap account', () => {
    expect(getFuelAuthProvider({ isAnonymous: false })).toBe('pedalmap')
  })

  it('does not classify an anonymous Firebase user as a shared account', () => {
    expect(getFuelAuthProvider({ isAnonymous: true })).toBe('local')
  })

  it('returns local when there is no Firebase user', () => {
    expect(getFuelAuthProvider(null)).toBe('local')
  })
})

describe('buildFuelUrl', () => {
  it('builds a valid Fuel URL with required params', () => {
    const url = buildFuelUrl({ distanceKm: 58.4, durationMinutes: 167, elevationGainM: 620 })
    const params = new URLSearchParams(url.split('?')[1])
    expect(params.get('source')).toBe('pedalmap')
    expect(params.get('sport')).toBe('cycling')
    expect(params.get('distanceKm')).toBe('58.4')
    expect(params.get('elevationGainM')).toBe('620')
    expect(params.get('durationMinutes')).toBe('167')
  })

  it('includes temperatureC when valid', () => {
    const url = buildFuelUrl({ distanceKm: 50, durationMinutes: 120, temperatureC: 26 })
    const params = new URLSearchParams(url.split('?')[1])
    expect(params.get('temperatureC')).toBe('26')
  })

  it('omits temperatureC when invalid', () => {
    const url = buildFuelUrl({ distanceKm: 50, durationMinutes: 120, temperatureC: NaN })
    expect(url).not.toContain('temperatureC')
  })

  it('omits elevationGainM when invalid', () => {
    const url = buildFuelUrl({ distanceKm: 50, durationMinutes: 120, elevationGainM: -5 })
    expect(url).not.toContain('elevationGainM')
  })

  it('includes intensity and goal when valid', () => {
    const url = buildFuelUrl({
      distanceKm: 50,
      durationMinutes: 120,
      intensity: 'endurance',
      goal: 'fuel',
    })
    const params = new URLSearchParams(url.split('?')[1])
    expect(params.get('intensity')).toBe('endurance')
    expect(params.get('goal')).toBe('fuel')
  })

  it('omits intensity and goal when empty strings', () => {
    const url = buildFuelUrl({ distanceKm: 50, durationMinutes: 120, intensity: '  ', goal: '' })
    expect(url).not.toContain('intensity')
    expect(url).not.toContain('goal')
  })

  it('throws when distanceKm is invalid', () => {
    expect(() => buildFuelUrl({ distanceKm: NaN, durationMinutes: 120 })).toThrow('distanceKm')
  })

  it('throws when durationMinutes is invalid', () => {
    expect(() => buildFuelUrl({ distanceKm: 50, durationMinutes: 0 })).toThrow('durationMinutes')
  })

  it('always sets source=pedalmap and sport=cycling', () => {
    const url = buildFuelUrl({ distanceKm: 50, durationMinutes: 120 })
    const params = new URLSearchParams(url.split('?')[1])
    expect(params.get('source')).toBe('pedalmap')
    expect(params.get('sport')).toBe('cycling')
  })

  it('appends reserved characters in the custom token safely to the hash', () => {
    const customToken = 'custom+/=?&token'
    const url = new URL(buildFuelUrl({ distanceKm: 50, durationMinutes: 120 }, customToken))

    expect(url.origin + url.pathname).toBe('https://fuel.pedalmap.es/planner')
    expect(url.hash).toContain('#pm_ct=')
    expect(new URLSearchParams(url.hash.slice(1)).get('pm_ct')).toBe(customToken)
    expect(url.searchParams.has('pm_ct')).toBe(false)
    expect(url.search).not.toContain(customToken)
  })

  it('appends custom token to hash when provided', () => {
    const url = buildFuelUrl({ distanceKm: 50, durationMinutes: 120 }, 'custom-token-123')
    expect(url).toContain('#pm_ct=custom-token-123')
    expect(url).not.toContain('custom-token-123?')
    expect(url).not.toContain('custom-token-123&')
  })

  it('does not include custom token in query params', () => {
    const url = buildFuelUrl({ distanceKm: 50, durationMinutes: 120 }, 'secret-token')
    const [query] = url.split('#')
    expect(query).not.toContain('secret-token')
    expect(url).toContain('#pm_ct=secret-token')
  })

  it('returns base URL when customToken is empty', () => {
    const url = buildFuelUrl({ distanceKm: 50, durationMinutes: 120 }, '')
    expect(url).not.toContain('#pm_ct=')
  })

  it('returns base URL when customToken is undefined', () => {
    const url = buildFuelUrl({ distanceKm: 50, durationMinutes: 120 })
    expect(url).not.toContain('#pm_ct=')
  })

  it('fallback without token omits custom token fragment', () => {
    const url = buildFuelUrl({ distanceKm: 50, durationMinutes: 120 })
    expect(url).not.toContain('#pm_ct=')
    expect(url).toBe('https://fuel.pedalmap.es/planner?source=pedalmap&sport=cycling&distanceKm=50&durationMinutes=120&lang=es')
  })
})

describe('buildFuelStandaloneUrl', () => {
  const context = { distanceKm: 50, durationMinutes: 120, elevationGainM: 620 }

  it('preserves route context without auth handoff when no token provider is supplied', async () => {
    const url = new URL(await buildFuelStandaloneUrl(context))

    expect(url.toString()).toBe(buildFuelUrl(context))
    expect(url.searchParams.get('distanceKm')).toBe('50')
    expect(url.searchParams.get('durationMinutes')).toBe('120')
    expect(url.searchParams.get('elevationGainM')).toBe('620')
    expect(url.hash).toBe('')
    expect(url.searchParams.has('pm_ct')).toBe(false)
  })

  it('includes a successful custom token encoded in the fragment and preserves route context', async () => {
    const customToken = 'mock+/=?&custom'
    const getCustomToken = vi.fn().mockResolvedValue(customToken)

    const url = new URL(await buildFuelStandaloneUrl(context, getCustomToken))

    expect(url.origin + url.pathname).toBe('https://fuel.pedalmap.es/planner')
    expect(url.searchParams.get('source')).toBe('pedalmap')
    expect(url.searchParams.get('sport')).toBe('cycling')
    expect(url.searchParams.get('distanceKm')).toBe('50')
    expect(url.searchParams.get('durationMinutes')).toBe('120')
    expect(url.searchParams.get('elevationGainM')).toBe('620')
    expect(new URLSearchParams(url.hash.slice(1)).get('pm_ct')).toBe(customToken)
    expect(url.searchParams.has('pm_ct')).toBe(false)
    expect(getCustomToken).toHaveBeenCalledOnce()
  })

  it('continues without a custom token when ID-token retrieval fails', async () => {
    const getIdToken = vi.fn().mockRejectedValue(new Error('ID token unavailable'))
    const mintCustomToken = vi.fn()
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})

    try {
      const url = await buildFuelStandaloneUrl(context, async () =>
        mintCustomToken(await getIdToken()),
      )

      expect(url).toBe(buildFuelUrl(context))
      expect(url).not.toContain('#pm_ct=')
      expect(getIdToken).toHaveBeenCalledOnce()
      expect(mintCustomToken).not.toHaveBeenCalled()
    } finally {
      errorSpy.mockRestore()
    }
  })

  it('continues without a custom token when the token exchange fails', async () => {
    const getIdToken = vi.fn().mockResolvedValue('mock-firebase-id-token')
    const mintCustomToken = vi.fn().mockRejectedValue(new Error('custom-token exchange failed'))
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})

    try {
      const url = await buildFuelStandaloneUrl(context, async () =>
        mintCustomToken(await getIdToken()),
      )

      expect(url).toBe(buildFuelUrl(context))
      expect(url).not.toContain('#pm_ct=')
      expect(getIdToken).toHaveBeenCalledOnce()
      expect(mintCustomToken).toHaveBeenCalledWith('mock-firebase-id-token')
    } finally {
      errorSpy.mockRestore()
    }
  })
})

describe('openFuelStandaloneWindow', () => {
  it('stops when the browser blocks the popup, without starting auth handoff', async () => {
    const context = { distanceKm: 50, durationMinutes: 120, elevationGainM: 620 }
    const openWindow = vi.fn((): WindowProxy | null => null)
    const getCustomToken = vi.fn(async () => 'must-not-be-requested')
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {})

    try {
      await expect(
        openFuelStandaloneWindow(context, openWindow, getCustomToken),
      ).resolves.toBe(false)

      expect(openWindow).toHaveBeenCalledOnce()
      expect(getCustomToken).not.toHaveBeenCalled()
      expect(warnSpy).toHaveBeenCalledWith('[fuel-handoff] popup blocked')
    } finally {
      warnSpy.mockRestore()
    }
  })

  it('clears opener and navigates the opened tab after successful auth handoff', async () => {
    const context = { distanceKm: 50, durationMinutes: 120, elevationGainM: 620 }
    const events: string[] = []
    const location = { href: 'about:blank' }
    const fuelWindow = {
      opener: {} as WindowProxy | null,
      location,
    } as unknown as WindowProxy
    const openWindow = vi.fn((): WindowProxy => {
      events.push('open')
      return fuelWindow
    })
    const getCustomToken = vi.fn(async () => {
      events.push(fuelWindow.opener === null ? 'token-after-opener-null' : 'token-before-opener-null')
      return 'mock-custom-token'
    })

    await expect(
      openFuelStandaloneWindow(context, openWindow, getCustomToken),
    ).resolves.toBe(true)

    expect(events).toEqual(['open', 'token-after-opener-null'])
    expect(openWindow).toHaveBeenCalledOnce()
    expect(fuelWindow.opener).toBeNull()
    expect(location.href).toBe(buildFuelUrl(context, 'mock-custom-token'))
    expect(new URL(location.href).searchParams.get('distanceKm')).toBe('50')
    expect(new URLSearchParams(new URL(location.href).hash.slice(1)).get('pm_ct'))
      .toBe('mock-custom-token')
  })

  it('navigates to the base Fuel URL when auth handoff fails after opening', async () => {
    const context = { distanceKm: 42.5, durationMinutes: 95, elevationGainM: 480 }
    const location = { href: 'about:blank' }
    const fuelWindow = {
      opener: {} as WindowProxy | null,
      location,
    } as unknown as WindowProxy
    const openWindow = vi.fn(() => fuelWindow)
    const getCustomToken = vi.fn(async () => {
      expect(fuelWindow.opener).toBeNull()
      throw new Error('simulated failure containing secret-token-123')
    })
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})

    try {
      await expect(
        openFuelStandaloneWindow(context, openWindow, getCustomToken),
      ).resolves.toBe(true)

      expect(openWindow).toHaveBeenCalledOnce()
      expect(getCustomToken).toHaveBeenCalledOnce()
      expect(fuelWindow.opener).toBeNull()
      expect(location.href).toBe(buildFuelUrl(context))
      const url = new URL(location.href)
      expect(url.searchParams.get('distanceKm')).toBe('42.5')
      expect(url.searchParams.get('durationMinutes')).toBe('95')
      expect(url.searchParams.get('elevationGainM')).toBe('480')
      expect(url.hash).toBe('')
      expect(url.searchParams.has('pm_ct')).toBe(false)
      expect(errorSpy).toHaveBeenCalledWith(
        '[fuel-handoff] authentication handoff failed',
      )
      expect(JSON.stringify(errorSpy.mock.calls)).not.toContain('secret-token-123')
    } finally {
      errorSpy.mockRestore()
    }
  })
})

describe('canShowFuelCta', () => {
  it('returns true when distance and duration are valid', () => {
    expect(canShowFuelCta({ distanceKm: 50, durationMinutes: 120 })).toBe(true)
  })

  it('returns false when distanceKm is missing', () => {
    expect(canShowFuelCta({ durationMinutes: 120 })).toBe(false)
  })

  it('returns false when durationMinutes is missing', () => {
    expect(canShowFuelCta({ distanceKm: 50 })).toBe(false)
  })

  it('returns false when distanceKm is negative', () => {
    expect(canShowFuelCta({ distanceKm: -1, durationMinutes: 120 })).toBe(false)
  })

  it('returns false when durationMinutes is zero', () => {
    expect(canShowFuelCta({ distanceKm: 50, durationMinutes: 0 })).toBe(false)
  })
})

describe('isFuelEmbeddedApp', () => {
  afterEach(() => {
    vi.unstubAllEnvs()
    delete (globalThis as { Capacitor?: unknown }).Capacitor
  })

  it('returns false when Capacitor global is absent (web)', () => {
    expect(isFuelEmbeddedApp()).toBe(false)
  })

  it('returns true when the Capacitor runtime is present (native app)', () => {
    platform.value = 'android'
    expect(isFuelEmbeddedApp()).toBe(true)
  })
})
