import { describe, expect, it } from 'vitest'
import { isLocalRoutingE2ETestRequest } from './index'
import type { Env } from './types'

const qaEnv = {
  FIREBASE_PROJECT_ID: 'pedalmap-e2e-qa',
  E2E_LOCAL_TEST_MODE: 'true',
} as unknown as Env

function request(
  url = 'http://127.0.0.1:18787/valhalla/bike-route',
  origin = 'http://127.0.0.1:5174',
  method = 'POST',
): Request {
  return new Request(url, { method, headers: { Origin: origin } })
}

describe('local routing E2E auth/quota bypass guard', () => {
  it('allows only the intended local QA route request', () => {
    expect(isLocalRoutingE2ETestRequest(request(), qaEnv)).toBe(true)
  })

  it('rejects requests when the local test mode is disabled', () => {
    expect(isLocalRoutingE2ETestRequest(request(), {
      ...qaEnv,
      E2E_LOCAL_TEST_MODE: 'false',
    } as Env)).toBe(false)
  })

  it('rejects requests when the configured project is production', () => {
    expect(isLocalRoutingE2ETestRequest(request(), {
      ...qaEnv,
      FIREBASE_PROJECT_ID: 'pedalmap-79b3a',
    } as Env)).toBe(false)
  })

  it('rejects a remote/deployed Worker even with the expected origin header', () => {
    expect(isLocalRoutingE2ETestRequest(
      request('https://pedalmap-api.example.workers.dev/valhalla/bike-route'),
      qaEnv,
    )).toBe(false)
  })

  it('rejects a different local port or frontend origin', () => {
    expect(isLocalRoutingE2ETestRequest(
      request('http://127.0.0.1:8787/valhalla/bike-route'),
      qaEnv,
    )).toBe(false)
    expect(isLocalRoutingE2ETestRequest(
      request('http://127.0.0.1:8788/valhalla/bike-route'),
      qaEnv,
    )).toBe(false)
    expect(isLocalRoutingE2ETestRequest(
      request('http://127.0.0.1:18787/valhalla/bike-route', 'http://localhost:5174'),
      qaEnv,
    )).toBe(false)
  })

  it('rejects HTTPS, another path, and non-POST methods', () => {
    expect(isLocalRoutingE2ETestRequest(
      request('https://127.0.0.1:18787/valhalla/bike-route'),
      qaEnv,
    )).toBe(false)
    expect(isLocalRoutingE2ETestRequest(
      request('http://127.0.0.1:18787/valhalla/route'),
      qaEnv,
    )).toBe(false)
    expect(isLocalRoutingE2ETestRequest(
      request('http://127.0.0.1:18787/valhalla/bike-route', 'http://127.0.0.1:5174', 'GET'),
      qaEnv,
    )).toBe(false)
  })
})
