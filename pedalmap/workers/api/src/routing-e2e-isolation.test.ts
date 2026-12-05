import { describe, expect, it } from 'vitest'
import { isLocalRoutingE2ETestRequest } from './index'
import type { Env } from './types'

const qaEnv = {
  FIREBASE_PROJECT_ID: 'pedalmap-e2e-qa',
  E2E_LOCAL_TEST_MODE: 'true',
} as Env

function makeRequest(
  url = 'http://127.0.0.1:18787/valhalla/bike-route',
  origin = 'http://127.0.0.1:5174',
) {
  return new Request(url, { method: 'POST', headers: { Origin: origin } })
}

describe('local routing E2E bypass isolation', () => {
  it('allows only the dedicated QA project over loopback with the Playwright origin', () => {
    expect(isLocalRoutingE2ETestRequest(makeRequest(), qaEnv)).toBe(true)
  })

  it('does not allow the production Firebase project', () => {
    const env = { ...qaEnv, FIREBASE_PROJECT_ID: 'pedalmap-79b3a' } as Env
    expect(isLocalRoutingE2ETestRequest(makeRequest(), env)).toBe(false)
  })

  it('does not allow the bypass unless the explicit flag is enabled', () => {
    const env = { ...qaEnv, E2E_LOCAL_TEST_MODE: 'false' } as Env
    expect(isLocalRoutingE2ETestRequest(makeRequest(), env)).toBe(false)
  })

  it('rejects non-loopback and non-HTTP targets', () => {
    expect(isLocalRoutingE2ETestRequest(makeRequest('https://pedalmap.es/valhalla/bike-route'), qaEnv)).toBe(false)
    expect(isLocalRoutingE2ETestRequest(makeRequest('http://192.168.1.4:18787/valhalla/bike-route'), qaEnv)).toBe(false)
  })

  it('rejects other ports and browser origins', () => {
    expect(isLocalRoutingE2ETestRequest(makeRequest('http://127.0.0.1:8787/valhalla/bike-route'), qaEnv)).toBe(false)
    expect(isLocalRoutingE2ETestRequest(makeRequest('http://127.0.0.1:8788/valhalla/bike-route'), qaEnv)).toBe(false)
    expect(isLocalRoutingE2ETestRequest(makeRequest('http://127.0.0.1:18787/valhalla/bike-route', 'http://pedalmap.es'), qaEnv)).toBe(false)
    expect(isLocalRoutingE2ETestRequest(new Request('http://127.0.0.1:18787/valhalla/bike-route', { method: 'POST' }), qaEnv)).toBe(false)
  })
})
