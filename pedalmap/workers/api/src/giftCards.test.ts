import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  adminGetDocument: vi.fn(),
  writeUserPlan: vi.fn(),
  recordBusinessEvent: vi.fn(),
  verifyFirebaseIdToken: vi.fn(),
}))

vi.mock('./firestore', () => ({
  adminGetDocument: mocks.adminGetDocument,
  writeUserPlan: mocks.writeUserPlan,
  getAccessToken: vi.fn().mockResolvedValue('token'),
  parseServiceAccount: vi.fn().mockReturnValue({ project_id: 'p' }),
  fieldString: (doc: { fields?: Record<string, { stringValue?: string }> } | null, key: string) =>
    doc?.fields?.[key]?.stringValue ?? null,
}))
vi.mock('./businessEvents', () => ({ recordBusinessEvent: mocks.recordBusinessEvent }))
vi.mock('./firebaseAuth', () => ({ verifyFirebaseIdToken: mocks.verifyFirebaseIdToken }))

import {
  extendGiftPremiumUntil,
  generateGiftCode,
  giftCheckoutParams,
  handleGiftCheckout,
  handleGiftRedeem,
  isGiftCardsEnabled,
  isGiftCheckoutSession,
  isGiftPremiumActive,
  issueGiftCardForSession,
  normalizeGiftCode,
  processGiftCheckoutSession,
  redeemGiftCard,
  GIFT_PRICE_CENTS,
} from './giftCards'

const env = {
  GIFT_CARDS_ENABLED: 'true',
  STRIPE_SECRET_KEY: 'sk_live_unit',
  FIREBASE_SERVICE_ACCOUNT: '{}',
  FIREBASE_PROJECT_ID: 'p',
  APP_URL: 'https://pedalmap.es',
} as any

function res(status: number, body: unknown = {}) {
  return { ok: status >= 200 && status < 300, status, json: async () => body, text: async () => '' }
}

let fetchMock: ReturnType<typeof vi.fn>
beforeEach(() => {
  vi.clearAllMocks()
  fetchMock = vi.fn()
  vi.stubGlobal('fetch', fetchMock)
})
afterEach(() => vi.unstubAllGlobals())

describe('tarjeta regalo · funciones puras', () => {
  it('el flag está apagado salvo "true"', () => {
    expect(isGiftCardsEnabled({})).toBe(false)
    expect(isGiftCardsEnabled({ GIFT_CARDS_ENABLED: 'false' })).toBe(false)
    expect(isGiftCardsEnabled({ GIFT_CARDS_ENABLED: 'TRUE' })).toBe(true)
  })

  it('genera códigos PM-XXXX-XXXX-XXXX sin letras ambiguas', () => {
    for (let i = 0; i < 50; i += 1) {
      const code = generateGiftCode()
      expect(code).toMatch(/^PM-[0-9A-HJKMNP-TV-Z]{4}-[0-9A-HJKMNP-TV-Z]{4}-[0-9A-HJKMNP-TV-Z]{4}$/)
      expect(normalizeGiftCode(code)).toBe(code)
    }
  })

  it('normaliza lo que teclea la gente y rechaza basura', () => {
    expect(normalizeGiftCode(' pm abcd efgh jkmn ')).toBe('PM-ABCD-EFGH-JKMN')
    expect(normalizeGiftCode('abcdefghjkmn')).toBe('PM-ABCD-EFGH-JKMN')
    expect(normalizeGiftCode('PM-OOII-LL00-ABCD')).toBe('PM-0011-1100-ABCD')
    expect(normalizeGiftCode('PM-ABCD-EFGH-JKMU')).toBeNull()
    expect(normalizeGiftCode('PM-ABCD')).toBeNull()
    expect(normalizeGiftCode(42)).toBeNull()
  })

  it('la fecha fin suma 365 días desde hoy o desde la fecha fin vigente', () => {
    const now = Date.parse('2026-12-24T10:00:00Z')
    expect(extendGiftPremiumUntil(null, now)).toBe('2027-12-24T10:00:00.000Z')
    expect(extendGiftPremiumUntil('2026-01-01T00:00:00Z', now)).toBe('2027-12-24T10:00:00.000Z')
    expect(extendGiftPremiumUntil('2027-03-01T00:00:00.000Z', now)).toBe('2028-02-29T00:00:00.000Z')
    expect(isGiftPremiumActive('2027-01-01T00:00:00Z', now)).toBe(true)
    expect(isGiftPremiumActive('2026-12-01T00:00:00Z', now)).toBe(false)
    expect(isGiftPremiumActive('no-date', now)).toBe(false)
  })

  it('Checkout de pago único de 39,99 € con price_data y metadatos de regalo', () => {
    const p = giftCheckoutParams({ uid: 'u1', email: 'a@b.es', appUrl: 'https://pedalmap.es' })
    expect(p.mode).toBe('payment')
    expect(p['line_items[0][price_data][unit_amount]']).toBe(String(GIFT_PRICE_CENTS))
    expect(GIFT_PRICE_CENTS).toBe(3999)
    expect(p['line_items[0][price_data][currency]']).toBe('eur')
    expect(p['line_items[0][price]']).toBeUndefined()
    expect(p['metadata[kind]']).toBe('gift_card')
    expect(p['metadata[firebaseUid]']).toBe('u1')
    expect(p.success_url).toContain('/regalo?checkout=success&session_id={CHECKOUT_SESSION_ID}')
    expect(isGiftCheckoutSession({ mode: 'payment', metadata: { kind: 'gift_card' } })).toBe(true)
    expect(isGiftCheckoutSession({ mode: 'subscription', metadata: { kind: 'gift_card' } })).toBe(false)
  })
})

