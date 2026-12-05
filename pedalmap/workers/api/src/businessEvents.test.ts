import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import {
  businessEventFields,
  businessEventsFromStripe,
  handleSignupEvent,
  invoiceAmountFromObject,
  isRecentProfile,
  recordBusinessEvent,
  signupEventFor,
} from './businessEvents'
import type { Env } from './types'

const base = { eventId: 'evt_1', uid: 'u1', product: 'solo', interval: 'month' }

describe('businessEventsFromStripe', () => {
  it('checkout con prueba: checkout_completed + trial_started', () => {
    const out = businessEventsFromStripe({ ...base, eventType: 'checkout.session.completed', status: 'trialing' })
    expect(out.map((e) => e.type)).toEqual(['checkout_completed', 'trial_started'])
    expect(out[0].id).toBe('stripe_evt_1_checkout_completed')
  })

  it('alta directa: subscription_started', () => {
    const out = businessEventsFromStripe({ ...base, eventType: 'customer.subscription.created', status: 'active' })
    expect(out.map((e) => e.type)).toEqual(['subscription_started'])
  })

  it('no repite el inicio si ya pagaba (checkout tras created)', () => {
    const out = businessEventsFromStripe({
      ...base,
      eventType: 'customer.subscription.created',
      status: 'trialing',
      previousStatus: 'trialing',
    })
    expect(out).toEqual([])
  })

  it('prueba → activa: trial_converted', () => {
    const out = businessEventsFromStripe({
      ...base,
      eventType: 'customer.subscription.updated',
      status: 'active',
      previousStatus: 'trialing',
    })
    expect(out.map((e) => e.type)).toEqual(['trial_converted'])
  })

  it('pagando → unpaid: subscription_canceled', () => {
    const out = businessEventsFromStripe({
      ...base,
      eventType: 'customer.subscription.updated',
      status: 'unpaid',
      previousStatus: 'past_due',
    })
    expect(out.map((e) => e.type)).toEqual(['subscription_canceled'])
  })

  it('deleted solo cuenta la baja si seguía pagando', () => {
    expect(
      businessEventsFromStripe({ ...base, eventType: 'customer.subscription.deleted', previousStatus: 'active' }).map(
        (e) => e.type,
      ),
    ).toEqual(['subscription_canceled'])
    expect(
      businessEventsFromStripe({ ...base, eventType: 'customer.subscription.deleted', previousStatus: 'canceled' }),
    ).toEqual([])
  })

  it('cobros: una fila por factura y nada si es 0 €', () => {
    const paid = businessEventsFromStripe({
      ...base,
      eventType: 'invoice.paid',
      status: 'active',
      previousStatus: 'active',
      invoiceId: 'in_9',
      amountCents: 399,
      currency: 'eur',
    })
    const succeeded = businessEventsFromStripe({
      ...base,
      eventId: 'evt_2',
      eventType: 'invoice.payment_succeeded',
      status: 'active',
      previousStatus: 'active',
      invoiceId: 'in_9',
      amountCents: 399,
    })
    expect(paid).toHaveLength(1)
    expect(paid[0]).toMatchObject({ type: 'payment_succeeded', amountCents: 399, currency: 'eur' })
    expect(paid[0].id).toBe(succeeded[0].id)
    expect(
      businessEventsFromStripe({ ...base, eventType: 'invoice.paid', invoiceId: 'in_0', amountCents: 0 }),
    ).toEqual([])
  })

  it('pago fallido: una fila por intento', () => {
    const out = businessEventsFromStripe({
      ...base,
      eventType: 'invoice.payment_failed',
      status: 'past_due',
      previousStatus: 'active',
      invoiceId: 'in_3',
      amountCents: 3999,
    })
    expect(out.map((e) => e.type)).toEqual(['payment_failed'])
    expect(out[0].id).toBe('stripe_evt_1_payment_failed')
  })
})

describe('invoiceAmountFromObject', () => {
  it('usa amount_paid en cobros y amount_due en fallos', () => {
    expect(invoiceAmountFromObject('invoice.paid', { id: 'in_1', amount_paid: 399, amount_due: 399, currency: 'EUR' })).toEqual({
      invoiceId: 'in_1',
      amountCents: 399,
      currency: 'eur',
    })
    expect(invoiceAmountFromObject('invoice.payment_failed', { id: 'in_1', amount_paid: 0, amount_due: 3999 }).amountCents).toBe(3999)
    expect(invoiceAmountFromObject('customer.subscription.updated', { id: 'sub_1' })).toEqual({})
  })
})

describe('signupEventFor', () => {
  it('limpia método y campaña y no guarda datos personales', () => {
    const ev = signupEventFor('abc', { method: 'google', campaign: 'Reyes_2027', email: 'x@y.z' })
    expect(ev).toEqual({ id: 'signup_abc', type: 'signup', source: 'app', uid: 'abc', method: 'google', campaign: 'reyes_2027', from: undefined })
    expect(signupEventFor('abc', { from: 'route_planner' }).from).toBe('route_planner')
    expect(signupEventFor('abc', { method: 'hack', campaign: '<script>', from: 'X;Y' })).toMatchObject({
      method: 'unknown',
      campaign: undefined,
      from: undefined,
    })
  })
})

