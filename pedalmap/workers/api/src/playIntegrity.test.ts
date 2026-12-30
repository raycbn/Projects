import { describe, expect, it, vi } from 'vitest'
import {
  checkPlayIntegrity,
  evaluateIntegrity,
  integrityMode,
  integrityRequestHash,
  type IntegrityPayload,
} from './playIntegrity'
import type { Env } from './types'

const NOW = Date.parse('2026-12-30T10:00:00Z')
const SA = JSON.stringify({ client_email: 'sa@example.iam.gserviceaccount.com', private_key: 'x' })

function env(mode?: string, sa: string | undefined = SA): Env {
  return { PLAY_INTEGRITY_MODE: mode, FIREBASE_SERVICE_ACCOUNT: sa } as unknown as Env
}

async function goodPayload(action: 'beta_claim' | 'play_verify' | 'play_gift' = 'play_verify', uid = 'u1'): Promise<IntegrityPayload> {
  return {
    requestDetails: {
      requestPackageName: 'com.pedalmap.app',
      requestHash: await integrityRequestHash(action, uid),
      timestampMillis: String(NOW - 5_000),
    },
    appIntegrity: { appRecognitionVerdict: 'PLAY_RECOGNIZED' },
    deviceIntegrity: { deviceRecognitionVerdict: ['MEETS_DEVICE_INTEGRITY'] },
  }
}

function req(token?: string): Request {
  const headers: Record<string, string> = { Authorization: 'Bearer t' }
  if (token) headers['X-Play-Integrity'] = token
  return new Request('https://x/play/verify', { method: 'POST', headers })
}

function decoder(status: number, payload?: IntegrityPayload) {
  return vi.fn(async () =>
    new Response(JSON.stringify(payload ? { tokenPayloadExternal: payload } : {}), { status }),
  ) as unknown as typeof fetch
}

const accessToken = async () => 'bearer'

describe('integrityMode', () => {
  it('está apagado salvo monitor o enforce', () => {
    expect(integrityMode(env())).toBe('off')
    expect(integrityMode(env('true'))).toBe('off')
    expect(integrityMode(env(' Monitor '))).toBe('monitor')
    expect(integrityMode(env('enforce'))).toBe('enforce')
  })
})

describe('integrityRequestHash', () => {
  it('liga acción y cuenta', async () => {
    const a = await integrityRequestHash('play_verify', 'u1')
    expect(a).toMatch(/^[0-9a-f]{64}$/)
    expect(a).not.toBe(await integrityRequestHash('play_gift', 'u1'))
    expect(a).not.toBe(await integrityRequestHash('play_verify', 'u2'))
  })
})

describe('evaluateIntegrity', () => {
  it('acepta app de Play en dispositivo íntegro', async () => {
    const p = await goodPayload()
    expect(evaluateIntegrity(p, p.requestDetails!.requestHash!, NOW)).toEqual({ ok: true })
  })

  it.each([
    ['package', (p: IntegrityPayload) => { p.requestDetails!.requestPackageName = 'com.otra.app' }],
    ['request_hash', (p: IntegrityPayload) => { p.requestDetails!.requestHash = 'otro' }],
    ['stale', (p: IntegrityPayload) => { p.requestDetails!.timestampMillis = String(NOW - 11 * 60_000) }],
    ['app', (p: IntegrityPayload) => { p.appIntegrity!.appRecognitionVerdict = 'UNRECOGNIZED_VERSION' }],
    ['device', (p: IntegrityPayload) => { p.deviceIntegrity!.deviceRecognitionVerdict = ['MEETS_BASIC_INTEGRITY'] }],
  ])('rechaza %s', async (reason, mutate) => {
    const p = await goodPayload()
    const expected = p.requestDetails!.requestHash!
    mutate(p)
    expect(evaluateIntegrity(p, expected, NOW)).toEqual({ ok: false, reason })
  })
})

describe('checkPlayIntegrity', () => {
  it('apagado: no llama a Google', async () => {
    const fetchImpl = decoder(200)
    expect(await checkPlayIntegrity(req(), env(), 'play_verify', 'u1', { fetchImpl, accessToken })).toBeNull()
    expect(fetchImpl).not.toHaveBeenCalled()
  })

  it('monitor: nunca bloquea', async () => {
    expect(await checkPlayIntegrity(req(), env('monitor'), 'play_verify', 'u1', { accessToken, nowMs: NOW })).toBeNull()
    const bad = await goodPayload('play_gift')
    const fetchImpl = decoder(200, bad)
    expect(await checkPlayIntegrity(req('tok'), env('monitor'), 'play_verify', 'u1', { fetchImpl, accessToken, nowMs: NOW })).toBeNull()
  })

  it('enforce: sin token → 403 integrity_required', async () => {
    const res = await checkPlayIntegrity(req(), env('enforce'), 'play_verify', 'u1', { accessToken, nowMs: NOW })
    expect(res?.status).toBe(403)
    expect(await res!.json()).toMatchObject({ code: 'integrity_required' })
  })

  it('enforce: token válido pasa y se manda a decodificar', async () => {
    const fetchImpl = decoder(200, await goodPayload('beta_claim', 'u9'))
    expect(await checkPlayIntegrity(req('tok'), env('enforce'), 'beta_claim', 'u9', { fetchImpl, accessToken, nowMs: NOW })).toBeNull()
    const [url, init] = (fetchImpl as unknown as ReturnType<typeof vi.fn>).mock.calls[0]
    expect(url).toBe('https://playintegrity.googleapis.com/v1/com.pedalmap.app:decodeIntegrityToken')
    expect(JSON.parse(init.body)).toEqual({ integrity_token: 'tok' })
  })

  it('enforce: token de otra cuenta → 403 integrity_failed', async () => {
    const fetchImpl = decoder(200, await goodPayload('play_verify', 'otra'))
    const res = await checkPlayIntegrity(req('tok'), env('enforce'), 'play_verify', 'u1', { fetchImpl, accessToken, nowMs: NOW })
    expect(res?.status).toBe(403)
    expect(await res!.json()).toMatchObject({ code: 'integrity_failed' })
  })

  it('enforce: token que Google rechaza (400) → 403', async () => {
    const res = await checkPlayIntegrity(req('tok'), env('enforce'), 'play_verify', 'u1', { fetchImpl: decoder(400), accessToken, nowMs: NOW })
    expect(res?.status).toBe(403)
  })

  it('enforce: si Google no responde o no hay credenciales, deja pasar', async () => {
    expect(await checkPlayIntegrity(req('tok'), env('enforce'), 'play_verify', 'u1', { fetchImpl: decoder(503), accessToken, nowMs: NOW })).toBeNull()
    expect(await checkPlayIntegrity(req('tok'), env('enforce', undefined), 'play_verify', 'u1', { accessToken, nowMs: NOW })).toBeNull()
  })
})
