import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  adminGetDocument: vi.fn(),
  sendMail: vi.fn(),
}))

vi.mock('./firestore', () => ({
  adminGetDocument: mocks.adminGetDocument,
  getAccessToken: vi.fn().mockResolvedValue('token'),
  parseServiceAccount: vi.fn().mockReturnValue({ project_id: 'p' }),
}))
vi.mock('./mail', () => ({ sendMail: mocks.sendMail }))

import {
  LIFECYCLE_KINDS,
  formatAmount,
  formatTrialEnd,
  hasLifecycleOptOut,
  isLifecycleEmailsEnabled,
  lifecycleDocId,
  lifecycleEmail,
  lifecycleRequestsFromStripe,
  needsFirstRouteNudge,
  ANDROID_BETA_CRON,
  ANDROID_BETA_DAILY_CAP,
  ANDROID_BETA_USERS_PER_RUN,
  runAndroidBetaCampaign,
  runLifecycleCron,
  sendLifecycleEmail,
} from './lifecycleEmails'

const env = {
  LIFECYCLE_EMAILS_ENABLED: 'true',
  RESEND_API_KEY: 're_unit',
  FIREBASE_SERVICE_ACCOUNT: '{}',
  FIREBASE_PROJECT_ID: 'p',
  APP_URL: 'https://pedalmap.es',
} as any

function res(status: number, body: unknown = {}) {
  return { ok: status >= 200 && status < 300, status, json: async () => body, text: async () => '' }
}

function user(fields: Record<string, unknown> = {}) {
  return { fields: { email: { stringValue: 'ana@example.com' }, ...fields } }
}

let fetchMock: ReturnType<typeof vi.fn>
beforeEach(() => {
  vi.clearAllMocks()
  fetchMock = vi.fn()
  vi.stubGlobal('fetch', fetchMock)
})
afterEach(() => vi.unstubAllGlobals())

describe('emails de ciclo de vida · plantillas', () => {
  it('el flag está apagado salvo "true"', () => {
    expect(isLifecycleEmailsEnabled({})).toBe(false)
    expect(isLifecycleEmailsEnabled({ LIFECYCLE_EMAILS_ENABLED: 'false' })).toBe(false)
    expect(isLifecycleEmailsEnabled({ LIFECYCLE_EMAILS_ENABLED: ' TRUE ' })).toBe(true)
  })

  it('cada tipo tiene asunto, enlace a pedalmap.es y firma', () => {
    for (const kind of LIFECYCLE_KINDS) {
      const mail = lifecycleEmail(kind, { appUrl: 'https://pedalmap.es/' })
      expect(mail.subject.length).toBeGreaterThan(10)
      expect(mail.text).toContain('https://pedalmap.es/')
      expect(mail.text).not.toContain('pedalmap.es//')
      expect(mail.text).toContain('— El equipo de PedalMap')
    }
  })

  it('todos llevan baja menos el de pago fallido', () => {
    for (const kind of LIFECYCLE_KINDS) {
      const text = lifecycleEmail(kind, { appUrl: 'https://pedalmap.es' }).text
      expect(text.includes('desactívalos en tu perfil')).toBe(kind !== 'payment_failed')
      if (kind !== 'payment_failed') expect(text).toContain('https://pedalmap.es/perfil')
    }
  })

  it('fin de prueba con fecha en hora de Madrid y pago fallido con importe', () => {
    // 2026-12-25T23:30:00Z → 26 de diciembre en Madrid
    const end = Date.parse('2026-12-25T23:30:00Z') / 1000
    expect(formatTrialEnd(end)).toBe('26 de diciembre')
    expect(lifecycleEmail('trial_ending', { appUrl: 'https://pedalmap.es', trialEnd: end }).subject).toContain(
      '26 de diciembre',
    )
    expect(lifecycleEmail('trial_ending', { appUrl: 'https://pedalmap.es' }).subject).toContain('pronto')
    expect(formatAmount(3999, 'eur')).toBe('39,99 €')
    expect(formatAmount(0)).toBeNull()
    expect(lifecycleEmail('payment_failed', { appUrl: 'https://pedalmap.es', amountCents: 499 }).text).toContain(
      '4,99 €',
    )
  })

  it('ids deterministas y seguros para Firestore', () => {
    expect(lifecycleDocId('uid/1', 'winback', 'sub_123')).toBe('uid_1_winback_sub_123')
    expect(lifecycleDocId('u', 'welcome')).toBe('u_welcome_once')
  })

  it('detecta la baja solo si es false explícito', () => {
    expect(hasLifecycleOptOut(user())).toBe(false)
    expect(
      hasLifecycleOptOut(user({ notifications: { mapValue: { fields: { lifecycleEmails: { booleanValue: true } } } } })),
    ).toBe(false)
    expect(
      hasLifecycleOptOut(user({ notifications: { mapValue: { fields: { lifecycleEmails: { booleanValue: false } } } } })),
    ).toBe(true)
  })
})

