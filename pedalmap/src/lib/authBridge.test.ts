import { describe, expect, it, vi, afterEach } from 'vitest'
import {
  attachCustomTokenHash,
  buildAuthBridgeUrl,
  consumeCustomTokenFromUrl,
  isAllowedAuthReturnUrl,
  needsGoogleAuthBridge,
} from '@/lib/authBridge'

describe('needsGoogleAuthBridge', () => {
  afterEach(() => {
    vi.unstubAllEnvs()
  })

  it('is off by default now that OAuth URIs include pedalmap.es', () => {
    expect(needsGoogleAuthBridge('pedalmap.es')).toBe(false)
    expect(needsGoogleAuthBridge('www.pedalmap.es')).toBe(false)
    expect(needsGoogleAuthBridge('pedalmap-79b3a.web.app')).toBe(false)
  })

  it('can be forced back on for emergency', () => {
    vi.stubEnv('VITE_FORCE_GOOGLE_AUTH_BRIDGE', 'true')
    expect(needsGoogleAuthBridge('pedalmap.es')).toBe(true)
    expect(needsGoogleAuthBridge('pedalmap-79b3a.web.app')).toBe(false)
  })
})

describe('isAllowedAuthReturnUrl', () => {
  it('allows product origins', () => {
    expect(isAllowedAuthReturnUrl('https://pedalmap.es/login')).toContain('pedalmap.es')
    expect(isAllowedAuthReturnUrl('https://www.pedalmap.es/my-routes')).toBeTruthy()
  })

  it('rejects foreign origins', () => {
    expect(isAllowedAuthReturnUrl('https://evil.example/phish')).toBeNull()
    expect(isAllowedAuthReturnUrl('javascript:alert(1)')).toBeNull()
  })
})

describe('buildAuthBridgeUrl', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('points at the web.app bridge with a safe return', () => {
    vi.stubGlobal('window', {
      location: { origin: 'https://pedalmap.es', hostname: 'pedalmap.es', href: 'https://pedalmap.es/login' },
    })
    const url = buildAuthBridgeUrl('https://pedalmap.es/login')
    expect(url).toMatch(/^https:\/\/pedalmap-79b3a\.web\.app\/auth\/bridge\?/)
    expect(url).toContain(encodeURIComponent('https://pedalmap.es/login'))
  })
})

describe('attachCustomTokenHash', () => {
  it('stores the token in the URL hash', () => {
    const out = attachCustomTokenHash('https://pedalmap.es/login', 'tok.en')
    expect(out).toContain('#pm_ct=tok.en')
  })
})

describe('consumeCustomTokenFromUrl', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('returns the decoded token and immediately removes the fragment from browser history', () => {
    const token = 'custom+/=?&token'
    const currentUrl = `https://pedalmap.es/login?continue=1#pm_ct=${encodeURIComponent(token)}`
    const location = {
      href: currentUrl,
      hash: `#pm_ct=${encodeURIComponent(token)}`,
    }
    const replaceState = vi.fn((_state: unknown, _title: string, nextUrl: string) => {
      location.href = nextUrl
      location.hash = new URL(nextUrl).hash
    })
    vi.stubGlobal('window', {
      location,
      history: { replaceState },
    })

    expect(consumeCustomTokenFromUrl()).toBe(token)
    expect(location.href).toBe('https://pedalmap.es/login?continue=1')
    expect(consumeCustomTokenFromUrl()).toBeNull()
    expect(replaceState).toHaveBeenCalledOnce()
    expect(replaceState).toHaveBeenCalledWith(
      {},
      '',
      'https://pedalmap.es/login?continue=1',
    )
    expect(String(replaceState.mock.calls[0]?.[2])).not.toContain(token)
    expect(String(replaceState.mock.calls[0]?.[2])).not.toContain('#pm_ct=')
  })
})
