import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const mail = vi.fn(async () => ({ sent: true }))
vi.mock('./grupetaPack', () => ({ activateGrupetaPack: vi.fn(), deactivateGrupetaPack: vi.fn() }))
vi.mock('./mail', () => ({ sendMail: (...a: unknown[]) => mail(...(a as [])) }))

import {
  alertUnverifiedPlayPurchases,
  handlePlayRtdn,
  parseRtdn,
  processRtdnEvent,
  unverifiedAlertEmail,
} from './playBilling'
import type { Env } from './types'

const originalImportKey = globalThis.crypto.subtle.importKey
const originalSign = globalThis.crypto.subtle.sign
const originalFetch = globalThis.fetch

const env = {
  FIREBASE_SERVICE_ACCOUNT: JSON.stringify({
    client_email: 'x@example.invalid',
    private_key: '-----BEGIN PRIVATE KEY-----AQID-----END PRIVATE KEY-----',
    project_id: 'p',
    token_uri: 'https://oauth2.googleapis.com/token',
  }),
  FIREBASE_PROJECT_ID: 'p',
  PLAY_RTDN_TOKEN: 'secreto',
} as Env

function push(notification: Record<string, unknown>) {
  return { message: { data: btoa(JSON.stringify({ version: '1.0', packageName: 'com.pedalmap.app', ...notification })) } }
}
function response(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })
}

type Call = { url: string; body: any }
let calls: Call[]
let linked: boolean
let subscriptionStatus: number
let queryRows: unknown[]

beforeEach(() => {
  globalThis.crypto.subtle.importKey = (async () => ({})) as typeof globalThis.crypto.subtle.importKey
  globalThis.crypto.subtle.sign = (async () => new ArrayBuffer(0)) as typeof globalThis.crypto.subtle.sign
  mail.mockClear()
  calls = []
  linked = false
  subscriptionStatus = 200
  queryRows = []
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input)
    let body: any = null
    try {
      body = init?.body ? JSON.parse(String(init.body)) : null
    } catch {
      body = String(init?.body)
    }
    calls.push({ url, body })
    if (url.includes('oauth2.googleapis.com')) return response({ access_token: 'tok' })
    if (url.includes('/subscriptionsv2/tokens/')) {
      return response(
        {
          subscriptionState: 'SUBSCRIPTION_STATE_EXPIRED',
          lineItems: [{ productId: 'pedalmap_premium', expiryTime: '2020-01-01T00:00:00Z' }],
        },
        subscriptionStatus,
      )
    }
    if (url.includes('/documents/playPurchases/')) return linked ? response({ fields: { uid: { stringValue: 'u1' } } }) : response({}, 404)
    if (url.endsWith(':runQuery')) return response(queryRows)
    if (url.endsWith(':commit')) return response({})
    return response({})
  }) as typeof globalThis.fetch
})

afterEach(() => {
  globalThis.crypto.subtle.importKey = originalImportKey
  globalThis.crypto.subtle.sign = originalSign
  globalThis.fetch = originalFetch
})

const commits = () => calls.filter((c) => c.url.endsWith(':commit'))

describe('parseRtdn (A05)', () => {
  it('reconoce suscripción, compra única, anulación y prueba', () => {
    expect(parseRtdn(push({ subscriptionNotification: { notificationType: 4, purchaseToken: 't1', subscriptionId: 'pedalmap_premium' } }))).toEqual({
      kind: 'subscription',
      purchaseToken: 't1',
      notificationType: 4,
      productId: 'pedalmap_premium',
    })
    expect(parseRtdn(push({ oneTimeProductNotification: { notificationType: 1, purchaseToken: 't2', sku: 'pedalmap_regalo_anual' } }))).toMatchObject({
      kind: 'oneTime',
      productId: 'pedalmap_regalo_anual',
    })
    expect(parseRtdn(push({ voidedPurchaseNotification: { purchaseToken: 't3', orderId: 'GPA.1', productType: 2 } }))).toMatchObject({
      kind: 'voided',
      productType: 2,
    })
    expect(parseRtdn(push({ testNotification: { version: '1.0' } }))).toEqual({ kind: 'test' })
  })

  it('ignora otra app, datos rotos o sin token', () => {
    expect(parseRtdn({ message: { data: btoa(JSON.stringify({ packageName: 'otra.app', testNotification: {} })) } })).toMatchObject({ kind: 'ignored' })
    expect(parseRtdn({ message: { data: '%%%' } })).toMatchObject({ kind: 'ignored' })
    expect(parseRtdn(null)).toMatchObject({ kind: 'ignored', reason: 'no_data' })
    expect(parseRtdn(push({ subscriptionNotification: { notificationType: 4 } }))).toMatchObject({ kind: 'ignored', reason: 'no_token' })
  })
})