describe('emails de ciclo de vida · eventos de Stripe', () => {
  const base = { eventId: 'evt_1', uid: 'u1', subscriptionId: 'sub_1' }

  it('trial_will_end → fin de prueba una vez por suscripción', () => {
    const out = lifecycleRequestsFromStripe({ ...base, eventType: 'customer.subscription.trial_will_end', trialEnd: 1 })
    expect(out).toEqual([
      expect.objectContaining({ kind: 'trial_ending', key: 'sub_1', vars: { trialEnd: 1 } }),
    ])
  })

  it('pago fallido → un correo por factura', () => {
    const out = lifecycleRequestsFromStripe({
      ...base,
      eventType: 'invoice.payment_failed',
      invoiceId: 'in_9',
      amountCents: 499,
      currency: 'eur',
    })
    expect(out).toEqual([expect.objectContaining({ kind: 'payment_failed', key: 'in_9' })])
  })

  it('cancelación de una suscripción de pago → win-back', () => {
    expect(
      lifecycleRequestsFromStripe({ ...base, eventType: 'customer.subscription.deleted', previousStatus: 'active' }),
    ).toEqual([expect.objectContaining({ kind: 'winback', key: 'sub_1' })])
    expect(
      lifecycleRequestsFromStripe({
        ...base,
        eventType: 'customer.subscription.updated',
        previousStatus: 'past_due',
        status: 'canceled',
      }),
    ).toEqual([expect.objectContaining({ kind: 'winback' })])
  })

  it('altas, renovaciones y bajas ya cerradas no envían nada', () => {
    expect(lifecycleRequestsFromStripe({ ...base, eventType: 'customer.subscription.created', status: 'trialing' })).toEqual([])
    expect(lifecycleRequestsFromStripe({ ...base, eventType: 'invoice.paid' })).toEqual([])
    expect(
      lifecycleRequestsFromStripe({ ...base, eventType: 'customer.subscription.deleted', previousStatus: 'canceled' }),
    ).toEqual([])
  })
})

describe('emails de ciclo de vida · envío', () => {
  it('sin flag o sin Resend no toca nada', async () => {
    expect(await sendLifecycleEmail({ ...env, LIFECYCLE_EMAILS_ENABLED: 'false' }, { uid: 'u', kind: 'welcome' })).toBe(
      'disabled',
    )
    expect(await sendLifecycleEmail({ ...env, RESEND_API_KEY: '' }, { uid: 'u', kind: 'welcome' })).toBe('not_configured')
    expect(fetchMock).not.toHaveBeenCalled()
    expect(mocks.sendMail).not.toHaveBeenCalled()
  })

  it('reserva el registro create-only y envía al email del perfil', async () => {
    mocks.adminGetDocument.mockResolvedValue(user())
    fetchMock.mockResolvedValueOnce(res(200))
    mocks.sendMail.mockResolvedValue({ sent: true, id: 'm1' })
    expect(await sendLifecycleEmail(env, { uid: 'u1', kind: 'welcome' })).toBe('sent')
    const [url, init] = fetchMock.mock.calls[0]
    expect(url).toContain('/lifecycleEmails/u1_welcome_once?currentDocument.exists=false')
    expect(init.method).toBe('PATCH')
    expect(JSON.stringify(JSON.parse(init.body))).not.toContain('ana@example.com')
    expect(mocks.sendMail).toHaveBeenCalledWith(
      env,
      expect.objectContaining({ to: 'ana@example.com', subject: expect.stringContaining('Bienvenido') }),
    )
  })

  it('un segundo intento no duplica el correo', async () => {
    mocks.adminGetDocument.mockResolvedValue(user())
    fetchMock.mockResolvedValueOnce(res(409))
    expect(await sendLifecycleEmail(env, { uid: 'u1', kind: 'welcome' })).toBe('duplicate')
    expect(mocks.sendMail).not.toHaveBeenCalled()
  })

  it('respeta la baja salvo en el aviso de pago fallido', async () => {
    mocks.adminGetDocument.mockResolvedValue(
      user({ notifications: { mapValue: { fields: { lifecycleEmails: { booleanValue: false } } } } }),
    )
    expect(await sendLifecycleEmail(env, { uid: 'u1', kind: 'winback', key: 'sub_1' })).toBe('opted_out')
    fetchMock.mockResolvedValueOnce(res(200))
    mocks.sendMail.mockResolvedValue({ sent: true })
    expect(await sendLifecycleEmail(env, { uid: 'u1', kind: 'payment_failed', key: 'in_1' })).toBe('sent')
  })

  it('usa el email de Stripe si el perfil no lo tiene, y sin ninguno no envía', async () => {
    mocks.adminGetDocument.mockResolvedValue({ fields: {} })
    expect(await sendLifecycleEmail(env, { uid: 'u1', kind: 'winback' })).toBe('no_email')
    fetchMock.mockResolvedValueOnce(res(200))
    mocks.sendMail.mockResolvedValue({ sent: true })
    expect(await sendLifecycleEmail(env, { uid: 'u1', kind: 'winback', fallbackEmail: 'b@example.com' })).toBe('sent')
    expect(mocks.sendMail).toHaveBeenCalledWith(env, expect.objectContaining({ to: 'b@example.com' }))
  })

  it('si Resend falla libera la reserva para reintentar', async () => {
    mocks.adminGetDocument.mockResolvedValue(user())
    fetchMock.mockResolvedValueOnce(res(200)).mockResolvedValueOnce(res(200))
    mocks.sendMail.mockResolvedValue({ sent: false, reason: 'http_500' })
    expect(await sendLifecycleEmail(env, { uid: 'u1', kind: 'welcome' })).toBe('failed')
    expect(fetchMock.mock.calls[1][1].method).toBe('DELETE')
  })

  it('nunca lanza aunque Firestore falle', async () => {
    mocks.adminGetDocument.mockRejectedValue(new Error('boom'))
    expect(await sendLifecycleEmail(env, { uid: 'u1', kind: 'welcome' })).toBe('failed')
  })
})