describe('tarjeta regalo · endpoints', () => {
  it('con el flag apagado no crea nada en Stripe', async () => {
    const r = await handleGiftCheckout(new Request('https://x/gift/checkout', { method: 'POST' }), { ...env, GIFT_CARDS_ENABLED: 'false' })
    expect(r.status).toBe(404)
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('pide cuenta registrada', async () => {
    mocks.verifyFirebaseIdToken.mockResolvedValue({ uid: 'anon', isAnonymous: true })
    const r = await handleGiftCheckout(new Request('https://x/gift/checkout', { method: 'POST' }), env)
    expect(r.status).toBe(403)
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('crea la sesión de Checkout y devuelve su URL', async () => {
    mocks.verifyFirebaseIdToken.mockResolvedValue({ uid: 'u1', email: 'a@b.es', isAnonymous: false })
    fetchMock.mockResolvedValue(res(200, { id: 'cs_live_abc', url: 'https://checkout.stripe.com/c/pay/cs_live_abc' }))
    const r = await handleGiftCheckout(new Request('https://x/gift/checkout', { method: 'POST' }), env)
    expect(r.status).toBe(200)
    expect((await r.json()).url).toContain('checkout.stripe.com')
    const body = new URLSearchParams(String(fetchMock.mock.calls[0][1].body))
    expect(body.get('mode')).toBe('payment')
    expect(body.get('line_items[0][price_data][unit_amount]')).toBe('3999')
  })

  it('el canje valida el formato antes de tocar Firestore', async () => {
    mocks.verifyFirebaseIdToken.mockResolvedValue({ uid: 'u1', isAnonymous: false })
    const r = await handleGiftRedeem(
      new Request('https://x/gift/redeem', { method: 'POST', body: JSON.stringify({ code: 'hola' }) }),
      env,
    )
    expect(r.status).toBe(400)
    expect(mocks.adminGetDocument).not.toHaveBeenCalled()
  })
})

describe('tarjeta regalo · emisión idempotente', () => {
  it('primera vez crea índice de sesión y código', async () => {
    fetchMock.mockResolvedValue(res(200))
    const out = await issueGiftCardForSession(env, { sessionId: 'cs_live_1', buyerUid: 'u1' }, () => 'PM-AAAA-BBBB-CCCC')
    expect(out).toEqual({ code: 'PM-AAAA-BBBB-CCCC', created: true })
    expect(fetchMock.mock.calls[0][0]).toContain('giftCheckoutSessions/cs_live_1?currentDocument.exists=false')
    expect(fetchMock.mock.calls[1][0]).toContain('giftCards/PM-AAAA-BBBB-CCCC?currentDocument.exists=false')
  })

  it('un reintento del webhook reutiliza el código ya emitido', async () => {
    fetchMock.mockResolvedValueOnce(res(409)).mockResolvedValueOnce(res(409))
    mocks.adminGetDocument.mockResolvedValue({ fields: { code: { stringValue: 'PM-AAAA-BBBB-CCCC' } } })
    const out = await issueGiftCardForSession(env, { sessionId: 'cs_live_1' }, () => 'PM-ZZZZ-ZZZZ-ZZZZ')
    expect(out).toEqual({ code: 'PM-AAAA-BBBB-CCCC', created: false })
  })

  it('no emite si la sesión no está pagada o no es un regalo', async () => {
    expect(await processGiftCheckoutSession(env, { id: 'cs_1', mode: 'payment', payment_status: 'unpaid', metadata: { kind: 'gift_card' } })).toBeNull()
    expect(await processGiftCheckoutSession(env, { id: 'cs_1', mode: 'payment', payment_status: 'paid', metadata: {} })).toBeNull()
    expect(fetchMock).not.toHaveBeenCalled()
  })
})

describe('tarjeta regalo · canje', () => {
  const now = Date.parse('2026-12-24T10:00:00Z')

  it('código inexistente', async () => {
    mocks.adminGetDocument.mockResolvedValue(null)
    expect(await redeemGiftCard(env, 'u1', 'PM-AAAA-BBBB-CCCC', now)).toEqual({ ok: false, code: 'gift_invalid' })
  })

  it('canjea en una escritura atómica y deja Premium un año', async () => {
    mocks.adminGetDocument.mockImplementation(async (_p: string, _t: string, path: string) =>
      path.startsWith('giftCards/')
        ? { updateTime: '2026-12-20T00:00:00Z', fields: { status: { stringValue: 'issued' }, durationDays: { integerValue: '365' } } }
        : null,
    )
    fetchMock.mockResolvedValue(res(200))
    const out = await redeemGiftCard(env, 'u1', 'PM-AAAA-BBBB-CCCC', now)
    expect(out).toEqual({ ok: true, premiumUntil: '2027-12-24T10:00:00.000Z', alreadyRedeemed: false })
    expect(fetchMock.mock.calls[0][0]).toContain('documents:commit')
    const commit = JSON.parse(fetchMock.mock.calls[0][1].body)
    expect(commit.writes[0].currentDocument).toEqual({ updateTime: '2026-12-20T00:00:00Z' })
    expect(commit.writes[0].update.fields.redeemedBy.stringValue).toBe('u1')
    expect(commit.writes[1].currentDocument).toEqual({ exists: false })
    expect(commit.writes[1].update.fields.giftPremiumUntil.timestampValue).toBe('2027-12-24T10:00:00.000Z')
    expect(mocks.writeUserPlan).toHaveBeenCalledWith(env, 'u1', 'premium')
  })

  it('un código usado por otra persona no se puede volver a canjear', async () => {
    mocks.adminGetDocument.mockImplementation(async (_p: string, _t: string, path: string) =>
      path.startsWith('giftCards/')
        ? { updateTime: 't', fields: { status: { stringValue: 'redeemed' }, redeemedBy: { stringValue: 'otro' } } }
        : { updateTime: 's', fields: {} },
    )
    expect(await redeemGiftCard(env, 'u1', 'PM-AAAA-BBBB-CCCC', now)).toEqual({ ok: false, code: 'gift_used' })
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('repetir el canje propio es idempotente', async () => {
    mocks.adminGetDocument.mockImplementation(async (_p: string, _t: string, path: string) =>
      path.startsWith('giftCards/')
        ? { updateTime: 't', fields: { status: { stringValue: 'redeemed' }, redeemedBy: { stringValue: 'u1' } } }
        : { updateTime: 's', fields: { giftPremiumUntil: { timestampValue: '2027-12-24T10:00:00Z' } } },
    )
    expect(await redeemGiftCard(env, 'u1', 'PM-AAAA-BBBB-CCCC', now)).toEqual({
      ok: true,
      premiumUntil: '2027-12-24T10:00:00Z',
      alreadyRedeemed: true,
    })
  })

  it('si la precondición falla dos veces, no canjea', async () => {
    mocks.adminGetDocument.mockImplementation(async (_p: string, _t: string, path: string) =>
      path.startsWith('giftCards/') ? { updateTime: 't', fields: { status: { stringValue: 'issued' } } } : null,
    )
    fetchMock.mockResolvedValue(res(409))
    expect(await redeemGiftCard(env, 'u1', 'PM-AAAA-BBBB-CCCC', now)).toEqual({ ok: false, code: 'gift_busy' })
    expect(mocks.writeUserPlan).not.toHaveBeenCalled()
  })
})

describe('tarjeta regalo · S09 (config y email)', () => {
  it('la configuración pública dice si está a la venta y el precio', async () => {
    const { handleGiftConfig } = await import('./giftCards')
    const on = await handleGiftConfig(env).json()
    expect(on).toMatchObject({ enabled: true, amountCents: 3999, currency: 'eur', durationDays: 365 })
    const off = await handleGiftConfig({ ...env, GIFT_CARDS_ENABLED: 'false' }).json()
    expect(off.enabled).toBe(false)
  })

  it('el email lleva el código, el enlace de canje y escapa el HTML', async () => {
    const { giftCodeEmail } = await import('./giftCards')
    const mail = giftCodeEmail({ to: 'a@b.es', code: 'PM-AAAA-BBBB-CCCC', appUrl: 'https://pedalmap.es/' })
    expect(mail.subject).toContain('PM-AAAA-BBBB-CCCC')
    expect(mail.text).toContain('https://pedalmap.es/premium?codigo=PM-AAAA-BBBB-CCCC#canjear')
    expect(mail.text).toContain('12 meses')
    expect(mail.html).toContain('PM-AAAA-BBBB-CCCC')
    const evil = giftCodeEmail({ to: 'a@b.es', code: '<b>x</b>', appUrl: 'https://pedalmap.es' })
    expect(evil.html).not.toContain('<b>x</b>')
  })

  it('envía el email solo cuando emite el código por primera vez', async () => {
    const paid = {
      id: 'cs_live_1',
      mode: 'payment',
      payment_status: 'paid',
      metadata: { kind: 'gift_card', firebaseUid: 'u1' },
      customer_details: { email: 'compra@b.es' },
    }
    const withMail = { ...env, RESEND_API_KEY: 're_test' }
    fetchMock.mockImplementation(async (url: string) => res(200, { id: url.includes('resend') ? 'em_1' : undefined }))
    await processGiftCheckoutSession(withMail, paid)
    const mailCalls = fetchMock.mock.calls.filter(([u]) => String(u).includes('api.resend.com'))
    expect(mailCalls).toHaveLength(1)
    const payload = JSON.parse(String(mailCalls[0][1].body))
    expect(payload.to).toEqual(['compra@b.es'])

    fetchMock.mockReset()
    fetchMock.mockResolvedValueOnce(res(409)).mockResolvedValueOnce(res(409))
    mocks.adminGetDocument.mockResolvedValue({ fields: { code: { stringValue: 'PM-AAAA-BBBB-CCCC' } } })
    await processGiftCheckoutSession(withMail, paid)
    expect(fetchMock.mock.calls.filter(([u]) => String(u).includes('api.resend.com'))).toHaveLength(0)
  })

  it('sin Resend configurado no falla y no envía nada', async () => {
    fetchMock.mockResolvedValue(res(200))
    const out = await processGiftCheckoutSession(env, {
      id: 'cs_live_2',
      mode: 'payment',
      payment_status: 'paid',
      metadata: { kind: 'gift_card' },
      customer_email: 'x@y.es',
    })
    expect(out?.created).toBe(true)
    expect(fetchMock.mock.calls.some(([u]) => String(u).includes('resend'))).toBe(false)
  })
})
