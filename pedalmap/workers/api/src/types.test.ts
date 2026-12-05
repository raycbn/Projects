import { describe, expect, it } from 'vitest'
import { resolveAppUrl } from './types'

describe('resolveAppUrl', () => {
  const env = {
    APP_URL: 'https://pedalmap.es',
    ALLOWED_ORIGINS: 'https://pedalmap.es, https://www.pedalmap.es',
  } as any

  it('uses an explicitly allowlisted origin for return URLs', () => {
    const request = new Request('https://worker.example/stripe/portal', {
      headers: { Origin: 'https://www.pedalmap.es' },
    })

    expect(resolveAppUrl(env, request)).toBe('https://www.pedalmap.es')
  })

  it('falls back to APP_URL for an origin that is not allowlisted', () => {
    const request = new Request('https://worker.example/stripe/portal', {
      headers: { Origin: 'https://attacker.example' },
    })

    expect(resolveAppUrl(env, request)).toBe('https://pedalmap.es')
  })

  it('never uses a wildcard CORS rule as a trusted redirect allowlist', () => {
    const request = new Request('https://worker.example/stripe/portal', {
      headers: { Origin: 'https://attacker.example' },
    })

    expect(resolveAppUrl({ ...env, ALLOWED_ORIGINS: '*' }, request)).toBe('https://pedalmap.es')
  })
})