describe('emails de ciclo de vida · cron «primera ruta»', () => {
  const now = new Date('2026-12-10T08:00:00Z')
  const profile = (createdAt: string, routes = 0, saved = 0) => ({
    fields: {
      email: { stringValue: 'c@example.com' },
      createdAt: { timestampValue: createdAt },
      usage: {
        mapValue: {
          fields: {
            routesCreatedThisMonth: { integerValue: String(routes) },
            routesSaved: { integerValue: String(saved) },
          },
        },
      },
    },
  })

  it('solo a quien se registró hace 2 días y no tiene rutas', () => {
    expect(needsFirstRouteNudge(profile('2026-12-08T07:00:00Z'), now)).toBe(true)
    expect(needsFirstRouteNudge(profile('2026-12-09T07:00:00Z'), now)).toBe(false)
    expect(needsFirstRouteNudge(profile('2026-12-08T07:00:00Z', 1), now)).toBe(false)
    expect(needsFirstRouteNudge(profile('2026-12-08T07:00:00Z', 0, 2), now)).toBe(false)
    expect(needsFirstRouteNudge({ fields: {} }, now)).toBe(false)
  })

  it('apagado no consulta Firestore', async () => {
    expect(await runLifecycleCron({ ...env, LIFECYCLE_EMAILS_ENABLED: undefined }, now)).toEqual({
      firstRoute: 0,
      skipped: 'lifecycle_emails_disabled',
    })
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('envía a los candidatos y cuenta los enviados', async () => {
    fetchMock.mockResolvedValueOnce(
      res(200, [
        { document: { name: 'projects/p/databases/(default)/documents/users/u-new', ...profile('2026-12-08T07:00:00Z') } },
        { document: { name: 'projects/p/databases/(default)/documents/users/u-active', ...profile('2026-12-08T07:00:00Z', 3) } },
        { readTime: 'x' },
      ]),
    )
    mocks.adminGetDocument.mockResolvedValue(user())
    fetchMock.mockResolvedValueOnce(res(200))
    mocks.sendMail.mockResolvedValue({ sent: true })
    expect(await runLifecycleCron(env, now)).toEqual({ firstRoute: 1 })
    expect(fetchMock.mock.calls[1][0]).toContain('/lifecycleEmails/u-new_first_route_once')
  })
})

describe('campaña beta Android', () => {
  let fetchMock: ReturnType<typeof vi.fn>
  beforeEach(() => {
    vi.clearAllMocks()
    fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)
  })
  afterEach(() => vi.unstubAllGlobals())

  it('no envía fuera de la ventana de la campaña', async () => {
    const out = await runAndroidBetaCampaign(env, new Date('2026-12-08T20:00:00Z'))
    expect(out.skipped).toBe('outside_window')
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('invita a cada usuario una vez y salta a quien ya es probador o ya lo recibió', async () => {
    const rows = [{ document: { name: 'x/users/a' } }, { document: { name: 'x/users/b' } }, { document: { name: 'x/users/c' } }]
    let cursorWrite = ''
    fetchMock.mockImplementation(async (url: string, init?: { body?: string }) => {
      if (url.endsWith(':runQuery')) return res(200, rows)
      if (url.includes('androidEmailCursor')) {
        cursorWrite = init?.body ?? ''
        return res(200)
      }
      return res(200) // reserva de idempotencia
    })
    mocks.adminGetDocument.mockImplementation(async (_p: string, _t: string, path: string) => {
      if (path.startsWith('lifecycleEmails/') && path.includes('b_android_beta')) return { fields: {} }
      if (path === 'betaTesters/c') return { fields: {} }
      if (path.startsWith('users/')) return { fields: { email: { stringValue: 'a@example.com' } } }
      return null
    })
    mocks.sendMail.mockResolvedValue({ sent: true })
    const out = await runAndroidBetaCampaign(env, new Date('2026-12-11T09:00:00Z'))
    expect(out).toEqual({ sent: 1, checked: 3, wrapped: true })
    expect(mocks.sendMail).toHaveBeenCalledTimes(1)
    expect(mocks.sendMail.mock.calls[0][1].subject).toContain('Android')
    // Lista terminada: el cursor vuelve al principio.
    expect(JSON.parse(cursorWrite).fields.lastUser.stringValue).toBe('')
  })

  it('sigue desde el cursor y cabe en las 50 subpeticiones de la cuenta gratuita', async () => {
    const names = Array.from({ length: ANDROID_BETA_USERS_PER_RUN }, (_, i) => `x/users/u${i}`)
    let queryBody: { structuredQuery?: { startAt?: { values: Array<{ referenceValue: string }> } } } = {}
    let cursorWrite = ''
    fetchMock.mockImplementation(async (url: string, init?: { body?: string }) => {
      if (url.endsWith(':runQuery')) {
        queryBody = JSON.parse(init?.body ?? '{}')
        return res(200, names.map((name) => ({ document: { name } })))
      }
      if (url.includes('androidEmailCursor')) cursorWrite = init?.body ?? ''
      return res(200)
    })
    mocks.adminGetDocument.mockImplementation(async (_p: string, _t: string, path: string) => {
      if (path === 'betaProgram/androidEmailCursor') return { fields: { lastUser: { stringValue: 'x/users/prev' } } }
      if (path.startsWith('users/')) return { fields: { email: { stringValue: 'a@example.com' } } }
      return null
    })
    mocks.sendMail.mockResolvedValue({ sent: true })
    const out = await runAndroidBetaCampaign(env, new Date('2026-12-11T09:00:00Z'))
    expect(out.sent).toBe(ANDROID_BETA_USERS_PER_RUN)
    expect(queryBody.structuredQuery?.startAt?.values[0].referenceValue).toBe('x/users/prev')
    expect(JSON.parse(cursorWrite).fields.lastUser.stringValue).toBe(names.at(-1))
    // Peticiones salientes: token + cursor + consulta + guardar cursor + 6 por usuario.
    const perUser = 6
    expect(2 + 2 + ANDROID_BETA_USERS_PER_RUN * perUser).toBeLessThanOrEqual(50)
    expect(ANDROID_BETA_CRON).not.toBe('0 8 * * *')
  })

  it('respeta el tope diario de correos', async () => {
    fetchMock.mockImplementation(async (url: string) =>
      url.endsWith(':runQuery') ? res(200, [{ document: { name: 'x/users/a' } }]) : res(200))
    mocks.adminGetDocument.mockImplementation(async (_p: string, _t: string, path: string) =>
      path === 'betaProgram/androidEmailCursor'
        ? { fields: { day: { stringValue: '2026-12-11' }, sentToday: { integerValue: String(ANDROID_BETA_DAILY_CAP) } } }
        : null)
    const out = await runAndroidBetaCampaign(env, new Date('2026-12-11T15:00:00Z'))
    expect(out.skipped).toBe('daily_cap')
    expect(mocks.sendMail).not.toHaveBeenCalled()
  })
})