describe('processRtdnEvent (A05)', () => {
  it('apunta una compra cobrada que nadie ha ligado a una cuenta', async () => {
    const r = await processRtdnEvent(env, parseRtdn(push({ subscriptionNotification: { notificationType: 4, purchaseToken: 'nuevo', subscriptionId: 'pedalmap_premium' } })))
    expect(r).toBe('not_linked')
    const write = commits()[0].body.writes[0]
    expect(write.update.name).toMatch(/playUnverified\/[0-9a-f]{40}$/)
    expect(write.currentDocument).toEqual({ exists: false })
    expect(write.update.fields.reason.stringValue).toBe('not_linked')
    expect(JSON.stringify(write)).not.toContain('nuevo') // no guarda el purchaseToken
  })

  it('no apunta nada para avisos que no son de cobro (p. ej. cancelación) con token desconocido', async () => {
    const r = await processRtdnEvent(env, parseRtdn(push({ subscriptionNotification: { notificationType: 3, purchaseToken: 'x', subscriptionId: 'pedalmap_premium' } })))
    expect(r).toBe('unknown_token')
    expect(commits()).toHaveLength(0)
  })

  it('refresca una compra ya ligada (renovación, cancelación…)', async () => {
    linked = true
    const r = await processRtdnEvent(env, parseRtdn(push({ subscriptionNotification: { notificationType: 2, purchaseToken: 'ya', subscriptionId: 'pedalmap_premium' } })))
    expect(r).toBe('refreshed')
    expect(commits()[0].body.writes[0].update.name).toContain('/playPurchases/')
  })

  it('si Play no responde, la apunta como refresh_failed', async () => {
    linked = true
    subscriptionStatus = 500
    const r = await processRtdnEvent(env, parseRtdn(push({ subscriptionNotification: { notificationType: 2, purchaseToken: 'ya', subscriptionId: 'pedalmap_premium' } })))
    expect(r).toBe('refresh_failed')
    expect(commits().at(-1)!.body.writes[0].update.fields.reason.stringValue).toBe('refresh_failed')
  })

  it('un regalo anulado queda apuntado para revisión', async () => {
    const r = await processRtdnEvent(env, parseRtdn(push({ voidedPurchaseNotification: { purchaseToken: 'g', orderId: 'GPA.2', productType: 2 } })))
    expect(r).toBe('gift_voided')
    expect(commits()[0].body.writes[0].update.fields.productId.stringValue).toBe('pedalmap_regalo_anual')
  })

  it('la notificación de prueba de Play Console deja constancia', async () => {
    expect(await processRtdnEvent(env, { kind: 'test' })).toBe('test')
    expect(commits()[0].body.writes[0].update.name).toMatch(/playUnverified\/_rtdn_test$/)
  })
})

describe('handlePlayRtdn (A05)', () => {
  it('exige el token de la URL y responde 200 aunque el contenido no sirva', async () => {
    const bad = await handlePlayRtdn(new Request('https://api/play/rtdn?token=otro', { method: 'POST', body: '{}' }), env)
    expect(bad.status).toBe(403)
    const ok = await handlePlayRtdn(new Request('https://api/play/rtdn?token=secreto', { method: 'POST', body: 'no-json' }), env)
    expect(ok.status).toBe(200)
  })
})

describe('alertUnverifiedPlayPurchases (A05)', () => {
  const now = Date.parse('2026-12-25T12:00:00Z')
  const row = (key: string, minutesAgo: number, reason = 'not_linked') => ({
    document: {
      name: `projects/p/databases/(default)/documents/playUnverified/${key}`,
      fields: {
        tokenKey: { stringValue: key },
        productId: { stringValue: 'pedalmap_premium' },
        reason: { stringValue: reason },
        notificationType: { integerValue: '4' },
        status: { stringValue: 'pending' },
        firstSeenAt: { timestampValue: new Date(now - minutesAgo * 60000).toISOString() },
      },
    },
  })

  it('no hace nada sin RTDN configurado', async () => {
    const r = await alertUnverifiedPlayPurchases({ ...env, PLAY_RTDN_TOKEN: undefined } as Env, now)
    expect(r.skipped).toBe('rtdn_not_configured')
    expect(calls).toHaveLength(0)
  })

  it('avisa por email de las antiguas sin ligar y respeta el margen de las recientes', async () => {
    queryRows = [row('a'.repeat(40), 45), row('b'.repeat(40), 5)]
    const r = await alertUnverifiedPlayPurchases(env, now)
    expect(r).toEqual({ checked: 1, alerted: 1, resolved: 0 })
    expect(mail).toHaveBeenCalledTimes(1)
    const msg = (mail.mock.calls[0] as unknown[])[1] as { to: string; subject: string }
    expect(msg.to).toBe('soporte@pedalmap.es')
    expect(msg.subject).toContain('1 compra')
    const marks = commits().at(-1)!.body.writes
    expect(marks).toHaveLength(1)
    expect(marks[0].update.fields.status.stringValue).toBe('alerted')
  })

  it('marca como resueltas las que la app ya verificó, sin email', async () => {
    linked = true
    queryRows = [row('c'.repeat(40), 120)]
    const r = await alertUnverifiedPlayPurchases({ ...env, PLAY_ALERT_EMAIL: 'ops@example.com' } as Env, now)
    expect(r).toEqual({ checked: 1, alerted: 0, resolved: 1 })
    expect(mail).not.toHaveBeenCalled()
    expect(commits().at(-1)!.body.writes[0].update.fields.status.stringValue).toBe('resolved')
  })

  it('si el email no sale, las deja pendientes para el siguiente cron', async () => {
    mail.mockResolvedValueOnce({ sent: false })
    queryRows = [row('d'.repeat(40), 60)]
    const r = await alertUnverifiedPlayPurchases(env, now)
    expect(r.alerted).toBe(0)
    expect(commits()).toHaveLength(0)
  })

  it('el texto del aviso explica qué hacer y no lleva el purchaseToken', () => {
    const m = unverifiedAlertEmail('x@y', [{ tokenKey: 'k', productId: 'pedalmap_regalo_anual', reason: 'gift_voided', firstSeenAt: 't', notificationType: 0 }])
    expect(m.text).toContain('Play Console')
    expect(m.text).toContain('regalo')
  })
})