describe('isRecentProfile', () => {
  const now = Date.parse('2026-12-05T12:00:00Z')
  it('acepta perfiles creados en las últimas 48 h', () => {
    expect(isRecentProfile({ fields: { createdAt: { timestampValue: '2026-12-05T11:00:00Z' } } }, now)).toBe(true)
    expect(isRecentProfile({ fields: { createdAt: { timestampValue: '2026-11-01T11:00:00Z' } } }, now)).toBe(false)
    expect(isRecentProfile({ fields: {} }, now)).toBe(false)
    expect(isRecentProfile(null, now)).toBe(false)
  })
})

describe('businessEventFields', () => {
  it('añade semana ISO y fecha, sin undefined', () => {
    const fields = businessEventFields(signupEventFor('u', { method: 'email' }), new Date('2026-12-07T10:00:00Z'))
    expect(fields.week).toEqual({ stringValue: '2026-W50' })
    expect(fields.createdAt).toEqual({ timestampValue: '2026-12-07T10:00:00.000Z' })
    expect(fields).not.toHaveProperty('campaign')
    expect(fields).not.toHaveProperty('email')
  })
})

describe('escritura en Firestore', () => {
  const originalImportKey = globalThis.crypto.subtle.importKey
  const originalSign = globalThis.crypto.subtle.sign
  const originalFetch = globalThis.fetch
  const env = {
    FIREBASE_SERVICE_ACCOUNT: JSON.stringify({
      client_email: 'be-test@example.invalid',
      private_key: '-----BEGIN PRIVATE KEY-----AQID-----END PRIVATE KEY-----',
      project_id: 'pedalmap-be-test',
      token_uri: 'https://oauth2.googleapis.com/token',
    }),
    FIREBASE_PROJECT_ID: 'pedalmap-be-test',
  } as Env
  let writes: Array<{ url: string; body: any }>
  let createStatus = 200
  let profile: { status: number; body?: unknown }

  beforeEach(() => {
    globalThis.crypto.subtle.importKey = (async () => ({})) as typeof globalThis.crypto.subtle.importKey
    globalThis.crypto.subtle.sign = (async () => new ArrayBuffer(0)) as typeof globalThis.crypto.subtle.sign
    writes = []
    createStatus = 200
    profile = { status: 200, body: { fields: { createdAt: { timestampValue: new Date().toISOString() } } } }
    globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = new URL(String(input))
      const method = init?.method ?? 'GET'
      if (url.hostname === 'oauth2.googleapis.com') return Response.json({ access_token: 't' })
      if (url.pathname.includes('/documents/businessEvents/') && method === 'PATCH') {
        writes.push({ url: url.toString(), body: JSON.parse(String(init?.body)) })
        return new Response('{}', { status: createStatus })
      }
      if (url.pathname.includes('/documents/users/') && method === 'GET') {
        return new Response(JSON.stringify(profile.body ?? {}), { status: profile.status })
      }
      return new Response('unexpected', { status: 500 })
    }) as typeof globalThis.fetch
  })

  afterEach(() => {
    globalThis.crypto.subtle.importKey = originalImportKey
    globalThis.crypto.subtle.sign = originalSign
    globalThis.fetch = originalFetch
  })

  it('crea solo si no existe y trata el 409 como duplicado', async () => {
    const ev = signupEventFor('u1', { method: 'email' })
    expect(await recordBusinessEvent(env, ev)).toBe('recorded')
    expect(writes[0].url).toContain('businessEvents/signup_u1')
    expect(writes[0].url).toContain('currentDocument.exists=false')
    createStatus = 409
    expect(await recordBusinessEvent(env, ev)).toBe('duplicate')
  })

  it('sin service account no hace nada y nunca lanza', async () => {
    expect(await recordBusinessEvent({} as Env, signupEventFor('u', {}))).toBe('skipped')
    createStatus = 500
    expect(await recordBusinessEvent(env, signupEventFor('u', {}))).toBe('failed')
  })

  it('registro: cuenta solo perfiles nuevos', async () => {
    expect(await handleSignupEvent(env, 'u1', { method: 'google' })).toEqual({ recorded: true })
    profile = { status: 200, body: { fields: { createdAt: { timestampValue: '2025-01-01T00:00:00Z' } } } }
    expect(await handleSignupEvent(env, 'u1', { method: 'google' })).toEqual({ recorded: false, reason: 'not_new' })
    profile = { status: 404 }
    expect(await handleSignupEvent(env, 'u1', {})).toEqual({ recorded: false, reason: 'no_profile' })
    expect(writes).toHaveLength(1)
  })
})
